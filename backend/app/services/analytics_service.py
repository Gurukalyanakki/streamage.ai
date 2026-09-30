from typing import Dict, Any, List
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.models import Task, Blocker, Department, User
from app.schemas.schemas import KPIMetrics

class AnalyticsService:
    def __init__(self, db: Session):
        self.db = db

    def get_kpi_metrics(self, department_id: int = None) -> KPIMetrics:
        task_query = self.db.query(Task)
        blocker_query = self.db.query(Blocker)
        if department_id:
            task_query = task_query.filter(Task.department_id == department_id)
            blocker_query = blocker_query.join(Task).filter(Task.department_id == department_id)

        all_tasks = task_query.all()
        total_tasks = len(all_tasks)
        completed_tasks = len([t for t in all_tasks if t.status == "Completed"])
        in_progress_tasks = len([t for t in all_tasks if t.status in ["In Progress", "In Review", "To Do"]])
        blocked_tasks = len([t for t in all_tasks if t.status == "Blocked"])

        now = datetime.now(timezone.utc)
        overdue_tasks = 0
        for t in all_tasks:
            if t.status != "Completed" and t.sla_due_date:
                sla = t.sla_due_date
                if sla.tzinfo is None:
                    sla = sla.replace(tzinfo=timezone.utc)
                if sla < now:
                    overdue_tasks += 1

        sla_compliance_rate = 100.0 if total_tasks == 0 else round(((total_tasks - overdue_tasks) / total_tasks) * 100.0, 1)

        # Average resolution hours for completed tasks
        resolved_hours = [t.actual_hours for t in all_tasks if t.status == "Completed" and t.actual_hours > 0]
        avg_res_hours = round(sum(resolved_hours) / len(resolved_hours), 1) if resolved_hours else 14.5

        # Active blockers
        active_blockers = [b for b in blocker_query.all() if b.status != "Resolved"]
        active_blockers_count = len(active_blockers)

        high_risk_tasks_count = len([t for t in all_tasks if t.ai_priority_score >= 75.0])

        # Departmental Throughput
        departments = self.db.query(Department).all()
        dept_throughput = []
        for d in departments:
            d_tasks = [t for t in all_tasks if t.department_id == d.id]
            d_completed = len([t for t in d_tasks if t.status == "Completed"])
            d_total = len(d_tasks)
            dept_throughput.append({
                "department": d.name,
                "code": d.code,
                "total": d_total,
                "completed": d_completed,
                "completion_rate": round((d_completed / d_total * 100.0), 1) if d_total > 0 else 0.0
            })

        # Workload Distribution by User
        users = self.db.query(User).all()
        workload_dist = []
        for u in users:
            u_assigned = [t for t in all_tasks if t.assignee_id == u.id and t.status != "Completed"]
            if u_assigned:
                total_est = sum([t.estimated_hours for t in u_assigned])
                workload_dist.append({
                    "user_id": u.id,
                    "name": u.full_name,
                    "task_count": len(u_assigned),
                    "total_hours": round(total_est, 1)
                })

        # Blocker Turnaround Days
        turnaround = [b.delay_impact_days for b in active_blockers]
        avg_turnaround = round(sum(turnaround) / len(turnaround), 1) if turnaround else 1.8

        return KPIMetrics(
            total_tasks=total_tasks,
            completed_tasks=completed_tasks,
            in_progress_tasks=in_progress_tasks,
            blocked_tasks=blocked_tasks,
            overdue_tasks=overdue_tasks,
            sla_compliance_rate=sla_compliance_rate,
            avg_resolution_hours=avg_res_hours,
            active_blockers_count=active_blockers_count,
            high_risk_tasks_count=high_risk_tasks_count,
            departmental_throughput=dept_throughput,
            workload_distribution=workload_dist,
            blocker_turnaround_days=avg_turnaround
        )
