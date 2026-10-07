import asyncio
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from app.core.websocket_manager import ws_manager
from app.models.models import Task, Blocker, Project, User

def utc_now_iso():
    return datetime.now(timezone.utc).isoformat()

class RealtimeService:
    """
    Central real-time event dispatcher.
    Ensures consistent event payload shapes, server-side RBAC scoping,
    and asynchronous delivery after database transactions are committed.
    """

    @staticmethod
    def _dispatch_async(coro):
        """Safely dispatches coroutine to current or running event loop."""
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(coro)
        except RuntimeError:
            asyncio.run(coro)

    @classmethod
    def emit_task_event(
        cls,
        event_type: str,
        task: Task,
        actor: Optional[User] = None,
        changes: Optional[Dict[str, Any]] = None,
        extra_data: Optional[Dict[str, Any]] = None
    ):
        """
        Emits task lifecycle events (TASK_CREATED, TASK_UPDATED, TASK_STATUS_CHANGED,
        TASK_PRIORITY_CHANGED, TASK_ASSIGNED, TASK_DELETED) to:
        1. Connected project room
        2. Assignee / Reporter personal rooms (/ws/my-work)
        """
        actor_data = {
            "id": actor.id if actor else 0,
            "name": actor.full_name if actor else "Streamage System",
            "role": actor.role if actor else "System"
        }

        task_payload = {
            "id": task.id,
            "task_code": task.task_code,
            "title": task.title,
            "status": task.status,
            "priority": task.priority,
            "department_id": task.department_id,
            "project_id": task.project_id,
            "assignee_id": task.assignee_id,
            "reporter_id": task.reporter_id,
            "estimated_hours": task.estimated_hours,
            "sla_due_date": task.sla_due_date.isoformat() if task.sla_due_date else None,
            "ai_priority_score": task.ai_priority_score,
            "checklist": task.checklist or [],
        }

        event = {
            "type": event_type,
            "project_id": task.project_id,
            "task_id": task.id,
            "department_id": task.department_id,
            "changes": changes or {},
            "task": task_payload,
            "actor": actor_data,
            "timestamp": utc_now_iso()
        }
        if extra_data:
            event.update(extra_data)

        # 1. Broadcast to project room (if task belongs to a project)
        if task.project_id:
            cls._dispatch_async(
                ws_manager.broadcast_to_project(
                    project_id=task.project_id,
                    event=event,
                    department_id=task.department_id
                )
            )

        # 2. Broadcast to assignee's personal stream
        if task.assignee_id:
            cls._dispatch_async(ws_manager.broadcast_to_user(task.assignee_id, event))

        # 3. Broadcast to reporter's personal stream (if different from assignee)
        if task.reporter_id and task.reporter_id != task.assignee_id:
            cls._dispatch_async(ws_manager.broadcast_to_user(task.reporter_id, event))

    @classmethod
    def emit_blocker_event(
        cls,
        event_type: str,
        blocker: Blocker,
        task: Task,
        actor: Optional[User] = None,
        changes: Optional[Dict[str, Any]] = None
    ):
        """
        Emits blocker events (BLOCKER_CREATED, BLOCKER_UPDATED, BLOCKER_RESOLVED)
        to project room, task assignee, blocker owner, and department heads.
        """
        actor_data = {
            "id": actor.id if actor else 0,
            "name": actor.full_name if actor else "Streamage System",
            "role": actor.role if actor else "System"
        }

        blocker_payload = {
            "id": blocker.id,
            "task_id": blocker.task_id,
            "title": blocker.title,
            "severity": blocker.severity,
            "status": blocker.status,
            "owner_id": blocker.owner_id,
            "reporter_id": blocker.reporter_id,
            "created_at": blocker.created_at.isoformat() if blocker.created_at else utc_now_iso(),
            "resolved_at": blocker.resolved_at.isoformat() if blocker.resolved_at else None,
        }

        event = {
            "type": event_type,
            "project_id": task.project_id if task else None,
            "task_id": task.id if task else blocker.task_id,
            "blocker_id": blocker.id,
            "department_id": task.department_id if task else None,
            "changes": changes or {},
            "blocker": blocker_payload,
            "task_status": task.status if task else None,
            "actor": actor_data,
            "timestamp": utc_now_iso()
        }

        if task and task.project_id:
            cls._dispatch_async(
                ws_manager.broadcast_to_project(
                    project_id=task.project_id,
                    event=event,
                    department_id=task.department_id
                )
            )

        # Notify task assignee and blocker owner
        if task and task.assignee_id:
            cls._dispatch_async(ws_manager.broadcast_to_user(task.assignee_id, event))
        if blocker.owner_id and (not task or blocker.owner_id != task.assignee_id):
            cls._dispatch_async(ws_manager.broadcast_to_user(blocker.owner_id, event))

    @classmethod
    def emit_project_event(
        cls,
        event_type: str,
        project: Project,
        actor: Optional[User] = None,
        changes: Optional[Dict[str, Any]] = None
    ):
        """
        Emits project updates and milestone changes (PROJECT_UPDATED, MILESTONE_UPDATED).
        """
        actor_data = {
            "id": actor.id if actor else 0,
            "name": actor.full_name if actor else "Streamage System",
            "role": actor.role if actor else "System"
        }

        event = {
            "type": event_type,
            "project_id": project.id,
            "department_id": project.department_id,
            "changes": changes or {},
            "project": {
                "id": project.id,
                "name": project.name,
                "key": project.key,
                "status": project.status,
                "progress": project.progress,
                "health_score": project.health_score,
                "risk_level": project.risk_level,
                "milestones": project.milestones or []
            },
            "actor": actor_data,
            "timestamp": utc_now_iso()
        }

        cls._dispatch_async(
            ws_manager.broadcast_to_project(
                project_id=project.id,
                event=event,
                department_id=project.department_id
            )
        )

    @classmethod
    def emit_comment_event(
        cls,
        task: Task,
        comment_id: int,
        content: str,
        actor: User
    ):
        """Emits COMMENT_ADDED to project and task participants."""
        actor_data = {
            "id": actor.id,
            "name": actor.full_name,
            "role": actor.role
        }

        event = {
            "type": "COMMENT_ADDED",
            "project_id": task.project_id,
            "task_id": task.id,
            "department_id": task.department_id,
            "comment": {
                "id": comment_id,
                "task_id": task.id,
                "content": content,
                "user_id": actor.id,
                "user_name": actor.full_name,
                "created_at": utc_now_iso()
            },
            "actor": actor_data,
            "timestamp": utc_now_iso()
        }

        if task.project_id:
            cls._dispatch_async(
                ws_manager.broadcast_to_project(
                    project_id=task.project_id,
                    event=event,
                    department_id=task.department_id
                )
            )

        if task.assignee_id and task.assignee_id != actor.id:
            cls._dispatch_async(ws_manager.broadcast_to_user(task.assignee_id, event))

    @classmethod
    def emit_notification_event(cls, user_id: int, notification_data: Dict[str, Any]):
        """Emits NOTIFICATION_CREATED to user's personal channel."""
        event = {
            "type": "NOTIFICATION_CREATED",
            "notification": notification_data,
            "timestamp": utc_now_iso()
        }
        cls._dispatch_async(ws_manager.broadcast_to_user(user_id, event))

    @classmethod
    def emit_presence_event(cls, project_id: int, user: User, is_online: bool, department_id: int):
        """Emits USER_ONLINE / USER_OFFLINE presence update to the project room."""
        event = {
            "type": "USER_ONLINE" if is_online else "USER_OFFLINE",
            "project_id": project_id,
            "user": {
                "id": user.id,
                "name": user.full_name,
                "role": user.role,
                "department_id": user.department_id,
            },
            "active_viewers": ws_manager.get_project_presence(project_id),
            "timestamp": utc_now_iso()
        }
        cls._dispatch_async(
            ws_manager.broadcast_to_project(
                project_id=project_id,
                event=event,
                department_id=department_id
            )
        )
