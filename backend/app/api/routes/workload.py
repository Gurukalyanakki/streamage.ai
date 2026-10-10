from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_permission, get_scoped_department_id
from app.core.rbac import WORKLOAD_VIEW, WORKLOAD_MANAGE, DEPARTMENT_HEAD
from app.models.models import User, Task
from app.schemas.schemas import CapacityPlanningResponse, RebalanceExecuteRequest
from app.services.workload_service import WorkloadService

router = APIRouter(prefix="/workload", tags=["Workforce Capacity & Workload Balancing"])

@router.get("/capacity", response_model=CapacityPlanningResponse)
def get_workforce_capacity(
    department_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Returns workforce capacity planning, utilization %,
    overloaded/underutilized employees, and AI workload recommendations.
    Strictly department-scoped for Department Head & Team Member.
    """
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    return WorkloadService.get_capacity_planning(db, scoped_dept_id)

@router.post("/rebalance")
def execute_workload_rebalance(
    req: RebalanceExecuteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(WORKLOAD_MANAGE))
):
    """
    Applies human-confirmed workload task reassignment from AI suggestions.
    Enforces that Department Head can only rebalance tasks and assignees in their department.
    """
    if current_user.role == DEPARTMENT_HEAD:
        # Validate all tasks belong to current_user's department
        tasks = db.query(Task).filter(Task.id.in_(req.task_ids)).all()
        for t in tasks:
            if t.department_id != current_user.department_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Cannot reassign task #{t.task_code} belonging to another department."
                )
        # Validate target user belongs to current_user's department
        target_user = db.query(User).filter(User.id == req.to_user_id).first()
        if not target_user or target_user.department_id != current_user.department_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot rebalance tasks to an employee in another department."
            )

    try:
        res = WorkloadService.execute_rebalance(
            db=db,
            task_ids=req.task_ids,
            to_user_id=req.to_user_id,
            actor=current_user,
            reason=req.reason or "AI Workload Rebalance Executed"
        )
        return res
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
