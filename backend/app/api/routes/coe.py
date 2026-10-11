from datetime import datetime, timezone
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    get_current_user, require_permission, RoleChecker,
    get_scoped_department_id, verify_department_scope
)
from app.core.rbac import (
    ADMIN_COE, VIEWER, DEPARTMENT_HEAD, ORGANIZATION_MANAGE,
    SLA_MANAGE, AI_CONFIGURE, AUDIT_VIEW, DASHBOARD_VIEW
)
from app.models.models import (
    Organization, User, Department, Task, Blocker,
    SLAPolicy, AIRecommendationRecord, AIConfiguration, AuditLog
)
from app.schemas.schemas import (
    COEExecutiveOverviewResponse, OperationalHealthResponse,
    OrganizationRead, OrganizationUpdate,
    SLAPolicyCreate, SLAPolicyUpdate, SLAPolicyRead,
    AIRecommendationRecordRead, AIRecommendationActionRequest,
    AIConfigurationRead, AIConfigurationUpdate,
    AuditLogRead
)
from app.services.operational_health_service import OperationalHealthService
from app.services.event_service import EventService

router = APIRouter(prefix="/coe", tags=["COE Command Center & Governance"])

def utc_now():
    return datetime.now(timezone.utc)

@router.get("/overview", response_model=COEExecutiveOverviewResponse)
def get_coe_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([ADMIN_COE, VIEWER]))
):
    """Returns the executive operational cockpit metrics for COE Command Center."""
    return OperationalHealthService.get_coe_executive_overview(db)

@router.get("/health", response_model=OperationalHealthResponse)
def get_operational_health(
    department_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Returns the calculated operational health score with positive/negative contributors."""
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    return OperationalHealthService.calculate_operational_health(db, scoped_dept_id)

# --- Organization Settings ---
@router.get("/organization", response_model=OrganizationRead)
def get_organization_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    org = db.query(Organization).first()
    if not org:
        org = Organization()
        db.add(org)
        db.commit()
        db.refresh(org)
    return org

@router.patch("/organization", response_model=OrganizationRead)
def update_organization_profile(
    update_data: OrganizationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(ORGANIZATION_MANAGE))
):
    org = db.query(Organization).first()
    if not org:
        org = Organization()
        db.add(org)

    for field, val in update_data.model_dump(exclude_unset=True).items():
        setattr(org, field, val)

    org.updated_at = utc_now()
    EventService.log_audit(
        db=db,
        user_id=current_user.id,
        action="ORGANIZATION_CONFIG_UPDATE",
        entity_type="Organization",
        entity_id=org.id,
        details=f"{current_user.full_name} updated organization governance settings."
    )
    db.commit()
    db.refresh(org)
    return org

# --- SLA Policies ---
@router.get("/sla-policies", response_model=List[SLAPolicyRead])
def list_sla_policies(
    department_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    query = db.query(SLAPolicy)
    if scoped_dept_id:
        query = query.filter((SLAPolicy.department_id == scoped_dept_id) | (SLAPolicy.department_id == None))
    return query.all()

@router.post("/sla-policies", response_model=SLAPolicyRead, status_code=status.HTTP_201_CREATED)
def create_sla_policy(
    policy_in: SLAPolicyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(SLA_MANAGE))
):
    if policy_in.department_id is not None:
        verify_department_scope(current_user, policy_in.department_id)

    policy = SLAPolicy(**policy_in.model_dump())
    db.add(policy)
    db.commit()
    db.refresh(policy)
    EventService.log_audit(
        db=db,
        user_id=current_user.id,
        action="SLA_POLICY_CREATE",
        entity_type="SLAPolicy",
        entity_id=policy.id,
        details=f"{current_user.full_name} created SLA Policy '{policy.name}' ({policy.target_hours}h target)."
    )
    return policy

@router.patch("/sla-policies/{policy_id}", response_model=SLAPolicyRead)
def update_sla_policy(
    policy_id: int,
    update_in: SLAPolicyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(SLA_MANAGE))
):
    policy = db.query(SLAPolicy).filter(SLAPolicy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="SLA Policy not found")

    if policy.department_id is not None:
        verify_department_scope(current_user, policy.department_id)

    for field, val in update_in.model_dump(exclude_unset=True).items():
        setattr(policy, field, val)

    db.commit()
    db.refresh(policy)
    return policy

# --- AI Operations Center & Explainability ---
@router.get("/ai-config", response_model=AIConfigurationRead)
def get_ai_configuration(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    config = db.query(AIConfiguration).first()
    if not config:
        config = AIConfiguration()
        db.add(config)
        db.commit()
        db.refresh(config)
    return config

@router.patch("/ai-config", response_model=AIConfigurationRead)
def update_ai_configuration(
    update_in: AIConfigurationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(AI_CONFIGURE))
):
    config = db.query(AIConfiguration).first()
    if not config:
        config = AIConfiguration()
        db.add(config)

    for field, val in update_in.model_dump(exclude_unset=True).items():
        setattr(config, field, val)

    config.updated_at = utc_now()
    EventService.log_audit(
        db=db,
        user_id=current_user.id,
        action="AI_CONFIG_UPDATE",
        entity_type="AIConfiguration",
        entity_id=config.id,
        details=f"{current_user.full_name} modified AI Engine governance settings (Model: {config.model_name}, Threshold: {config.confidence_threshold}%)."
    )
    db.commit()
    db.refresh(config)
    return config

@router.get("/ai-recommendations", response_model=List[AIRecommendationRecordRead])
def list_ai_recommendations(
    status_filter: Optional[str] = None,
    rec_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(AIRecommendationRecord)
    if status_filter:
        query = query.filter(AIRecommendationRecord.status == status_filter)
    if rec_type:
        query = query.filter(AIRecommendationRecord.type == rec_type)
    return query.order_by(AIRecommendationRecord.created_at.desc()).all()

@router.post("/ai-recommendations/{rec_id}/action", response_model=AIRecommendationRecordRead)
def review_ai_recommendation(
    rec_id: str,
    action_in: AIRecommendationActionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rec = db.query(AIRecommendationRecord).filter(AIRecommendationRecord.recommendation_id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="AI Recommendation record not found")

    rec.status = "ACCEPTED" if action_in.action == "accept" else "REJECTED" if action_in.action == "reject" else "APPLIED"
    rec.reviewed_by = f"{current_user.full_name} ({current_user.employee_code})"
    rec.reviewed_at = utc_now()
    rec.review_notes = action_in.review_notes

    EventService.log_audit(
        db=db,
        user_id=current_user.id,
        action="AI_RECOMMENDATION_REVIEW",
        entity_type="AIRecommendationRecord",
        entity_id=rec.id,
        details=f"{current_user.full_name} {rec.status.lower()} AI recommendation '{rec.title}'."
    )
    db.commit()
    db.refresh(rec)
    return rec

# --- Immutable Audit Center ---
@router.get("/audit-logs", response_model=List[AuditLogRead])
def list_audit_logs(
    user_id: Optional[int] = None,
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    severity: Optional[str] = None,
    limit: int = Query(100, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permission(AUDIT_VIEW))
):
    query = db.query(AuditLog)
    if user_id:
        query = query.filter(AuditLog.user_id == user_id)
    if action:
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type)
    if severity:
        query = query.filter(AuditLog.severity == severity)

    return query.order_by(AuditLog.created_at.desc()).limit(limit).all()
