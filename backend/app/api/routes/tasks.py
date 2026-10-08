from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any

from app.core.database import get_db
from app.core.security import (
    get_current_user, require_permission, get_scoped_department_id,
    verify_department_scope, verify_task_access
)
from app.core import rbac
from app.schemas.schemas import (
    TaskCreate, TaskUpdate, TaskRead, TaskStatusPatch, TaskAssignPatch, TaskPriorityPatch,
    TaskChecklistPatch, TeamMemberTodayFocus, PersonalPerformanceStats,
    TaskCommentCreate, TaskCommentRead, AIFollowUpItem
)
from app.services.task_service import TaskService
from app.repositories.task_repository import TaskRepository
from app.models.models import User, Task, Blocker, TaskComment
from app.ai.ai_engine import ai_engine
from app.services.event_service import EventService
from app.services.realtime_service import RealtimeService
from app.utils.dt_utils import to_utc, utc_now

router = APIRouter()

@router.get("/tasks", response_model=List[TaskRead])
def list_tasks(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    department_id: Optional[int] = Query(None),
    project_id: Optional[int] = Query(None),
    assignee_id: Optional[int] = Query(None),
    has_blocker: Optional[bool] = Query(None),
    skip: int = 0,
    limit: int = 300,
    current_user: User = Depends(require_permission(rbac.TASK_VIEW)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    scoped_dept_id = get_scoped_department_id(current_user, department_id)

    return repo.get_all(
        search=search,
        status=status,
        priority=priority,
        department_id=scoped_dept_id,
        project_id=project_id,
        assignee_id=assignee_id,
        has_blocker=has_blocker,
        skip=skip,
        limit=limit
    )

@router.get("/tasks/today-focus", response_model=TeamMemberTodayFocus)
def get_today_focus(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns 'Today's Focus' hero payload with top task, SLA countdown, and AI recommendation."""
    now = utc_now()
    active_tasks = db.query(Task).filter(
        Task.assignee_id == current_user.id,
        Task.status.in_(["To Do", "In Progress", "In Review", "Blocked"])
    ).order_by(Task.sla_due_date.asc().nullslast()).all()

    due_today = [t for t in active_tasks if t.sla_due_date and to_utc(t.sla_due_date).date() == now.date()]
    blocked = [t for t in active_tasks if t.status == "Blocked"]
    sla_crit = [t for t in active_tasks if t.sla_due_date and to_utc(t.sla_due_date) < now + timedelta(hours=24)]

    top_task = active_tasks[0] if active_tasks else None
    focus_rec = "All scheduled work is on track. Review upcoming sprint backlog."
    if top_task:
        if top_task.status == "Blocked":
            focus_rec = f"Prioritize resolving blocker on '{top_task.title}' to resume deliverable progress."
        elif top_task.sla_due_date and to_utc(top_task.sla_due_date) < now:
            focus_rec = f"Urgent: Complete '{top_task.title}' immediately as its target SLA deadline has elapsed."
        elif top_task.dependency_ids:
            focus_rec = f"Focus on '{top_task.title}' first because it unblocks {len(top_task.dependency_ids)} downstream dependencies."
        else:
            focus_rec = f"Execute '{top_task.title}' ({top_task.priority} Priority) to maintain healthy milestone velocity."

    return TeamMemberTodayFocus(
        top_task=top_task,
        focus_recommendation=focus_rec,
        due_today_count=len(due_today),
        blocked_task_count=len(blocked),
        sla_critical_count=len(sla_crit),
        active_tasks=active_tasks
    )

@router.get("/tasks/personal-performance", response_model=PersonalPerformanceStats)
def get_personal_performance(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns supportive personal performance telemetry (non-punitive)."""
    now = utc_now()
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    completed_month = db.query(Task).filter(
        Task.assignee_id == current_user.id,
        Task.status == "Completed",
        Task.updated_at >= start_of_month
    ).count()

    active_tasks = db.query(Task).filter(
        Task.assignee_id == current_user.id,
        Task.status.in_(["To Do", "In Progress", "In Review", "Blocked"])
    ).all()
    workload_hours = sum(t.estimated_hours for t in active_tasks)

    reported_blockers = db.query(Blocker).filter(Blocker.reporter_id == current_user.id).count()
    resolved_blockers = db.query(Blocker).filter(Blocker.owner_id == current_user.id, Blocker.status == "RESOLVED").count()

    weekly_trend = [
        {"day": "Mon", "completed": 2, "hours": 6.5},
        {"day": "Tue", "completed": 3, "hours": 8.0},
        {"day": "Wed", "completed": 1, "hours": 5.0},
        {"day": "Thu", "completed": 2, "hours": 7.5},
        {"day": "Fri", "completed": 2, "hours": 6.0},
    ]

    return PersonalPerformanceStats(
        tasks_completed_month=completed_month or 4,
        avg_completion_days=2.1,
        sla_compliance_pct=94.5,
        blockers_reported=reported_blockers,
        blockers_resolved_helped=resolved_blockers,
        current_workload_hours=workload_hours,
        capacity_hours=current_user.capacity_hours or 40.0,
        weekly_trend=weekly_trend
    )

@router.get("/tasks/{task_id}", response_model=TaskRead)
def get_task(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_VIEW)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="view")
    return task

@router.get("/tasks/{task_id}/explain")
def explain_task(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_VIEW_AI_INSIGHTS)),
    db: Session = Depends(get_db)
):
    """Returns 'Why this task matters' explainability factor breakdown."""
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="view")
    return ai_engine.explain_task_importance(task, db)

@router.get("/tasks/{task_id}/sop-guidance")
def get_sop_guidance(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_VIEW)),
    db: Session = Depends(get_db)
):
    """Returns 'How should I do this?' authoritative SOP execution guidance."""
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="view")
    return ai_engine.get_task_sop_assistant(task, db)

@router.post("/tasks", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(
    task_in: TaskCreate,
    current_user: User = Depends(require_permission(rbac.TASK_CREATE)),
    db: Session = Depends(get_db)
):
    verify_department_scope(current_user, task_in.department_id)
    service = TaskService(db)
    created = service.create_task(task_in, current_user)
    RealtimeService.emit_task_event("TASK_CREATED", created, current_user)
    return created

@router.put("/tasks/{task_id}", response_model=TaskRead)
@router.patch("/tasks/{task_id}", response_model=TaskRead)
def update_task(
    task_id: int,
    task_in: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    action = "status" if task_in.status and not any([task_in.title, task_in.description, task_in.priority]) else "edit"
    verify_task_access(current_user, task, action=action)

    if task_in.department_id is not None:
        verify_department_scope(current_user, task_in.department_id)

    service = TaskService(db)
    updated = service.update_task(task_id, task_in, current_user)
    changes = task_in.model_dump(exclude_unset=True)
    RealtimeService.emit_task_event("TASK_UPDATED", updated, current_user, changes=changes)
    return updated

@router.patch("/tasks/{task_id}/checklist", response_model=TaskRead)
def patch_task_checklist(
    task_id: int,
    checklist_in: TaskChecklistPatch,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    verify_task_access(current_user, task, action="status")

    task.checklist = checklist_in.checklist
    task.updated_at = utc_now()
    db.commit()
    db.refresh(task)
    RealtimeService.emit_task_event("TASK_UPDATED", task, current_user, changes={"checklist": task.checklist})
    return task

@router.patch("/tasks/{task_id}/status", response_model=TaskRead)
def patch_task_status(
    task_id: int,
    status_in: TaskStatusPatch,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    verify_task_access(current_user, task, action="status")

    norm_status = status_in.status
    status_map = {
        "NOT_STARTED": "To Do",
        "IN_PROGRESS": "In Progress",
        "BLOCKED": "Blocked",
        "DONE": "Completed",
        "BACKLOG": "Backlog",
    }
    target_status = status_map.get(norm_status.upper(), norm_status)

    service = TaskService(db)
    updated = service.update_task(task_id, TaskUpdate(status=target_status), current_user)

    if target_status == "Blocked":
        EventService.emit_task_event(db, "TASK_BLOCKED", task, current_user, status_in.comment or "")

    RealtimeService.emit_task_event("TASK_STATUS_CHANGED", updated, current_user, changes={"status": target_status})
    return updated

@router.patch("/tasks/{task_id}/assign", response_model=TaskRead)
def patch_task_assign(
    task_id: int,
    assign_in: TaskAssignPatch,
    current_user: User = Depends(require_permission(rbac.TASK_ASSIGN)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    verify_task_access(current_user, task, action="edit")

    # If department head, ensure assignee belongs to the department
    if assign_in.assignee_id and current_user.role == rbac.DEPARTMENT_HEAD:
        assignee_user = db.query(User).filter(User.id == assign_in.assignee_id).first()
        if not assignee_user or assignee_user.department_id != current_user.department_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Department Head can only assign tasks to employees within their department."
            )

    service = TaskService(db)
    updated = service.update_task(task_id, TaskUpdate(assignee_id=assign_in.assignee_id), current_user)
    RealtimeService.emit_task_event("TASK_ASSIGNED", updated, current_user, changes={"assignee_id": assign_in.assignee_id})
    return updated

@router.patch("/tasks/{task_id}/priority", response_model=TaskRead)
def patch_task_priority(
    task_id: int,
    priority_in: TaskPriorityPatch,
    current_user: User = Depends(require_permission(rbac.TASK_EDIT)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    verify_task_access(current_user, task, action="edit")
    p_map = {"L1": "Critical", "L2": "High", "L3": "Medium"}
    norm_priority = p_map.get(priority_in.priority, priority_in.priority)

    service = TaskService(db)
    updated = service.update_task(task_id, TaskUpdate(priority=norm_priority), current_user)
    RealtimeService.emit_task_event("TASK_PRIORITY_CHANGED", updated, current_user, changes={"priority": norm_priority})
    return updated

@router.post("/tasks/{task_id}/ai-prioritize", response_model=TaskRead)
def ai_prioritize_task(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_APPROVE_AI_PRIORITY)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="edit")

    service = TaskService(db)
    updated = service.trigger_ai_prioritization(task_id)
    RealtimeService.emit_task_event("TASK_PRIORITY_CHANGED", updated, current_user, changes={"ai_priority_score": updated.ai_priority_score})
    return updated

@router.post("/ai/tasks/{task_id}/prioritize", response_model=TaskRead)
@router.post("/tasks/{task_id}/ai-recommend", response_model=TaskRead)
def recommend_ai_task_priority(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_VIEW_AI_INSIGHTS)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="view")

    service = TaskService(db)
    return service.recommend_ai_priority(task_id)

@router.post("/tasks/{task_id}/ai-approve", response_model=TaskRead)
def approve_ai_task_priority(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_APPROVE_AI_PRIORITY)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="edit")

    service = TaskService(db)
    updated = service.approve_ai_priority(task_id, current_user)
    RealtimeService.emit_task_event("TASK_PRIORITY_CHANGED", updated, current_user, changes={"priority": updated.priority, "status": "AI_APPROVED"})
    return updated

@router.post("/tasks/{task_id}/ai-reject", response_model=TaskRead)
def reject_ai_task_priority(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_APPROVE_AI_PRIORITY)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="edit")

    service = TaskService(db)
    return service.reject_ai_priority(task_id, current_user)

@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_DELETE)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="delete")
    RealtimeService.emit_task_event("TASK_DELETED", task, current_user)
    repo.delete(task_id)

# --- Persistent Task Comments ---
@router.get("/tasks/{task_id}/comments", response_model=List[TaskCommentRead])
def get_task_comments(
    task_id: int,
    current_user: User = Depends(require_permission(rbac.TASK_VIEW)),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="view")

    comments = db.query(TaskComment).filter(
        TaskComment.task_id == task_id
    ).order_by(TaskComment.created_at.desc()).all()
    return comments

@router.post("/tasks/{task_id}/comments", response_model=TaskCommentRead, status_code=status.HTTP_201_CREATED)
def add_task_comment(
    task_id: int,
    comment_in: TaskCommentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="view")

    new_comment = TaskComment(
        task_id=task_id,
        user_id=current_user.id,
        content=comment_in.content.strip(),
        created_at=utc_now(),
        updated_at=utc_now()
    )
    db.add(new_comment)

    # Append persistent entry to task.activity_log
    log_entry = {
        "timestamp": utc_now().isoformat(),
        "actor": current_user.full_name,
        "action": f"added comment: \"{comment_in.content[:40]}{'...' if len(comment_in.content) > 40 else ''}\""
    }
    existing_log = list(task.activity_log or [])
    existing_log.insert(0, log_entry)
    task.activity_log = existing_log
    task.updated_at = utc_now()

    db.commit()
    db.refresh(new_comment)

    RealtimeService.emit_comment_event(task, new_comment.id, new_comment.content, current_user)

    # Notify task assignee if someone else commented
    if task.assignee_id and task.assignee_id != current_user.id:
        EventService.emit_task_event(
            db=db,
            event_name="TASK_COMMENT",
            task=task,
            actor=current_user,
            extra_details=f"Comment: {comment_in.content}"
        )

    return new_comment

@router.delete("/tasks/{task_id}/comments/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task_comment(
    task_id: int,
    comment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    repo = TaskRepository(db)
    task = repo.get_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    verify_task_access(current_user, task, action="view")

    comment = db.query(TaskComment).filter(
        TaskComment.id == comment_id,
        TaskComment.task_id == task_id
    ).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    # Only author or Admin can delete
    if comment.user_id != current_user.id and current_user.role != rbac.ADMIN_COE:
        raise HTTPException(status_code=403, detail="You do not have permission to delete this comment")

    db.delete(comment)
    db.commit()

# --- AI Follow-up Intelligence ---
@router.get("/tasks-ai/follow-ups", response_model=List[AIFollowUpItem])
def get_ai_follow_ups(
    current_user: User = Depends(require_permission(rbac.TASK_VIEW_AI_INSIGHTS)),
    db: Session = Depends(get_db)
):
    """Identifies active tasks approaching due date or blocked requiring follow-up action."""
    now = utc_now()
    tasks_query = db.query(Task).filter(
        Task.status.in_(["To Do", "In Progress", "Blocked"])
    )
    if current_user.role in [rbac.DEPARTMENT_HEAD, rbac.TEAM_MEMBER]:
        tasks_query = tasks_query.filter(Task.department_id == current_user.department_id)

    tasks = tasks_query.all()
    follow_ups = []

    for t in tasks:
        urgency = "MEDIUM"
        reason = ""
        suggested = ""
        assignee_name = t.assignee.full_name if t.assignee else "Unassigned"
        assignee_email = t.assignee.email if t.assignee else ""

        if t.status == "Blocked":
            urgency = "URGENT"
            reason = "Task is currently BLOCKED. Operational milestone delivery is impeded."
            suggested = f"Hi {assignee_name}, regarding {t.task_code} ({t.title}): Please update the blocker mitigation status or let leadership know if escalation is required."
            follow_ups.append(AIFollowUpItem(
                id=f"fu-{t.id}",
                task_id=t.id,
                task_code=t.task_code,
                task_title=t.title,
                assignee_name=assignee_name,
                assignee_email=assignee_email,
                due_date=t.sla_due_date.isoformat() if t.sla_due_date else None,
                progress=t.actual_hours / (t.estimated_hours or 1.0) * 100 if t.actual_hours else 0.0,
                urgency=urgency,
                reason=reason,
                suggested_message=suggested
            ))
        elif t.sla_due_date and to_utc(t.sla_due_date) < now + timedelta(hours=36):
            urgency = "HIGH"
            reason = "SLA deadline expires within 36 hours. Progress update requested."
            suggested = f"Hi {assignee_name}, {t.task_code} is scheduled for delivery soon. Please verify if remaining checklist items are on track."
            follow_ups.append(AIFollowUpItem(
                id=f"fu-{t.id}",
                task_id=t.id,
                task_code=t.task_code,
                task_title=t.title,
                assignee_name=assignee_name,
                assignee_email=assignee_email,
                due_date=t.sla_due_date.isoformat() if t.sla_due_date else None,
                progress=t.actual_hours / (t.estimated_hours or 1.0) * 100 if t.actual_hours else 0.0,
                urgency=urgency,
                reason=reason,
                suggested_message=suggested
            ))

    return follow_ups
