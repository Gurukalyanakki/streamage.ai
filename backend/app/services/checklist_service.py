from typing import List, Optional, Tuple
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.models import ChecklistItem, Task, Project, User
from app.schemas.schemas import ChecklistItemCreate, ChecklistItemUpdate, ChecklistItemConvertToTask, TaskCreate
from app.core.security import verify_project_access, verify_task_access
from app.services.task_service import TaskService
from app.services.realtime_service import RealtimeService

def utc_now():
    return datetime.now(timezone.utc)

class ChecklistService:
    @staticmethod
    def get_personal_checklist(db: Session, user_id: int) -> List[ChecklistItem]:
        """Retrieves personal checklist items belonging exclusively to the user."""
        return db.query(ChecklistItem).filter(
            ChecklistItem.user_id == user_id,
            ChecklistItem.project_id == None
        ).order_by(ChecklistItem.completed.asc(), ChecklistItem.position.asc(), ChecklistItem.created_at.desc()).all()

    @staticmethod
    def create_personal_item(db: Session, user: User, item_in: ChecklistItemCreate) -> ChecklistItem:
        """Creates a personal checklist item for the user."""
        is_completed = False
        if item_in.task_id:
            task = db.query(Task).filter(Task.id == item_in.task_id).first()
            if task:
                verify_task_access(user, task, action="view")
                is_completed = task.status in ["Completed", "DONE"]

        item = ChecklistItem(
            user_id=user.id,
            title=item_in.title.strip(),
            completed=is_completed,
            task_id=item_in.task_id,
            project_id=None,
            position=item_in.position or 0,
            created_at=utc_now(),
            updated_at=utc_now()
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def get_item(db: Session, item_id: int, current_user: User) -> ChecklistItem:
        item = db.query(ChecklistItem).filter(ChecklistItem.id == item_id).first()
        if not item:
            raise HTTPException(status_code=404, detail="Checklist item not found")

        if item.project_id:
            project = db.query(Project).filter(Project.id == item.project_id).first()
            if project:
                verify_project_access(current_user, project, action="view")
        else:
            if item.user_id != current_user.id and current_user.role != "Admin / COE":
                raise HTTPException(status_code=403, detail="Access forbidden: Item belongs to another user")

        return item

    @staticmethod
    def update_item(db: Session, item_id: int, item_in: ChecklistItemUpdate, current_user: User) -> ChecklistItem:
        item = ChecklistService.get_item(db, item_id, current_user)

        update_data = item_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(item, field, value)

        item.updated_at = utc_now()
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def toggle_item(db: Session, item_id: int, current_user: User) -> ChecklistItem:
        item = ChecklistService.get_item(db, item_id, current_user)
        item.completed = not item.completed
        item.updated_at = utc_now()
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def delete_item(db: Session, item_id: int, current_user: User) -> bool:
        item = ChecklistService.get_item(db, item_id, current_user)
        db.delete(item)
        db.commit()
        return True

    @staticmethod
    def link_task(db: Session, item_id: int, task_id: int, current_user: User) -> ChecklistItem:
        item = ChecklistService.get_item(db, item_id, current_user)
        task = db.query(Task).filter(Task.id == task_id).first()
        if not task:
            raise HTTPException(status_code=404, detail="Task not found to link")

        verify_task_access(current_user, task, action="view")

        item.task_id = task.id
        if task.project_id and not item.project_id:
            # Associate project if converting or linking
            pass
        item.completed = task.status in ["Completed", "DONE"]
        item.updated_at = utc_now()
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def convert_to_task(
        db: Session,
        item_id: int,
        convert_in: ChecklistItemConvertToTask,
        current_user: User
    ) -> Tuple[ChecklistItem, Task]:
        item = ChecklistService.get_item(db, item_id, current_user)

        dept_id = convert_in.department_id or current_user.department_id or 1
        task_in = TaskCreate(
            title=item.title,
            description=convert_in.description or f"Created from checklist item #{item.id}",
            project_id=convert_in.project_id or item.project_id,
            department_id=dept_id,
            assignee_id=convert_in.assignee_id or current_user.id,
            priority=convert_in.priority or "Medium",
            status="To Do",
            sla_due_date=convert_in.sla_due_date,
            estimated_hours=convert_in.estimated_hours or 4.0
        )

        service = TaskService(db)
        new_task = service.create_task(task_in, current_user)

        # Link checklist item to newly created task
        item.task_id = new_task.id
        if new_task.project_id:
            item.project_id = new_task.project_id
        item.completed = False
        item.updated_at = utc_now()
        db.commit()
        db.refresh(item)

        RealtimeService.emit_task_event("TASK_CREATED", new_task, current_user)
        return item, new_task

    @staticmethod
    def get_project_checklist(db: Session, project_id: int, current_user: User) -> List[ChecklistItem]:
        """Retrieves project-scoped checklist items."""
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

        verify_project_access(current_user, project, action="view")

        return db.query(ChecklistItem).filter(
            ChecklistItem.project_id == project_id
        ).order_by(ChecklistItem.completed.asc(), ChecklistItem.position.asc(), ChecklistItem.created_at.desc()).all()

    @staticmethod
    def create_project_item(
        db: Session,
        project_id: int,
        item_in: ChecklistItemCreate,
        current_user: User
    ) -> ChecklistItem:
        """Creates a checklist item tied to a specific project."""
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

        verify_project_access(current_user, project, action="edit")

        is_completed = False
        if item_in.task_id:
            task = db.query(Task).filter(Task.id == item_in.task_id).first()
            if task:
                is_completed = task.status in ["Completed", "DONE"]

        item = ChecklistItem(
            user_id=current_user.id,
            title=item_in.title.strip(),
            completed=is_completed,
            task_id=item_in.task_id,
            project_id=project_id,
            position=item_in.position or 0,
            created_at=utc_now(),
            updated_at=utc_now()
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def sync_task_status_to_checklists(db: Session, task_id: int, task_status: str):
        """
        Synchronizes the completion status of all checklist items referencing this task.
        If Task is Completed/DONE -> item.completed = True.
        Else -> item.completed = False.
        """
        is_done = task_status in ["Completed", "DONE"]
        linked_items = db.query(ChecklistItem).filter(ChecklistItem.task_id == task_id).all()
        for item in linked_items:
            if item.completed != is_done:
                item.completed = is_done
                item.updated_at = utc_now()
        db.commit()
