from datetime import datetime, timezone
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session

from app.models.models import AuditLog, Notification, User, Department, Task, Blocker

def utc_now():
    return datetime.now(timezone.utc)

class EventService:
    @staticmethod
    def log_audit(
        db: Session,
        user_id: Optional[int],
        action: str,
        entity_type: str,
        entity_id: Optional[int],
        details: str,
        severity: str = "INFO",
        ip_address: Optional[str] = None,
        previous_value: Optional[Dict[str, Any]] = None,
        new_value: Optional[Dict[str, Any]] = None,
    ) -> AuditLog:
        """Records an immutable audit event."""
        log = AuditLog(
            user_id=user_id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            severity=severity,
            ip_address=ip_address,
            previous_value=previous_value,
            new_value=new_value,
            details=details,
            created_at=utc_now(),
        )
        db.add(log)
        try:
            db.flush()
        except Exception:
            pass
        return log

    @staticmethod
    def send_notification(
        db: Session,
        user_id: int,
        title: str,
        message: str,
        category: str = "Task",
        priority: str = "Informational",
        type_: str = "system",
        task_id: Optional[int] = None,
        link_url: Optional[str] = None,
    ) -> Notification:
        """Dispatches an in-app and enterprise notification."""
        notif = Notification(
            user_id=user_id,
            task_id=task_id,
            category=category,
            priority=priority,
            title=title,
            message=message,
            type=type_,
            link_url=link_url,
            is_read=False,
            status="SENT",
            created_at=utc_now(),
        )
        db.add(notif)
        try:
            db.flush()
        except Exception:
            pass
        return notif

    @classmethod
    def emit_task_event(cls, db: Session, event_name: str, task: Task, actor: Optional[User], extra_details: str = ""):
        """Handles lifecycle events for tasks."""
        actor_name = actor.full_name if actor else "Streamage System"
        actor_id = actor.id if actor else None

        cls.log_audit(
            db=db,
            user_id=actor_id,
            action=event_name,
            entity_type="Task",
            entity_id=task.id,
            details=f"{actor_name} triggered {event_name} on task [{task.task_code}]: {task.title}. {extra_details}".strip(),
            severity="INFO" if event_name != "TASK_BLOCKED" else "WARNING"
        )

        # Notify assignee if someone else acted
        if task.assignee_id and (actor is None or task.assignee_id != actor.id):
            cls.send_notification(
                db=db,
                user_id=task.assignee_id,
                title=f"Task Update: {task.task_code}",
                message=f"{event_name} triggered on '{task.title}' by {actor_name}.",
                category="Task",
                priority="High" if event_name in ["TASK_BLOCKED", "SLA_WARNING"] else "Informational",
                task_id=task.id,
                link_url=f"/app/tasks"
            )

        # If blocked, notify department head and COE admins
        if event_name == "TASK_BLOCKED":
            dept = db.query(Department).filter(Department.id == task.department_id).first()
            if dept and dept.head_id:
                cls.send_notification(
                    db=db,
                    user_id=dept.head_id,
                    title=f"Blocker Escalation: Task {task.task_code}",
                    message=f"Task '{task.title}' was marked as BLOCKED in your department.",
                    category="Blocker",
                    priority="High",
                    task_id=task.id,
                    link_url=f"/app/blockers"
                )

    @classmethod
    def emit_blocker_event(cls, db: Session, event_name: str, blocker: Blocker, actor: Optional[User]):
        """Handles lifecycle events for blockers."""
        actor_name = actor.full_name if actor else "Streamage System"
        actor_id = actor.id if actor else None
        severity_map = {"CRITICAL": "CRITICAL", "HIGH": "WARNING", "MEDIUM": "INFO", "LOW": "INFO"}

        cls.log_audit(
            db=db,
            user_id=actor_id,
            action=event_name,
            entity_type="Blocker",
            entity_id=blocker.id,
            details=f"{actor_name} triggered {event_name} on blocker [{blocker.title}] (Severity: {blocker.severity}).",
            severity=severity_map.get(blocker.severity, "INFO")
        )

        # Notify blocker owner
        if blocker.owner_id and (actor is None or blocker.owner_id != actor.id):
            cls.send_notification(
                db=db,
                user_id=blocker.owner_id,
                title=f"Blocker Assigned: {blocker.title}",
                message=f"You are assigned to resolve blocker '{blocker.title}' (Severity: {blocker.severity}).",
                category="Blocker",
                priority="Critical" if blocker.severity == "CRITICAL" else "High",
                task_id=blocker.task_id,
                link_url=f"/app/blockers"
            )
