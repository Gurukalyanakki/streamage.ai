from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user, require_permission, get_scoped_department_id
from app.core import rbac
from app.schemas.schemas import UserRead, UserWorkload
from app.models.models import User, Task

user_router = APIRouter()

@user_router.get("/users", response_model=List[UserRead])
def list_users(
    department_id: Optional[int] = Query(None),
    current_user: User = Depends(require_permission(rbac.EMPLOYEE_VIEW)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    query = db.query(User).filter(User.is_active == True)
    if scoped_dept_id:
        query = query.filter(User.department_id == scoped_dept_id)
    return query.all()

@user_router.get("/users/workload", response_model=List[UserWorkload])
def get_users_workload(
    department_id: Optional[int] = Query(None),
    current_user: User = Depends(require_permission(rbac.EMPLOYEE_VIEW)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    query = db.query(User).filter(User.is_active == True)
    if scoped_dept_id:
        query = query.filter(User.department_id == scoped_dept_id)
    users = query.all()

    workload_list = []
    STANDARD_CAPACITY_HOURS = 40.0  # Standard 40 hours weekly capacity baseline

    for u in users:
        # Active tasks (Not Completed / Done)
        active_tasks = db.query(Task).filter(
            Task.assignee_id == u.id,
            Task.status.notin_(["Done", "DONE", "Completed"])
        ).all()

        task_count = len(active_tasks)
        total_est_hours = sum(t.estimated_hours for t in active_tasks if t.estimated_hours)
        workload_pct = round(min(100.0, (total_est_hours / STANDARD_CAPACITY_HOURS) * 100.0), 1) if STANDARD_CAPACITY_HOURS > 0 else 0.0

        workload_list.append(UserWorkload(
            user_id=u.id,
            full_name=u.full_name,
            employee_code=u.employee_code,
            department_id=u.department_id,
            role=u.role,
            active_task_count=task_count,
            total_estimated_hours=float(total_est_hours),
            workload_percentage=float(workload_pct)
        ))

    return workload_list
