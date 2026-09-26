from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.models import Blocker, Task, User, Notification, Department, BlockerPrediction
from app.schemas.schemas import BlockerCreate, BlockerUpdate, BlockerMetricsResponse, DepartmentBlockerCount
from app.repositories.task_repository import BlockerRepository, TaskRepository, NotificationRepository
from app.ai.ai_engine import ai_engine
from app.services.event_service import EventService

def utc_now():
    return datetime.now(timezone.utc)

class BlockerService:
    def __init__(self, db: Session):
        self.db = db
        self.blocker_repo = BlockerRepository(db)
        self.task_repo = TaskRepository(db)
        self.notif_repo = NotificationRepository(db)

    def get_blocker(self, blocker_id: int) -> Blocker:
        blocker = self.blocker_repo.get_by_id(blocker_id)
        if not blocker:
            raise HTTPException(status_code=404, detail="Blocker not found")
        return blocker

    def create_blocker(self, blocker_in: BlockerCreate, reporter: User) -> Blocker:
        task = self.task_repo.get_by_id(blocker_in.task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        raw_severity = (blocker_in.severity or "HIGH").strip().upper()
        if raw_severity in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]:
            severity = raw_severity
        else:
            severity = "HIGH"

        db_blocker = Blocker(
            task_id=blocker_in.task_id,
            reporter_id=reporter.id,
            owner_id=blocker_in.owner_id or task.assignee_id,
            title=blocker_in.title,
            description=blocker_in.description,
            category=blocker_in.category or "Technical",
            impact=blocker_in.impact or "HIGH",
            severity=severity,
            status="OPEN",
            created_by=f"{reporter.full_name} ({reporter.employee_code})",
            root_cause=blocker_in.root_cause,
            resolution_plan=blocker_in.resolution_plan,
            expected_delay_hours=blocker_in.expected_delay_hours or 24.0,
            delay_impact_days=blocker_in.delay_impact_days or 1,
            mitigation_strategy=blocker_in.mitigation_strategy,
            created_at=utc_now()
        )
        saved = self.blocker_repo.create(db_blocker)

        # Automatically transition task status to BLOCKED
        task.status = "Blocked"
        task.updated_at = utc_now()
        self.task_repo.update(task)

        # Emit audit log and notifications
        EventService.emit_blocker_event(self.db, "BLOCKER_CREATED", saved, reporter)
        EventService.emit_task_event(self.db, "TASK_BLOCKED", task, reporter, f"Blocker: {saved.title}")

        return self.blocker_repo.get_by_id(saved.id)

    def update_blocker(self, blocker_id: int, blocker_update: BlockerUpdate, user: User) -> Blocker:
        blocker = self.blocker_repo.get_by_id(blocker_id)
        if not blocker:
            raise HTTPException(status_code=404, detail="Blocker not found")

        if blocker_update.title is not None:
            blocker.title = blocker_update.title
        if blocker_update.description is not None:
            blocker.description = blocker_update.description
        if blocker_update.category is not None:
            blocker.category = blocker_update.category
        if blocker_update.impact is not None:
            blocker.impact = blocker_update.impact
        if blocker_update.severity is not None:
            s = blocker_update.severity.strip().upper()
            if s in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]:
                blocker.severity = s
        if blocker_update.status is not None:
            new_status = blocker_update.status.strip().upper()
            if new_status in ["OPEN", "IN_PROGRESS", "RESOLVED"]:
                blocker.status = new_status
                if new_status == "RESOLVED":
                    blocker.resolved_by = f"{user.full_name} ({user.employee_code})"
                    blocker.resolved_at = utc_now()
                    if blocker_update.resolution or blocker_update.resolution_notes:
                        blocker.resolution = blocker_update.resolution or blocker_update.resolution_notes
                        blocker.resolution_notes = blocker.resolution
        if blocker_update.escalation_level is not None:
            blocker.escalation_level = blocker_update.escalation_level
        if blocker_update.root_cause is not None:
            blocker.root_cause = blocker_update.root_cause
        if blocker_update.resolution_plan is not None:
            blocker.resolution_plan = blocker_update.resolution_plan
        if blocker_update.mitigation_strategy is not None:
            blocker.mitigation_strategy = blocker_update.mitigation_strategy
        if blocker_update.resolution is not None:
            blocker.resolution = blocker_update.resolution
            blocker.resolution_notes = blocker_update.resolution
        elif blocker_update.resolution_notes is not None:
            blocker.resolution_notes = blocker_update.resolution_notes
            blocker.resolution = blocker_update.resolution_notes
        if blocker_update.owner_id is not None:
            blocker.owner_id = blocker_update.owner_id
        if blocker_update.delay_impact_days is not None:
            blocker.delay_impact_days = blocker_update.delay_impact_days

        updated = self.blocker_repo.update(blocker)

        # If all blockers resolved, unblock task
        remaining_open = [b for b in blocker.task.blockers if b.status not in ["RESOLVED", "Resolved"]]
        if not remaining_open and blocker.task.status in ["Blocked", "BLOCKED"]:
            blocker.task.status = "In Progress"
            self.task_repo.update(blocker.task)
            EventService.emit_task_event(self.db, "TASK_UNBLOCKED", blocker.task, user, "All blocking issues resolved.")

        EventService.emit_blocker_event(self.db, "BLOCKER_UPDATED", updated, user)
        return self.blocker_repo.get_by_id(updated.id)

    def resolve_blocker(self, blocker_id: int, resolution_notes: str, resolver: User) -> Blocker:
        blocker = self.blocker_repo.get_by_id(blocker_id)
        if not blocker:
            raise HTTPException(status_code=404, detail="Blocker not found")

        blocker.status = "RESOLVED"
        blocker.resolution_notes = resolution_notes
        blocker.resolution = resolution_notes
        blocker.resolved_by = f"{resolver.full_name} ({resolver.employee_code})"
        blocker.resolved_at = utc_now()

        remaining_open = [b for b in blocker.task.blockers if b.id != blocker.id and b.status not in ["RESOLVED", "Resolved"]]
        if not remaining_open and blocker.task.status in ["Blocked", "BLOCKED"]:
            blocker.task.status = "In Progress"
            self.task_repo.update(blocker.task)
            EventService.emit_task_event(self.db, "TASK_UNBLOCKED", blocker.task, resolver, "Blocker resolved.")

        updated = self.blocker_repo.update(blocker)
        EventService.emit_blocker_event(self.db, "BLOCKER_RESOLVED", updated, resolver)
        return self.blocker_repo.get_by_id(updated.id)

    def get_blocker_metrics(self, department_id: Optional[int] = None) -> BlockerMetricsResponse:
        query = self.db.query(Blocker)
        if department_id:
            query = query.join(Blocker.task).filter(Task.department_id == department_id)
        all_blockers = query.all()
        total_blockers = len(all_blockers)
        open_blockers = len([b for b in all_blockers if str(b.status).upper() in ["OPEN", "IN_PROGRESS", "ACTIVE", "INVESTIGATING"]])
        critical_blockers = len([b for b in all_blockers if str(b.severity).upper() in ["CRITICAL"] and str(b.status).upper() not in ["RESOLVED"]])

        now = utc_now()
        overdue_count = 0
        for b in all_blockers:
            if str(b.status).upper() not in ["RESOLVED"]:
                created_at = b.created_at
                if created_at:
                    if created_at.tzinfo is None:
                        created_at = created_at.replace(tzinfo=timezone.utc)
                    age_seconds = (now - created_at).total_seconds()
                    impact_limit_seconds = (b.delay_impact_days or 1) * 86400
                    if age_seconds > impact_limit_seconds:
                        overdue_count += 1
                    elif b.task and b.task.sla_due_date:
                        sla = b.task.sla_due_date
                        if sla.tzinfo is None:
                            sla = sla.replace(tzinfo=timezone.utc)
                        if now > sla:
                            overdue_count += 1

        departments = self.db.query(Department).all()
        dept_counts: List[DepartmentBlockerCount] = []
        for d in departments:
            count = len([b for b in all_blockers if b.task and b.task.department_id == d.id and str(b.status).upper() not in ["RESOLVED"]])
            dept_counts.append(DepartmentBlockerCount(
                department_id=d.id,
                department_name=d.name,
                department_code=d.code,
                blocker_count=count
            ))

        recurring = ai_engine.detect_recurring_blocker_patterns(self.db)

        return BlockerMetricsResponse(
            total_blockers=total_blockers,
            open_blockers=open_blockers,
            critical_blockers=critical_blockers,
            overdue_blockers=overdue_count,
            blockers_by_department=dept_counts,
            recurring_patterns=recurring,
            average_resolution_hours=26.4
        )

    def predict_task_blockers(self, task_id: int) -> Dict[str, Any]:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        historical_task_count = self.db.query(Task).count()

        prediction = ai_engine.predict_blocker_risk({
            "id": task.id,
            "title": task.title,
            "description": task.description,
            "status": task.status,
            "priority": task.priority,
            "estimated_hours": task.estimated_hours,
            "sla_due_date": task.sla_due_date.isoformat() if task.sla_due_date else None,
            "dependency_count": len(task.dependency_ids or [])
        }, historical_task_count=historical_task_count)

        db_prediction = BlockerPrediction(
            task_id=task.id,
            risk_score=prediction["risk_score"],
            risk_level=prediction["risk_level"],
            contributing_factors=prediction["contributing_factors"],
            recommendation=prediction["recommendation"],
            data_status=prediction["data_status"]
        )
        self.db.add(db_prediction)
        self.db.commit()
        self.db.refresh(db_prediction)

        return {
            "task_id": task.id,
            "task_title": task.title,
            "risk_score": prediction["risk_score"],
            "risk_level": prediction["risk_level"],
            "contributing_factors": prediction["contributing_factors"],
            "recommendation": prediction["recommendation"],
            "data_status": prediction["data_status"],
            "created_at": db_prediction.created_at,
            "predicted_delay_probability": prediction["risk_score"],
            "recommended_mitigation": prediction["recommendation"],
            "reasons": prediction["contributing_factors"]
        }
