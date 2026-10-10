from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user, require_permission
from app.core import rbac
from app.models.models import User
from app.schemas.schemas import (
    DashboardOverviewResponse, DashboardTasksResponse, DashboardDepartmentMetric,
    DashboardProjectMetric, DashboardBlockersResponse, DashboardTrendItem
)
from app.services.dashboard_service import DashboardService

router = APIRouter()

@router.get("/dashboard/overview", response_model=DashboardOverviewResponse)
def get_dashboard_overview(
    current_user: User = Depends(require_permission(rbac.DASHBOARD_VIEW)),
    db: Session = Depends(get_db)
):
    service = DashboardService(db)
    return service.get_overview(current_user)

@router.get("/dashboard/tasks", response_model=DashboardTasksResponse)
def get_dashboard_tasks(
    current_user: User = Depends(require_permission(rbac.DASHBOARD_VIEW)),
    db: Session = Depends(get_db)
):
    service = DashboardService(db)
    return service.get_tasks_breakdown(current_user)

@router.get("/dashboard/departments", response_model=List[DashboardDepartmentMetric])
def get_dashboard_departments(
    current_user: User = Depends(require_permission(rbac.DASHBOARD_VIEW)),
    db: Session = Depends(get_db)
):
    service = DashboardService(db)
    return service.get_departments_performance(current_user)

@router.get("/dashboard/projects", response_model=List[DashboardProjectMetric])
def get_dashboard_projects(
    current_user: User = Depends(require_permission(rbac.DASHBOARD_VIEW)),
    db: Session = Depends(get_db)
):
    service = DashboardService(db)
    return service.get_projects_health(current_user)

@router.get("/dashboard/blockers", response_model=DashboardBlockersResponse)
def get_dashboard_blockers(
    current_user: User = Depends(require_permission(rbac.DASHBOARD_VIEW)),
    db: Session = Depends(get_db)
):
    service = DashboardService(db)
    return service.get_blockers_overview(current_user)

@router.get("/dashboard/trends", response_model=List[DashboardTrendItem])
def get_dashboard_trends(
    days: int = Query(7, ge=3, le=30),
    current_user: User = Depends(require_permission(rbac.DASHBOARD_VIEW)),
    db: Session = Depends(get_db)
):
    service = DashboardService(db)
    return service.get_trends(current_user, days=days)
