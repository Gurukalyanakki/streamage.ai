from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import (
    get_current_user, require_permission, get_scoped_department_id,
    verify_department_scope, verify_project_access
)
from app.core import rbac
from app.schemas.schemas import DepartmentRead, DepartmentCreate, ProjectRead, ProjectCreate, ProjectUpdate
from app.repositories.user_repository import DepartmentRepository
from app.repositories.task_repository import ProjectRepository
from app.models.models import Department, Project, User, Task

dept_router = APIRouter()
proj_router = APIRouter()

# --- Departments ---
@dept_router.get("/departments/public", response_model=List[DepartmentRead])
def list_departments_public(db: Session = Depends(get_db)):
    repo = DepartmentRepository(db)
    return repo.get_all()

@dept_router.get("/departments", response_model=List[DepartmentRead])
def list_departments(
    current_user: User = Depends(require_permission(rbac.DEPARTMENT_VIEW)),
    db: Session = Depends(get_db)
):
    repo = DepartmentRepository(db)
    if current_user.role in [rbac.ADMIN_COE, rbac.VIEWER]:
        return repo.get_all()

    # Department Head & Team Member are scoped to their own department
    if current_user.department_id:
        dept = repo.get_by_id(current_user.department_id)
        return [dept] if dept else []
    return []

@dept_router.post("/departments", response_model=DepartmentRead, status_code=status.HTTP_201_CREATED)
def create_department(
    dept_in: DepartmentCreate,
    current_user: User = Depends(require_permission(rbac.DEPARTMENT_MANAGE)),
    db: Session = Depends(get_db)
):
    repo = DepartmentRepository(db)
    if repo.get_by_code(dept_in.code):
        raise HTTPException(status_code=400, detail="Department code already exists")
    new_dept = Department(
        name=dept_in.name,
        code=dept_in.code,
        description=dept_in.description,
        head_id=dept_in.head_id
    )
    return repo.create(new_dept)

# --- Projects ---
@proj_router.get("/projects", response_model=List[ProjectRead])
def list_projects(
    department_id: Optional[int] = None,
    current_user: User = Depends(require_permission(rbac.PROJECT_VIEW)),
    db: Session = Depends(get_db)
):
    repo = ProjectRepository(db)
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    return repo.get_all(department_id=scoped_dept_id)

from app.services.realtime_service import RealtimeService

@proj_router.post("/projects", response_model=ProjectRead, status_code=status.HTTP_201_CREATED)
def create_project(
    proj_in: ProjectCreate,
    current_user: User = Depends(require_permission(rbac.PROJECT_CREATE)),
    db: Session = Depends(get_db)
):
    verify_department_scope(current_user, proj_in.department_id)
    repo = ProjectRepository(db)
    new_proj = Project(
        name=proj_in.name,
        key=proj_in.key,
        description=proj_in.description,
        department_id=proj_in.department_id,
        owner_id=proj_in.owner_id or current_user.id,
        target_date=proj_in.target_date,
        status="Active"
    )
    created = repo.create(new_proj)
    RealtimeService.emit_project_event("PROJECT_CREATED", created, current_user)
    return created

@proj_router.get("/projects/{project_id}", response_model=ProjectRead)
def get_project_by_id(
    project_id: int,
    current_user: User = Depends(require_permission(rbac.PROJECT_VIEW)),
    db: Session = Depends(get_db)
):
    repo = ProjectRepository(db)
    proj = repo.get_by_id(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    verify_project_access(current_user, proj, action="view")
    return proj

@proj_router.get("/projects/{project_id}/tasks")
def get_project_tasks(
    project_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_VIEW)),
    db: Session = Depends(get_db)
):
    repo = ProjectRepository(db)
    proj = repo.get_by_id(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    verify_project_access(current_user, proj, action="view")
    tasks = db.query(Task).filter(Task.project_id == project_id).all()
    return tasks

@proj_router.put("/projects/{project_id}", response_model=ProjectRead)
def update_project(
    project_id: int,
    proj_in: ProjectUpdate,
    current_user: User = Depends(require_permission(rbac.PROJECT_EDIT)),
    db: Session = Depends(get_db)
):
    repo = ProjectRepository(db)
    proj = repo.get_by_id(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    verify_project_access(current_user, proj, action="edit")

    if proj_in.department_id is not None:
        verify_department_scope(current_user, proj_in.department_id)

    update_data = proj_in.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(proj, field, val)

    updated = repo.update(proj)
    event_type = "MILESTONE_UPDATED" if "milestones" in update_data else "PROJECT_UPDATED"
    RealtimeService.emit_project_event(event_type, updated, current_user, changes=update_data)
    return updated
