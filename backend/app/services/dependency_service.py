from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session
from app.models.models import Task, Project, Department
from app.utils.dt_utils import utc_now, to_utc

class DependencyService:
    @staticmethod
    def get_dependency_graph(db: Session, department_id: Optional[int] = None) -> Dict[str, Any]:
        """
        Constructs the organization-wide or department dependency DAG with
        critical path highlighting and cascading delay indicators.
        """
        now = utc_now()
        task_query = db.query(Task)
        if department_id:
            task_query = task_query.filter(Task.department_id == department_id)
        
        all_tasks = task_query.all()
        task_dict = {t.id: t for t in all_tasks}

        nodes = []
        edges = []
        blocked_chains = 0
        critical_path_tasks = []
        cross_dept_bottlenecks = []

        for t in all_tasks:
            # SLA status
            sla_status = "HEALTHY"
            if t.sla_due_date:
                t_sla = to_utc(t.sla_due_date)
                if t_sla < now:
                    sla_status = "BREACHED"
                elif t_sla <= now + timedelta(hours=24):
                    sla_status = "AT_RISK"

            nodes.append({
                "id": f"task-{t.id}",
                "label": f"{t.task_code}: {t.title[:32]}...",
                "type": "task",
                "status": t.status,
                "priority": t.priority,
                "sla_status": sla_status,
                "owner_name": t.assignee.full_name if t.assignee else "Unassigned",
                "department_name": t.department.name if t.department else "General"
            })

            # Check dependencies
            if t.dependency_ids:
                for dep_id in t.dependency_ids:
                    dep_task = task_dict.get(dep_id) or db.query(Task).filter(Task.id == dep_id).first()
                    if dep_task:
                        is_crit = t.priority in ["Critical", "High"] or dep_task.priority in ["Critical", "High"]
                        if is_crit:
                            critical_path_tasks.append(t.task_code)
                            critical_path_tasks.append(dep_task.task_code)

                        is_cross_dept = dep_task.department_id != t.department_id
                        edge_type = "cross_department" if is_cross_dept else "depends_on"

                        if dep_task.status in ["Blocked", "To Do"] and t.status in ["In Progress", "Blocked"]:
                            blocked_chains += 1

                        if is_cross_dept and dep_task.status == "Blocked":
                            cross_dept_bottlenecks.append({
                                "upstream_task": dep_task.task_code,
                                "upstream_dept": dep_task.department.name if dep_task.department else "Unknown",
                                "downstream_task": t.task_code,
                                "downstream_dept": t.department.name if t.department else "Unknown",
                                "risk_impact": "Blocks cross-functional milestone progress"
                            })

                        edges.append({
                            "source": f"task-{dep_id}",
                            "target": f"task-{t.id}",
                            "type": edge_type,
                            "is_critical_path": is_crit,
                            "delay_risk_hours": 24.0 if dep_task.status == "Blocked" else 0.0
                        })

        return {
            "nodes": nodes,
            "edges": edges,
            "blocked_chains_count": blocked_chains,
            "critical_path_tasks": list(set(critical_path_tasks)),
            "cross_department_bottlenecks": cross_dept_bottlenecks
        }
