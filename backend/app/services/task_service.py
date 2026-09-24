from typing import List, Optional
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.models import Task, User, Department, Project, Notification
from app.schemas.schemas import TaskCreate, TaskUpdate
from app.repositories.task_repository import TaskRepository, ProjectRepository, NotificationRepository
from app.ai.ai_engine import ai_engine

class TaskService:
    def __init__(self, db: Session):
        self.db = db
        self.task_repo = TaskRepository(db)
        self.project_repo = ProjectRepository(db)
        self.notif_repo = NotificationRepository(db)

    def create_task(self, task_in: TaskCreate, reporter: User) -> Task:
        # Generate unique task code TSK-xxxx
        count = self.db.query(Task).count()
        task_code = f"TSK-{(count + 1001)}"

        # AI Prioritization
        ai_result = ai_engine.prioritize_task({
            "title": task_in.title,
            "priority": task_in.priority,
            "status": task_in.status,
            "sla_due_date": task_in.sla_due_date.isoformat() if task_in.sla_due_date else None,
            "blocker_count": 0,
            "dependency_count": len(task_in.dependency_ids),
            "estimated_hours": task_in.estimated_hours
        })

        db_task = Task(
            task_code=task_code,
            title=task_in.title,
            description=task_in.description,
            project_id=task_in.project_id,
            department_id=task_in.department_id,
            assignee_id=task_in.assignee_id,
            reporter_id=reporter.id,
            priority=task_in.priority,
            status=task_in.status,
            sla_due_date=task_in.sla_due_date,
            estimated_hours=task_in.estimated_hours,
            ai_priority_score=ai_result["ai_priority_score"],
            ai_risk_assessment=ai_result["ai_risk_assessment"],
            tags=task_in.tags,
            dependency_ids=task_in.dependency_ids
        )
        saved_task = self.task_repo.create(db_task)

        # Notify Assignee if set
        if saved_task.assignee_id:
            self.notif_repo.create(Notification(
                user_id=saved_task.assignee_id,
                title=f"New Task Assigned: {saved_task.task_code}",
                message=f"You have been assigned to task '{saved_task.title}'.",
                type="task",
                link_url=f"/tasks/{saved_task.id}"
            ))

        return self.task_repo.get_by_id(saved_task.id)

    def update_task(self, task_id: int, task_in: TaskUpdate, current_user: User) -> Task:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        # Permission check: Team member can update assigned or reported tasks; Admin/Dept Head can update any.
        if current_user.role not in ["Admin / COE", "Department Head"]:
            if task.assignee_id != current_user.id and task.reporter_id != current_user.id:
                raise HTTPException(status_code=403, detail="Not authorized to modify this task")

        update_data = task_in.model_dump(exclude_unset=True)

        # Handle Reassignment Notification
        if "assignee_id" in update_data and update_data["assignee_id"] != task.assignee_id:
            new_assignee = update_data["assignee_id"]
            if new_assignee:
                self.notif_repo.create(Notification(
                    user_id=new_assignee,
                    title=f"Task Reassigned: {task.task_code}",
                    message=f"Task '{task.title}' has been reassigned to you.",
                    type="task",
                    link_url=f"/tasks/{task.id}"
                ))

        for field, value in update_data.items():
            setattr(task, field, value)

        # Recalculate AI score if key fields updated
        if any(k in update_data for k in ["priority", "status", "sla_due_date", "estimated_hours"]):
            ai_res = ai_engine.prioritize_task({
                "title": task.title,
                "priority": task.priority,
                "status": task.status,
                "sla_due_date": task.sla_due_date.isoformat() if task.sla_due_date else None,
                "blocker_count": len(task.blockers),
                "dependency_count": len(task.dependency_ids or []),
                "estimated_hours": task.estimated_hours
            })
            task.ai_priority_score = ai_res["ai_priority_score"]
            task.ai_risk_assessment = ai_res["ai_risk_assessment"]

        if "status" in update_data:
            from app.services.checklist_service import ChecklistService
            ChecklistService.sync_task_status_to_checklists(self.db, task.id, task.status)

        updated = self.task_repo.update(task)
        return self.task_repo.get_by_id(updated.id)

    def trigger_ai_prioritization(self, task_id: int) -> Task:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        ai_res = ai_engine.prioritize_task({
            "title": task.title,
            "priority": task.priority,
            "status": task.status,
            "sla_due_date": task.sla_due_date.isoformat() if task.sla_due_date else None,
            "blocker_count": len(task.blockers),
            "dependency_count": len(task.dependency_ids or []),
            "estimated_hours": task.estimated_hours
        })
        task.ai_priority_score = ai_res["ai_priority_score"]
        task.ai_risk_assessment = ai_res["ai_risk_assessment"]
        self.task_repo.update(task)
        return self.task_repo.get_by_id(task.id)

    def recommend_ai_priority(self, task_id: int) -> Task:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        rec_data = ai_engine.recommend_task_priority({
            "title": task.title,
            "description": task.description,
            "department_name": task.department.name if task.department else "COE Operations",
            "project_name": task.project.name if task.project else "General",
            "sla_due_date": task.sla_due_date.isoformat() if task.sla_due_date else None,
            "priority": task.priority,
            "blocker_count": len(task.blockers),
            "dependency_count": len(task.dependency_ids or []),
            "estimated_hours": task.estimated_hours
        })

        task.ai_recommended_priority = rec_data["recommended_priority"]
        task.ai_confidence = rec_data["confidence"]
        task.ai_reasoning = rec_data["reasoning"]
        task.ai_factors = rec_data["factors"]
        task.ai_model_version = rec_data["model_version"]
        task.ai_recommendation_created_at = datetime.now()
        task.ai_approval_status = "PENDING"

        updated = self.task_repo.update(task)
        return self.task_repo.get_by_id(updated.id)

    def approve_ai_priority(self, task_id: int, current_user: User) -> Task:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        if not task.ai_recommended_priority or task.ai_approval_status != "PENDING":
            raise HTTPException(status_code=400, detail="No pending AI priority recommendation to approve.")

        # Update task priority to recommended priority
        task.priority = task.ai_recommended_priority
        task.ai_approval_status = "APPROVED"
        task.ai_approved_by = f"{current_user.full_name} ({current_user.employee_code})"
        task.ai_approved_at = datetime.now()

        updated = self.task_repo.update(task)
        return self.task_repo.get_by_id(updated.id)

    def reject_ai_priority(self, task_id: int, current_user: User) -> Task:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        task.ai_approval_status = "REJECTED"
        updated = self.task_repo.update(task)
        return self.task_repo.get_by_id(updated.id)

    def delete_task(self, task_id: int, current_user: User) -> None:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        if current_user.role not in ["Admin / COE", "Department Head"]:
            raise HTTPException(status_code=403, detail="Only Admin or Department Head can delete tasks")
        self.task_repo.delete(task)
