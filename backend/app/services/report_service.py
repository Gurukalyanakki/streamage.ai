import io
from typing import Dict, Any, Optional, List
from datetime import datetime, timezone
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException

from app.models.models import Task, Blocker, Department, Project, User
from app.utils.exporters import generate_pdf_executive_report, generate_excel_operational_report

class ReportService:
    def __init__(self, db: Session):
        self.db = db

    def gather_report_data(
        self,
        report_type: str = "Daily",
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        department_id: Optional[int] = None,
        project_id: Optional[int] = None,
        current_user: Optional[User] = None
    ) -> Dict[str, Any]:
        task_query = self.db.query(Task).options(
            joinedload(Task.department),
            joinedload(Task.assignee),
            joinedload(Task.reporter),
            joinedload(Task.project),
            joinedload(Task.blockers)
        )
        blocker_query = self.db.query(Blocker).options(
            joinedload(Blocker.task).joinedload(Task.department)
        )
        dept_query = self.db.query(Department)
        proj_query = self.db.query(Project).options(joinedload(Project.department))

        # Role scoping
        if current_user:
            role = current_user.role or "Team Member"
            if role in ["Department Head", "Team Member"] and current_user.department_id:
                department_id = current_user.department_id

        if department_id:
            task_query = task_query.filter(Task.department_id == department_id)
            blocker_query = blocker_query.join(Blocker.task).filter(Task.department_id == department_id)
            dept_query = dept_query.filter(Department.id == department_id)
            proj_query = proj_query.filter(Project.department_id == department_id)

        if project_id:
            task_query = task_query.filter(Task.project_id == project_id)

        if start_date:
            task_query = task_query.filter(Task.created_at >= start_date)
        if end_date:
            task_query = task_query.filter(Task.created_at <= end_date)

        tasks = task_query.all()
        blockers = blocker_query.all()
        departments = dept_query.all()
        projects = proj_query.all()

        total = len(tasks)
        completed = len([t for t in tasks if "DONE" in (t.status or "").upper() or "COMPLETED" in (t.status or "").upper()])
        blocked = len([t for t in tasks if "BLOCKED" in (t.status or "").upper()])
        in_prog = total - completed - blocked

        now = datetime.now(timezone.utc)
        overdue_count = 0
        sla_compliant_count = 0

        formatted_tasks = []
        for t in tasks:
            is_overdue = False
            if "DONE" not in (t.status or "").upper() and "COMPLETED" not in (t.status or "").upper() and t.sla_due_date:
                sla = t.sla_due_date.replace(tzinfo=timezone.utc) if t.sla_due_date.tzinfo is None else t.sla_due_date
                if now > sla:
                    is_overdue = True
                    overdue_count += 1
                else:
                    sla_compliant_count += 1
            else:
                sla_compliant_count += 1

            formatted_tasks.append({
                "id": t.id,
                "task_code": t.task_code,
                "title": t.title,
                "department_name": t.department.name if t.department else "General",
                "assignee_name": t.assignee.full_name if t.assignee else "Unassigned",
                "priority": t.priority,
                "status": t.status,
                "ai_priority_score": t.ai_priority_score or 50.0,
                "sla_due_date": t.sla_due_date.strftime("%Y-%m-%d") if t.sla_due_date else "N/A",
                "estimated_hours": t.estimated_hours or 0.0,
                "actual_hours": t.actual_hours or 0.0,
                "is_overdue": is_overdue
            })

        completion_pct = round((completed / total * 100), 1) if total > 0 else 0.0
        sla_pct = round((sla_compliant_count / total * 100), 1) if total > 0 else 100.0

        # Department performance
        dept_data = []
        for d in departments:
            d_tasks = [t for t in tasks if t.department_id == d.id]
            d_tot = len(d_tasks)
            d_comp = len([t for t in d_tasks if "DONE" in (t.status or "").upper() or "COMPLETED" in (t.status or "").upper()])
            d_blk = len([t for t in d_tasks if "BLOCKED" in (t.status or "").upper()])
            dept_data.append({
                "department_id": d.id,
                "department_name": d.name,
                "department_code": d.code,
                "total_tasks": d_tot,
                "completed_tasks": d_comp,
                "blocked_tasks": d_blk,
                "completion_rate": round((d_comp / d_tot * 100), 1) if d_tot > 0 else 0.0,
                "sla_compliance_rate": 100.0
            })

        # Project performance
        proj_data = []
        for p in projects:
            p_tasks = [t for t in tasks if t.project_id == p.id]
            p_tot = len(p_tasks)
            p_comp = len([t for t in p_tasks if "DONE" in (t.status or "").upper() or "COMPLETED" in (t.status or "").upper()])
            p_blk = len([t for t in p_tasks if "BLOCKED" in (t.status or "").upper()])
            proj_data.append({
                "project_id": p.id,
                "name": p.name,
                "key": p.key,
                "status": p.status,
                "progress": round((p_comp / p_tot * 100), 1) if p_tot > 0 else (p.progress or 0.0),
                "total_tasks": p_tot,
                "completed_tasks": p_comp,
                "blocked_tasks": p_blk
            })

        # Blocker list & recurring grouping
        formatted_blockers = []
        rec_map: Dict[str, int] = {}
        for b in blockers:
            formatted_blockers.append({
                "id": b.id,
                "title": b.title,
                "severity": b.severity,
                "status": b.status,
                "task_code": b.task.task_code if b.task else f"TSK-{b.task_id}",
                "delay_impact_days": b.delay_impact_days or 1,
                "created_by": b.created_by or "System",
                "resolved_by": b.resolved_by or ("Resolved" if b.status == "RESOLVED" else "Pending")
            })
            rec_map[b.title] = rec_map.get(b.title, 0) + 1

        recurring_blockers = [{"title": k, "frequency": v} for k, v in rec_map.items()]

        scope_label = "Organization-Wide Telemetry"
        if department_id and departments:
            scope_label = f"Department Scope: {departments[0].name}"

        return {
            "report_type": report_type,
            "scope_label": scope_label,
            "total_tasks": total,
            "completed_tasks": completed,
            "in_progress_tasks": in_prog,
            "overdue_tasks_count": overdue_count,
            "blocked_tasks_count": blocked,
            "active_blockers_count": len([b for b in blockers if b.status != "RESOLVED"]),
            "completion_percentage": completion_pct,
            "sla_compliance_rate": sla_pct,
            "tasks": formatted_tasks,
            "departments": dept_data,
            "projects": proj_data,
            "blockers": formatted_blockers,
            "recurring_blockers": recurring_blockers,
            "generated_at": datetime.now(timezone.utc).isoformat()
        }

    def generate_pdf(self, report_data: Dict[str, Any]) -> bytes:
        kpi = {
            "total_tasks": report_data.get("total_tasks", 0),
            "completed_tasks": report_data.get("completed_tasks", 0),
            "active_blockers_count": report_data.get("active_blockers_count", 0),
            "overdue_tasks": report_data.get("overdue_tasks_count", 0),
            "sla_compliance_rate": report_data.get("sla_compliance_rate", 100.0),
            "avg_resolution_hours": 4.5,
            "high_risk_tasks_count": len([t for t in report_data.get("tasks", []) if t.get("ai_priority_score", 0) >= 70]),
            "blocker_turnaround_days": 1.2
        }
        return generate_pdf_executive_report(kpi, report_data.get("tasks", []))

    def generate_excel(self, report_data: Dict[str, Any]) -> bytes:
        return generate_excel_operational_report(report_data)
