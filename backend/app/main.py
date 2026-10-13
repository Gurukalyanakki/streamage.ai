from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.config import settings
from app.core.database import engine, Base
from app.seed import seed_db

from app.api.routes.auth import router as auth_router
from app.api.routes.departments import dept_router, proj_router
from app.api.routes.tasks import router as task_router
from app.api.routes.blockers import router as blocker_router
from app.api.routes.analytics import analytics_router, reports_router
from app.api.routes.sop import sop_router
from app.api.routes.notifications import notif_router
from app.api.routes.users import user_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.coe import router as coe_router
from app.api.routes.workload import router as workload_router
from app.api.routes.dependencies import router as dependencies_router
from app.api.routes.executive import router as executive_router
from app.api.routes.search import router as search_router
from app.api.routes.realtime import router as realtime_router
from app.api.routes.checklist import router as checklist_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB & Seed data on startup
    Base.metadata.create_all(bind=engine)
    seed_db()
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan
)

# CORS Middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers under API_V1_STR prefix
app.include_router(auth_router, prefix=settings.API_V1_STR, tags=["Authentication & Employee Directory"])
app.include_router(coe_router, prefix=settings.API_V1_STR, tags=["COE Command Center & Governance"])
app.include_router(workload_router, prefix=settings.API_V1_STR, tags=["Workforce Capacity Planning"])
app.include_router(dependencies_router, prefix=settings.API_V1_STR, tags=["Dependency Intelligence"])
app.include_router(executive_router, prefix=settings.API_V1_STR, tags=["Executive Intelligence & Risk Radar"])
app.include_router(search_router, prefix=settings.API_V1_STR, tags=["Global Search"])
app.include_router(dashboard_router, prefix=settings.API_V1_STR, tags=["Operational Dashboard Intelligence"])
app.include_router(dept_router, prefix=settings.API_V1_STR, tags=["Department Management"])
app.include_router(proj_router, prefix=settings.API_V1_STR, tags=["Project Management"])
app.include_router(task_router, prefix=settings.API_V1_STR, tags=["Master Task Operations & AI Prioritization"])
app.include_router(blocker_router, prefix=settings.API_V1_STR, tags=["Blocker Operations & Prediction"])
app.include_router(analytics_router, prefix=settings.API_V1_STR, tags=["KPI Analytics"])
app.include_router(reports_router, prefix=settings.API_V1_STR, tags=["PDF & CSV Reports"])
app.include_router(sop_router, prefix=settings.API_V1_STR, tags=["SOP Management & Optimization"])
app.include_router(notif_router, prefix=settings.API_V1_STR, tags=["Notifications & Alerts"])
app.include_router(user_router, prefix=settings.API_V1_STR, tags=["User Directory & Workload"])
app.include_router(checklist_router, prefix=settings.API_V1_STR, tags=["Personal & Project Checklists"])
app.include_router(realtime_router)

@app.get("/")
def root():
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "operational",
        "docs_url": "/docs"
    }
