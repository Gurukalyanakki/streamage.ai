from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_permission
from app.core import rbac
from app.models.models import User
from app.schemas.schemas import (
    ChecklistItemCreate, ChecklistItemUpdate, ChecklistItemRead,
    ChecklistItemLinkTask, ChecklistItemConvertToTask, TaskRead
)
from app.services.checklist_service import ChecklistService

router = APIRouter(tags=["Checklists & Personal Work Execution"])

@router.get("/checklists", response_model=List[ChecklistItemRead])
def get_personal_checklist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns the authenticated user's persistent personal checklist."""
    return ChecklistService.get_personal_checklist(db, current_user.id)

@router.post("/checklists", response_model=ChecklistItemRead, status_code=status.HTTP_201_CREATED)
def create_personal_checklist_item(
    item_in: ChecklistItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Creates a new personal checklist item."""
    return ChecklistService.create_personal_item(db, current_user, item_in)

@router.patch("/checklists/{item_id}", response_model=ChecklistItemRead)
def update_checklist_item(
    item_id: int,
    item_in: ChecklistItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Updates title, position, or metadata of a checklist item."""
    return ChecklistService.update_item(db, item_id, item_in, current_user)

@router.post("/checklists/{item_id}/toggle", response_model=ChecklistItemRead)
def toggle_checklist_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Toggles completion state of a checklist item."""
    return ChecklistService.toggle_item(db, item_id, current_user)

@router.delete("/checklists/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_checklist_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Deletes a checklist item."""
    ChecklistService.delete_item(db, item_id, current_user)
    return None

@router.post("/checklists/{item_id}/link-task", response_model=ChecklistItemRead)
def link_existing_task_to_checklist(
    item_id: int,
    link_in: ChecklistItemLinkTask,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Links an existing Streamage Task to the checklist item for synchronized state."""
    return ChecklistService.link_task(db, item_id, link_in.task_id, current_user)

@router.post("/checklists/{item_id}/convert-to-task", response_model=ChecklistItemRead)
def convert_checklist_item_to_task(
    item_id: int,
    convert_in: ChecklistItemConvertToTask,
    current_user: User = Depends(require_permission(rbac.TASK_CREATE)),
    db: Session = Depends(get_db)
):
    """Converts a checklist item into a real Task and links it."""
    item, _ = ChecklistService.convert_to_task(db, item_id, convert_in, current_user)
    return item

# --- Project-level Checklist Endpoints ---
@router.get("/projects/{project_id}/checklist", response_model=List[ChecklistItemRead])
def get_project_checklist(
    project_id: int,
    current_user: User = Depends(require_permission(rbac.PROJECT_VIEW)),
    db: Session = Depends(get_db)
):
    """Retrieves all checklist items associated with the specified project."""
    return ChecklistService.get_project_checklist(db, project_id, current_user)

@router.post("/projects/{project_id}/checklist", response_model=ChecklistItemRead, status_code=status.HTTP_201_CREATED)
def create_project_checklist_item(
    project_id: int,
    item_in: ChecklistItemCreate,
    current_user: User = Depends(require_permission(rbac.PROJECT_EDIT)),
    db: Session = Depends(get_db)
):
    """Creates a checklist item specifically within the project scope."""
    return ChecklistService.create_project_item(db, project_id, item_in, current_user)
