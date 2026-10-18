import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import Base, engine, SessionLocal
from app.seed import seed_db
from app.models.models import User, Task, Blocker, Department

client = TestClient(app)

@pytest.fixture(scope="session", autouse=True)
def setup_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    seed_db()
    yield

def get_auth_token(email="admin@streamage.ai", password="password123"):
    res = client.post("/api/auth/login", json={"identifier": email, "password": password})
    assert res.status_code == 200, f"Login failed: {res.json()}"
    return res.json()["access_token"]

def test_coe_executive_overview():
    token = get_auth_token("admin@streamage.ai")
    res = client.get("/api/coe/overview", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert "health" in data
    assert "active_tasks" in data
    assert "critical_tasks" in data
    assert "departments_summary" in data
    assert data["health"]["overall_health_score"] > 0
    assert len(data["departments_summary"]) > 0

def test_workforce_capacity_planning():
    token = get_auth_token("admin@streamage.ai")
    res = client.get("/api/workload/capacity", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert "total_workforce" in data
    assert "employees" in data
    assert len(data["employees"]) > 0
    assert "recommendations" in data

def test_dependency_graph():
    token = get_auth_token("admin@streamage.ai")
    res = client.get("/api/dependencies/graph", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert "nodes" in data
    assert "edges" in data
    assert len(data["nodes"]) > 0

def test_executive_brief_and_risk_radar():
    token = get_auth_token("analyst.mike@streamage.ai")
    res_brief = client.get("/api/executive/brief", headers={"Authorization": f"Bearer {token}"})
    assert res_brief.status_code == 200
    brief = res_brief.json()
    assert "what_is_going_well" in brief
    assert "what_needs_attention" in brief
    assert len(brief["what_is_going_well"]) > 0

    res_radar = client.get("/api/executive/risk-radar", headers={"Authorization": f"Bearer {token}"})
    assert res_radar.status_code == 200
    radar = res_radar.json()
    assert "total_risks" in radar
    assert "risks_by_category" in radar

def test_global_search():
    token = get_auth_token("admin@streamage.ai")
    res = client.get("/api/search?q=Prediction", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert data["total_results"] > 0
    assert any("Neural Blocker" in r["title"] for r in data["results"])

def test_task_explainability_and_sop_guidance():
    token = get_auth_token("dev.john@streamage.ai")
    tasks_res = client.get("/api/tasks", headers={"Authorization": f"Bearer {token}"})
    assert tasks_res.status_code == 200
    tasks = tasks_res.json()
    assert len(tasks) > 0
    task_id = tasks[0]["id"]

    res_explain = client.get(f"/api/tasks/{task_id}/explain", headers={"Authorization": f"Bearer {token}"})
    assert res_explain.status_code == 200
    assert "factors" in res_explain.json()

    res_sop = client.get(f"/api/tasks/{task_id}/sop-guidance", headers={"Authorization": f"Bearer {token}"})
    assert res_sop.status_code == 200
    assert "procedure_steps" in res_sop.json()
