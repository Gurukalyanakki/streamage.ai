from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import (
    get_current_user, require_permission, RoleChecker,
    get_scoped_department_id, verify_department_scope, verify_sop_access
)
from app.schemas.schemas import (
    SOPCreate, SOPUpdate, SOPRead,
    SOPOptimizationAnalysisResult, SOPOptimizationRecommendationRead,
    SOPRecommendationReviewRequest
)
from app.services.sop_service import SOPService
from app.repositories.task_repository import SOPRepository
from app.models.models import User, SOP, SOPOptimizationRecommendation
from app.core import rbac

sop_router = APIRouter()

@sop_router.get("/sops", response_model=List[SOPRead])
def list_sops(
    department_id: Optional[int] = None,
    current_user: User = Depends(require_permission(rbac.SOP_VIEW)),
    db: Session = Depends(get_db)
):
    repo = SOPRepository(db)
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    return repo.get_all(department_id=scoped_dept_id)

@sop_router.get("/sops/{sop_id}", response_model=SOPRead)
def get_sop(
    sop_id: int,
    current_user: User = Depends(require_permission(rbac.SOP_VIEW)),
    db: Session = Depends(get_db)
):
    repo = SOPRepository(db)
    sop = repo.get_by_id(sop_id)
    if not sop:
        raise HTTPException(status_code=404, detail="SOP not found")
    verify_sop_access(current_user, sop, action="view")
    return sop

@sop_router.post("/sops", response_model=SOPRead, status_code=status.HTTP_201_CREATED)
def create_sop(
    sop_in: SOPCreate,
    current_user: User = Depends(RoleChecker(["Admin / COE", "Department Head"])),
    db: Session = Depends(get_db)
):
    verify_department_scope(current_user, sop_in.department_id)
    service = SOPService(db)
    return service.create_sop(sop_in)

@sop_router.put("/sops/{sop_id}", response_model=SOPRead)
def update_sop(
    sop_id: int,
    sop_in: SOPUpdate,
    current_user: User = Depends(RoleChecker(["Admin / COE", "Department Head"])),
    db: Session = Depends(get_db)
):
    repo = SOPRepository(db)
    sop = repo.get_by_id(sop_id)
    if not sop:
        raise HTTPException(status_code=404, detail="SOP not found")
    verify_sop_access(current_user, sop, action="edit")

    if sop_in.department_id is not None:
        verify_department_scope(current_user, sop_in.department_id)

    service = SOPService(db)
    return service.update_sop(sop_id, sop_in)

@sop_router.post("/sops/{sop_id}/optimize", response_model=SOPRead)
def optimize_sop(
    sop_id: int,
    current_user: User = Depends(require_permission(rbac.SOP_OPTIMIZATION_VIEW)),
    db: Session = Depends(get_db)
):
    repo = SOPRepository(db)
    sop = repo.get_by_id(sop_id)
    if not sop:
        raise HTTPException(status_code=404, detail="SOP not found")
    verify_sop_access(current_user, sop, action="view")

    service = SOPService(db)
    return service.optimize_sop_with_ai(sop_id)

# --- Continuous SOP Optimization Routes ---
@sop_router.post("/sops/optimization/analyze", response_model=SOPOptimizationAnalysisResult)
def run_continuous_sop_optimization(
    department_id: Optional[int] = None,
    current_user: User = Depends(require_permission(rbac.SOP_OPTIMIZATION_VIEW)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    service = SOPService(db)
    return service.analyze_continuous_optimization(department_id=scoped_dept_id)

@sop_router.get("/sops/optimization/recommendations", response_model=List[SOPOptimizationRecommendationRead])
def list_sop_recommendations(
    department_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    current_user: User = Depends(require_permission(rbac.SOP_OPTIMIZATION_VIEW)),
    db: Session = Depends(get_db)
):
    scoped_dept_id = get_scoped_department_id(current_user, department_id)
    service = SOPService(db)
    return service.list_recommendations(department_id=scoped_dept_id, status=status_filter)

@sop_router.post("/sops/optimization/recommendations/{rec_id}/review", response_model=SOPOptimizationRecommendationRead)
def review_sop_recommendation(
    rec_id: int,
    review_in: SOPRecommendationReviewRequest,
    current_user: User = Depends(RoleChecker(["Admin / COE", "Department Head"])),
    db: Session = Depends(get_db)
):
    rec = db.query(SOPOptimizationRecommendation).filter(SOPOptimizationRecommendation.id == rec_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found")

    if current_user.role == rbac.DEPARTMENT_HEAD:
        sop = db.query(SOP).filter(SOP.id == rec.sop_id).first()
        if sop and sop.department_id != current_user.department_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Department Head cannot review SOP recommendations from another department."
            )

    service = SOPService(db)
    return service.review_recommendation(rec_id, review_in, current_user)
