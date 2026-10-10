from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user, require_permission, get_scoped_department_id
from app.schemas.schemas import KPIMetrics
from app.services.analytics_service import AnalyticsService
from app.repositories.task_repository import TaskRepository
from app.utils.exporters import generate_csv_report, generate_pdf_executive_report
from app.models.models import User
from app.core import rbac
from pydantic import BaseModel
from app.services.report_service import ReportService
from datetime import datetime

analytics_router = APIRouter()
reports_router = APIRouter()

@analytics_router.get("/analytics/kpis", response_model=KPIMetrics)
def get_kpi_analytics(
    department_id: Optional[int] = None,
    current_user: User = Depends(require_permission(rbac.DASHBOARD_VIEW)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    service = AnalyticsService(db)
    return service.get_kpi_metrics(department_id=scoped_dept_id)

@reports_router.get("/reports/csv")
def download_csv_report(
    department_id: Optional[int] = None,
    current_user: User = Depends(require_permission(rbac.REPORT_GENERATE)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    task_repo = TaskRepository(db)
    tasks = task_repo.get_all(department_id=scoped_dept_id)

    data = []
    for t in tasks:
        data.append({
            "task_code": t.task_code,
            "title": t.title,
            "department_name": t.department.name if t.department else "",
            "assignee_name": t.assignee.full_name if t.assignee else "Unassigned",
            "priority": t.priority,
            "status": t.status,
            "ai_priority_score": t.ai_priority_score,
            "sla_due_date": t.sla_due_date.strftime("%Y-%m-%d") if t.sla_due_date else "",
            "estimated_hours": t.estimated_hours,
            "actual_hours": t.actual_hours
        })

    csv_content = generate_csv_report(data)
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="streamage_tasks_report.csv"'}
    )

@reports_router.get("/reports/pdf")
def download_pdf_executive_report(
    department_id: Optional[int] = None,
    current_user: User = Depends(require_permission(rbac.REPORT_GENERATE)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    analytics_svc = AnalyticsService(db)
    kpi = analytics_svc.get_kpi_metrics(department_id=scoped_dept_id).model_dump()

    task_repo = TaskRepository(db)
    tasks = task_repo.get_all(department_id=scoped_dept_id)
    task_data = []
    for t in tasks:
        task_data.append({
            "task_code": t.task_code,
            "title": t.title,
            "department_name": t.department.name if t.department else "",
            "status": t.status,
            "priority": t.priority,
            "ai_priority_score": t.ai_priority_score
        })

    pdf_bytes = generate_pdf_executive_report(kpi, task_data)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="streamage_executive_kpi_report.pdf"'}
    )

class ReportGenerateRequest(BaseModel):
    report_type: str = "Daily"  # Daily, Weekly, Monthly
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    department_id: Optional[int] = None
    project_id: Optional[int] = None

@reports_router.post("/reports/preview")
def preview_report(
    req: ReportGenerateRequest,
    current_user: User = Depends(require_permission(rbac.REPORT_GENERATE)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, req.department_id)
    service = ReportService(db)
    s_date = datetime.fromisoformat(req.start_date) if req.start_date else None
    e_date = datetime.fromisoformat(req.end_date) if req.end_date else None
    return service.gather_report_data(
        report_type=req.report_type,
        start_date=s_date,
        end_date=e_date,
        department_id=scoped_dept_id,
        project_id=req.project_id,
        current_user=current_user
    )

@reports_router.post("/reports/generate/pdf")
def generate_pdf_report(
    req: ReportGenerateRequest,
    current_user: User = Depends(require_permission(rbac.REPORT_GENERATE)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, req.department_id)
    service = ReportService(db)
    s_date = datetime.fromisoformat(req.start_date) if req.start_date else None
    e_date = datetime.fromisoformat(req.end_date) if req.end_date else None
    data = service.gather_report_data(
        report_type=req.report_type,
        start_date=s_date,
        end_date=e_date,
        department_id=scoped_dept_id,
        project_id=req.project_id,
        current_user=current_user
    )
    pdf_bytes = service.generate_pdf(data)
    filename = f"streamage_{req.report_type.lower()}_report.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )

@reports_router.post("/reports/generate/excel")
def generate_excel_report(
    req: ReportGenerateRequest,
    current_user: User = Depends(require_permission(rbac.REPORT_GENERATE)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, req.department_id)
    service = ReportService(db)
    s_date = datetime.fromisoformat(req.start_date) if req.start_date else None
    e_date = datetime.fromisoformat(req.end_date) if req.end_date else None
    data = service.gather_report_data(
        report_type=req.report_type,
        start_date=s_date,
        end_date=e_date,
        department_id=scoped_dept_id,
        project_id=req.project_id,
        current_user=current_user
    )
    excel_bytes = service.generate_excel(data)
    filename = f"streamage_{req.report_type.lower()}_report.xlsx"
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )
