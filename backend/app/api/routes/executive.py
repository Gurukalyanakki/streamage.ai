from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, RoleChecker
from app.core.rbac import ADMIN_COE, VIEWER
from app.models.models import User
from app.schemas.schemas import AIExecutiveBriefResponse, RiskRadarMatrixResponse
from app.ai.ai_engine import ai_engine

router = APIRouter(prefix="/executive", tags=["Executive Intelligence & Risk Radar"])

@router.get("/brief", response_model=AIExecutiveBriefResponse)
def get_executive_brief(
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([ADMIN_COE, VIEWER]))
):
    """
    Returns live synthesized AI Executive Brief from actual database operational records.
    Restricted to Admin / COE and Executive Leadership.
    """
    return ai_engine.generate_executive_brief(db)

@router.get("/risk-radar", response_model=RiskRadarMatrixResponse)
def get_risk_radar(
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([ADMIN_COE, VIEWER]))
):
    """
    Returns enterprise multi-dimensional risk matrix (Critical, High, Medium, Low).
    Restricted to Admin / COE and Executive Leadership.
    """
    return ai_engine.get_risk_radar_matrix(db)
