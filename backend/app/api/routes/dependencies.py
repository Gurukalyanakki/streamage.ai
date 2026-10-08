from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, get_scoped_department_id
from app.models.models import User
from app.schemas.schemas import DependencyGraphResponse
from app.services.dependency_service import DependencyService

router = APIRouter(prefix="/dependencies", tags=["Dependency Intelligence & Critical Path"])

@router.get("/graph", response_model=DependencyGraphResponse)
def get_dependency_graph(
    department_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Returns dependency graph nodes, edges, blocked chains, and critical path.
    Strictly department-scoped for Department Head & Team Member.
    """
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    return DependencyService.get_dependency_graph(db, scoped_dept_id)
