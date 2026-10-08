from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import (
    get_current_user, require_permission, get_scoped_department_id,
    verify_blocker_access, verify_task_access
)
from app.schemas.schemas import BlockerCreate, BlockerUpdate, BlockerRead, BlockerResolve, BlockerMetricsResponse, AIBlockerPredictionResult
from app.services.blocker_service import BlockerService
from app.services.realtime_service import RealtimeService
from app.repositories.task_repository import BlockerRepository, TaskRepository
from app.models.models import User, Task, Blocker
from app.core import rbac

router = APIRouter()

@router.get("/blockers/metrics", response_model=BlockerMetricsResponse)
def get_blocker_metrics(
    department_id: Optional[int] = Query(None),
    current_user: User = Depends(require_permission(rbac.TASK_VIEW)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    service = BlockerService(db)
    return service.get_blocker_metrics(department_id=scoped_dept_id)

@router.get("/blockers", response_model=List[BlockerRead])
def list_blockers(
    status: Optional[str] = Query(None),
    task_id: Optional[int] = Query(None),
    severity: Optional[str] = Query(None),
    department_id: Optional[int] = Query(None),
    current_user: User = Depends(require_permission(rbac.TASK_VIEW)),
    db: Session = Depends(get_db)
):
    repo = BlockerRepository(db)
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    return repo.get_all(status=status, task_id=task_id, severity=severity, department_id=scoped_dept_id)

@router.get("/blockers/{blocker_id}", response_model=BlockerRead)
def get_blocker_detail(
    blocker_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_VIEW)),
    db: Session = Depends(get_db)
):
    service = BlockerService(db)
    blocker = service.get_blocker(blocker_id)
    verify_blocker_access(current_user, blocker, action="view")
    return blocker

@router.post("/blockers", response_model=BlockerRead, status_code=status.HTTP_201_CREATED)
def create_blocker(
    blocker_in: BlockerCreate,
    current_user: User = Depends(require_permission(rbac.TASK_MARK_BLOCKER)),
    db: Session = Depends(get_db)
):
    task = db.query(Task).filter(Task.id == blocker_in.task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    verify_task_access(current_user, task, action="blocker")
    service = BlockerService(db)
    created = service.create_blocker(blocker_in, current_user)
    db.refresh(task)
    RealtimeService.emit_blocker_event("BLOCKER_CREATED", created, task, current_user)
    return created

@router.patch("/blockers/{blocker_id}", response_model=BlockerRead)
@router.put("/blockers/{blocker_id}", response_model=BlockerRead)
def update_blocker(
    blocker_id: int,
    blocker_update: BlockerUpdate,
    current_user: User = Depends(require_permission(rbac.TASK_MARK_BLOCKER)),
    db: Session = Depends(get_db)
):
    service = BlockerService(db)
    blocker = service.get_blocker(blocker_id)
    verify_blocker_access(current_user, blocker, action="edit")
    updated = service.update_blocker(blocker_id, blocker_update, current_user)
    task = db.query(Task).filter(Task.id == updated.task_id).first()
    RealtimeService.emit_blocker_event("BLOCKER_UPDATED", updated, task, current_user, changes=blocker_update.model_dump(exclude_unset=True))
    return updated

@router.post("/blockers/{blocker_id}/resolve", response_model=BlockerRead)
@router.patch("/blockers/{blocker_id}/resolve", response_model=BlockerRead)
def resolve_blocker(
    blocker_id: int,
    resolve_in: BlockerResolve,
    current_user: User = Depends(require_permission(rbac.TASK_MARK_BLOCKER)),
    db: Session = Depends(get_db)
):
    service = BlockerService(db)
    blocker = service.get_blocker(blocker_id)
    verify_blocker_access(current_user, blocker, action="edit")
    resolution_text = resolve_in.resolution or resolve_in.resolution_notes or "Resolved by manager/team member"
    resolved = service.resolve_blocker(blocker_id, resolution_text, current_user)
    task = db.query(Task).filter(Task.id == resolved.task_id).first()
    RealtimeService.emit_blocker_event("BLOCKER_RESOLVED", resolved, task, current_user, changes={"resolution": resolution_text, "status": "RESOLVED"})
    return resolved

@router.get("/blockers/predict/{task_id}", response_model=AIBlockerPredictionResult)
@router.post("/blockers/predict/{task_id}", response_model=AIBlockerPredictionResult)
def predict_task_blockers(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_VIEW_AI_INSIGHTS)),
    db: Session = Depends(get_db)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    verify_task_access(current_user, task, action="view")
    service = BlockerService(db)
    return service.predict_task_blockers(task_id)
