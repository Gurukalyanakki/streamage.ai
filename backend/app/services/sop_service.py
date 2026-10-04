from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException

from app.models.models import SOP, Department, User, Task, Blocker, SOPOptimizationRecommendation
from app.schemas.schemas import (
    SOPCreate, SOPUpdate, SOPOptimizationAnalysisResult,
    SOPOptimizationRecommendationRead, SOPRecommendationReviewRequest
)
from app.repositories.task_repository import SOPRepository
from app.ai.ai_engine import ai_engine
from app.services.event_service import EventService

def utc_now():
    return datetime.now(timezone.utc)

class SOPService:
    def __init__(self, db: Session):
        self.db = db
        self.sop_repo = SOPRepository(db)

    def create_sop(self, sop_in: SOPCreate) -> SOP:
        sop = SOP(
            title=sop_in.title,
            department_id=sop_in.department_id,
            category=sop_in.category,
            content=sop_in.content,
            version=sop_in.version or "1.0",
            steps=sop_in.steps or [],
            inputs=sop_in.inputs or [],
            outputs=sop_in.outputs or [],
            common_mistakes=sop_in.common_mistakes or [],
            created_at=utc_now(),
            updated_at=utc_now()
        )
        saved = self.sop_repo.create(sop)
        EventService.log_audit(
            db=self.db,
            user_id=None,
            action="SOP_CREATE",
            entity_type="SOP",
            entity_id=saved.id,
            details=f"Created SOP '{saved.title}' (v{saved.version})."
        )
        return saved

    def update_sop(self, sop_id: int, sop_in: SOPUpdate) -> SOP:
        sop = self.sop_repo.get_by_id(sop_id)
        if not sop:
            raise HTTPException(status_code=404, detail="SOP not found")

        update_data = sop_in.model_dump(exclude_unset=True)
        for field, value in update_data.items():
            setattr(sop, field, value)

        sop.updated_at = utc_now()
        updated = self.sop_repo.update(sop)
        EventService.log_audit(
            db=self.db,
            user_id=None,
            action="SOP_UPDATE",
            entity_type="SOP",
            entity_id=updated.id,
            details=f"Updated SOP '{updated.title}' (v{updated.version})."
        )
        return updated

    def optimize_sop_with_ai(self, sop_id: int) -> SOP:
        sop = self.sop_repo.get_by_id(sop_id)
        if not sop:
            raise HTTPException(status_code=404, detail="SOP not found")

        dept_name = sop.department.name if sop.department else "Operations"
        optimizations = ai_engine.optimize_sop(sop.title, sop.content, dept_name)

        sop.ai_optimizations = optimizations
        sop.last_optimized_at = utc_now()
        return self.sop_repo.update(sop)

    def analyze_continuous_optimization(self, department_id: Optional[int] = None) -> SOPOptimizationAnalysisResult:
        task_query = self.db.query(Task).options(joinedload(Task.department), joinedload(Task.blockers))
        blocker_query = self.db.query(Blocker).options(joinedload(Blocker.task))
        dept_query = self.db.query(Department)

        if department_id:
            task_query = task_query.filter(Task.department_id == department_id)
            blocker_query = blocker_query.join(Blocker.task).filter(Task.department_id == department_id)
            dept_query = dept_query.filter(Department.id == department_id)

        tasks = task_query.all()
        blockers = blocker_query.all()
        departments = dept_query.all()

        now = utc_now()
        period_start = now - timedelta(days=30)
        period_str = f"Past 30 Days ({period_start.strftime('%Y-%m-%d')} to {now.strftime('%Y-%m-%d')})"

        overdue_tasks = []
        for t in tasks:
            if (t.status or "").upper() not in ["COMPLETED", "DONE"] and t.sla_due_date:
                sla = t.sla_due_date.replace(tzinfo=timezone.utc) if t.sla_due_date.tzinfo is None else t.sla_due_date
                if now > sla:
                    overdue_tasks.append({
                        "task_code": t.task_code,
                        "title": t.title,
                        "department": t.department.name if t.department else "General",
                        "priority": t.priority,
                        "sla_due_date": str(t.sla_due_date)
                    })

        recurring_blockers = []
        for b in blockers:
            recurring_blockers.append({
                "title": b.title,
                "severity": b.severity,
                "status": b.status,
                "root_cause": b.root_cause,
                "delay_impact_days": b.delay_impact_days or 1,
                "department": b.task.department.name if b.task and b.task.department else "General"
            })

        dept_metrics = []
        for d in departments:
            d_tasks = [t for t in tasks if t.department_id == d.id]
            d_completed = [t for t in d_tasks if (t.status or "").upper() in ["COMPLETED", "DONE"]]
            throughput = len(d_completed)
            dept_metrics.append({
                "department": d.name,
                "total_tasks": len(d_tasks),
                "completed_tasks": throughput,
                "completion_rate": round((throughput / len(d_tasks) * 100), 1) if d_tasks else 0.0
            })

        execution_data = {
            "total_tasks": len(tasks),
            "data_period": period_str,
            "overdue_tasks": overdue_tasks,
            "recurring_blockers": recurring_blockers,
            "department_performance": dept_metrics
        }

        analysis = ai_engine.analyze_sop_continuous_optimization(execution_data)

        # Persist newly generated recommendations in database if not already present
        for rec in analysis.get("recommendations", []):
            existing = self.db.query(SOPOptimizationRecommendation).filter(
                SOPOptimizationRecommendation.title == rec["title"],
                SOPOptimizationRecommendation.status == "PENDING"
            ).first()

            if not existing:
                first_dept = departments[0] if departments else None
                first_sop = self.db.query(SOP).filter(SOP.department_id == first_dept.id).first() if first_dept else None

                db_rec = SOPOptimizationRecommendation(
                    sop_id=first_sop.id if first_sop else None,
                    department_id=first_dept.id if first_dept else None,
                    title=rec["title"],
                    problem_observed=rec["problem_observed"],
                    evidence=rec["evidence"],
                    suggested_improvement=rec["suggested_improvement"],
                    expected_benefit=rec["expected_benefit"],
                    confidence=rec.get("confidence", "HIGH"),
                    source_period=period_str,
                    status="PENDING",
                    created_at=utc_now()
                )
                self.db.add(db_rec)

        self.db.commit()

        # Query all recommendations from database for clean unified response
        all_recs = self.list_recommendations(department_id=department_id)

        return SOPOptimizationAnalysisResult(
            insights=analysis.get("insights", []),
            patterns=analysis.get("patterns", []),
            recurring_issues=analysis.get("recurring_issues", []),
            recommendations=all_recs,
            suggested_sop_changes=analysis.get("suggested_sop_changes", []),
            confidence=analysis.get("confidence", "HIGH"),
            data_period=period_str,
            data_status=analysis.get("data_status", "RELIABLE")
        )

    def list_recommendations(self, department_id: Optional[int] = None, status: Optional[str] = None) -> List[SOPOptimizationRecommendationRead]:
        query = self.db.query(SOPOptimizationRecommendation).options(
            joinedload(SOPOptimizationRecommendation.department),
            joinedload(SOPOptimizationRecommendation.sop)
        )
        if department_id:
            query = query.filter(SOPOptimizationRecommendation.department_id == department_id)
        if status:
            query = query.filter(SOPOptimizationRecommendation.status == status)

        recs = query.order_by(SOPOptimizationRecommendation.created_at.desc()).all()
        result = []
        for r in recs:
            result.append(SOPOptimizationRecommendationRead(
                id=r.id,
                sop_id=r.sop_id,
                department_id=r.department_id,
                title=r.title,
                problem_observed=r.problem_observed,
                evidence=r.evidence,
                suggested_improvement=r.suggested_improvement,
                expected_benefit=r.expected_benefit,
                confidence=r.confidence,
                source_period=r.source_period,
                status=r.status,
                reviewed_by=r.reviewed_by,
                reviewed_at=r.reviewed_at,
                review_notes=r.review_notes,
                created_at=r.created_at,
                department_name=r.department.name if r.department else "All Departments",
                sop_title=r.sop.title if r.sop else "Operational Framework"
            ))
        return result

    def review_recommendation(self, rec_id: int, review_in: SOPRecommendationReviewRequest, reviewer: User) -> SOPOptimizationRecommendationRead:
        rec = self.db.query(SOPOptimizationRecommendation).filter(SOPOptimizationRecommendation.id == rec_id).first()
        if not rec:
            raise HTTPException(status_code=404, detail="Recommendation not found")

        action = review_in.action.lower()
        if action == "approve":
            rec.status = "APPROVED"
        elif action == "reject":
            rec.status = "REJECTED"
        elif action == "implement":
            rec.status = "IMPLEMENTED"
            # If linked to an SOP, update SOP version and optimizations
            if rec.sop_id and rec.sop:
                rec.sop.content = f"{rec.sop.content}\n\n[Optimized v{round(float(rec.sop.version or 1.0) + 0.1, 1)}]: {rec.suggested_improvement}"
                rec.sop.version = f"{round(float(rec.sop.version or 1.0) + 0.1, 1)}"
                rec.sop.last_optimized_at = utc_now()
        else:
            raise HTTPException(status_code=400, detail="Invalid review action. Allowed: 'approve', 'reject', 'implement'")

        rec.reviewed_by = f"{reviewer.full_name} ({reviewer.employee_code})"
        rec.reviewed_at = utc_now()
        rec.review_notes = review_in.review_notes

        EventService.log_audit(
            db=self.db,
            user_id=reviewer.id,
            action="SOP_RECOMMENDATION_REVIEW",
            entity_type="SOPOptimizationRecommendation",
            entity_id=rec.id,
            details=f"{reviewer.full_name} {rec.status.lower()} SOP recommendation '{rec.title}'."
        )

        self.db.commit()
        self.db.refresh(rec)

        return SOPOptimizationRecommendationRead(
            id=rec.id,
            sop_id=rec.sop_id,
            department_id=rec.department_id,
            title=rec.title,
            problem_observed=rec.problem_observed,
            evidence=rec.evidence,
            suggested_improvement=rec.suggested_improvement,
            expected_benefit=rec.expected_benefit,
            confidence=rec.confidence,
            source_period=rec.source_period,
            status=rec.status,
            reviewed_by=rec.reviewed_by,
            reviewed_at=rec.reviewed_at,
            review_notes=rec.review_notes,
            created_at=rec.created_at,
            department_name=rec.department.name if rec.department else "All Departments",
            sop_title=rec.sop.title if rec.sop else "Operational Framework"
        )
