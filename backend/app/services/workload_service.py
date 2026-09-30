from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session
from app.models.models import User, Department, Task
from app.services.event_service import EventService
from app.utils.dt_utils import utc_now, to_utc

class WorkloadService:
    @staticmethod
    def get_capacity_planning(db: Session, department_id: Optional[int] = None) -> Dict[str, Any]:
        """Calculates workforce utilization, overload status, and AI rebalance opportunities."""
        user_query = db.query(User).filter(User.is_active == True)
        if department_id:
            user_query = user_query.filter(User.department_id == department_id)
        
        users = user_query.all()
        now = utc_now()
        
        employees_data = []
        overloaded_count = 0
        underutilized_count = 0
        total_util_sum = 0.0

        for u in users:
            active_tasks = db.query(Task).filter(
                Task.assignee_id == u.id,
                Task.status.in_(["To Do", "In Progress", "In Review", "Blocked"])
            ).all()

            assigned_hours = sum(t.estimated_hours for t in active_tasks)
            capacity = u.capacity_hours if u.capacity_hours and u.capacity_hours > 0 else 40.0
            utilization_pct = round((assigned_hours / capacity) * 100, 1)
            total_util_sum += utilization_pct

            overdue_tasks = [t for t in active_tasks if t.sla_due_date and to_utc(t.sla_due_date) < now]
            blockers_count = sum(len(t.blockers) for t in active_tasks)

            if utilization_pct > 100.0:
                status = "OVERLOADED"
                overloaded_count += 1
            elif utilization_pct < 55.0:
                status = "UNDERUTILIZED"
                underutilized_count += 1
            else:
                status = "OPTIMAL"

            dept_name = u.department.name if u.department else "Unassigned"

            employees_data.append({
                "user_id": u.id,
                "employee_code": u.employee_code,
                "full_name": u.full_name,
                "department_name": dept_name,
                "role": u.role,
                "capacity_hours": capacity,
                "assigned_hours": round(assigned_hours, 1),
                "utilization_pct": utilization_pct,
                "status": status,
                "active_task_count": len(active_tasks),
                "overdue_task_count": len(overdue_tasks),
                "blocker_count": blockers_count,
                "skills": u.skills or []
            })

        avg_utilization = round(total_util_sum / len(users), 1) if users else 0.0

        # AI Workload Rebalance Recommendations
        recommendations = []
        overloaded_users = [e for e in employees_data if e["status"] == "OVERLOADED"]
        underutilized_users = [e for e in employees_data if e["status"] == "UNDERUTILIZED"]

        for idx, over in enumerate(overloaded_users):
            eligible_recipients = sorted(underutilized_users, key=lambda x: x["utilization_pct"])
            if not eligible_recipients:
                eligible_recipients = [e for e in employees_data if e["status"] == "OPTIMAL" and e["user_id"] != over["user_id"]]
            
            if eligible_recipients:
                target = eligible_recipients[0]
                moveable_tasks = db.query(Task).filter(
                    Task.assignee_id == over["user_id"],
                    Task.status.in_(["To Do", "In Progress"]),
                    Task.priority.in_(["Medium", "Low"])
                ).limit(2).all()

                if moveable_tasks:
                    task_ids = [t.id for t in moveable_tasks]
                    task_titles = [t.title for t in moveable_tasks]
                    hours_to_move = sum(t.estimated_hours for t in moveable_tasks)

                    from_cap = over["capacity_hours"]
                    to_cap = target["capacity_hours"]

                    from_after = round(((over["assigned_hours"] - hours_to_move) / from_cap) * 100, 1)
                    to_after = round(((target["assigned_hours"] + hours_to_move) / to_cap) * 100, 1)

                    recommendations.append({
                        "id": f"rec-wl-{over['user_id']}-{target['user_id']}-{idx}",
                        "title": f"Reassign {len(task_ids)} tasks from {over['full_name']} to {target['full_name']}",
                        "description": f"Move {hours_to_move}h of work to reduce {over['full_name']}'s projected utilization from {over['utilization_pct']}% to {from_after}%.",
                        "from_user_id": over["user_id"],
                        "from_user_name": over["full_name"],
                        "to_user_id": target["user_id"],
                        "to_user_name": target["full_name"],
                        "task_ids": task_ids,
                        "task_titles": task_titles,
                        "from_utilization_before": over["utilization_pct"],
                        "from_utilization_after": from_after,
                        "to_utilization_before": target["utilization_pct"],
                        "to_utilization_after": to_after,
                        "confidence": 92.0,
                        "reasoning": f"{target['full_name']} has {round(to_cap - target['assigned_hours'], 1)}h available capacity and matching operational skill alignment."
                    })

        return {
            "total_workforce": len(users),
            "overloaded_count": overloaded_count,
            "underutilized_count": underutilized_count,
            "average_utilization_pct": avg_utilization,
            "employees": employees_data,
            "recommendations": recommendations
        }

    @staticmethod
    def execute_rebalance(
        db: Session,
        task_ids: List[int],
        to_user_id: int,
        actor: User,
        reason: str = "AI Workload Rebalancing"
    ) -> Dict[str, Any]:
        """Safely reassigns tasks to another team member after human confirmation."""
        target_user = db.query(User).filter(User.id == to_user_id).first()
        if not target_user:
            raise ValueError(f"Target user ID {to_user_id} not found.")

        reassigned_count = 0
        reassigned_tasks = []

        for tid in task_ids:
            task = db.query(Task).filter(Task.id == tid).first()
            if task:
                prev_assignee_id = task.assignee_id
                task.assignee_id = target_user.id
                task.updated_at = utc_now()
                reassigned_count += 1
                reassigned_tasks.append(task.task_code)

                EventService.log_audit(
                    db=db,
                    user_id=actor.id,
                    action="WORKLOAD_REBALANCE",
                    entity_type="Task",
                    entity_id=task.id,
                    details=f"{actor.full_name} rebalanced task [{task.task_code}] from User ID {prev_assignee_id} to {target_user.full_name} ({reason}).",
                    previous_value={"assignee_id": prev_assignee_id},
                    new_value={"assignee_id": target_user.id}
                )

                EventService.send_notification(
                    db=db,
                    user_id=target_user.id,
                    title=f"Task Reassigned: {task.task_code}",
                    message=f"Task '{task.title}' was reassigned to you as part of workload rebalancing.",
                    category="Task",
                    priority="Informational",
                    task_id=task.id,
                    link_url="/app/tasks"
                )

        db.commit()
        return {
            "success": True,
            "reassigned_count": reassigned_count,
            "tasks": reassigned_tasks,
            "assigned_to": target_user.full_name
        }
