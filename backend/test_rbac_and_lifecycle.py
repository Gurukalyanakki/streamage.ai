import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.models.models import User, Task, Blocker, Department

client = TestClient(app)

def get_auth_token(email="admin@streamage.ai", password="password123"):
    res = client.post("/api/auth/login", json={"identifier": email, "password": password})
    assert res.status_code == 200, f"Login failed: {res.json()}"
    return res.json()["access_token"]

def test_rbac_authorization():
    # 1. Admin has access to organization settings
    admin_token = get_auth_token("admin@streamage.ai")
    res = client.get("/api/coe/organization", headers={"Authorization": f"Bearer {admin_token}"})
    assert res.status_code == 200

    # 2. Team member trying to mutate organization settings is rejected with 403 Forbidden
    dev_token = get_auth_token("dev.john@streamage.ai")
    res_patch = client.patch("/api/coe/organization", json={"name": "Hacked COE"}, headers={"Authorization": f"Bearer {dev_token}"})
    assert res_patch.status_code == 403

def test_blocker_lifecycle_and_auto_unblock():
    token = get_auth_token("dev.john@streamage.ai")
    
    # 1. Create task
    t_res = client.post("/api/tasks", json={
        "title": "API Gateway Rate Limit Refactor",
        "department_id": 2, # Software Engineering
        "priority": "High",
        "status": "In Progress",
        "estimated_hours": 8.0
    }, headers={"Authorization": f"Bearer {token}"})
    assert t_res.status_code == 201
    task = t_res.json()
    task_id = task["id"]
    assert task["status"] == "In Progress"

    # 2. Report blocker -> task status becomes Blocked
    b_res = client.post("/api/blockers", json={
        "task_id": task_id,
        "title": "Missing Sandbox Credentials",
        "severity": "HIGH",
        "root_cause": "Pending vendor API key approval"
    }, headers={"Authorization": f"Bearer {token}"})
    assert b_res.status_code == 201
    blocker = b_res.json()
    assert blocker["status"] == "OPEN"

    # Verify task is now Blocked
    t_check = client.get(f"/api/tasks/{task_id}", headers={"Authorization": f"Bearer {token}"})
    assert t_check.json()["status"] == "Blocked"

    # 3. Resolve blocker -> task is automatically unblocked to In Progress
    r_res = client.post(f"/api/blockers/{blocker['id']}/resolve", json={
        "resolution_notes": "Credentials generated and provisioned."
    }, headers={"Authorization": f"Bearer {token}"})
    assert r_res.status_code == 200

    t_check2 = client.get(f"/api/tasks/{task_id}", headers={"Authorization": f"Bearer {token}"})
    assert t_check2.json()["status"] == "In Progress"

def test_sop_optimization_lifecycle():
    admin_token = get_auth_token("admin@streamage.ai")

    # 1. Run continuous SOP optimization analysis
    analysis_res = client.post("/api/sops/optimization/analyze", headers={"Authorization": f"Bearer {admin_token}"})
    assert analysis_res.status_code == 200
    data = analysis_res.json()
    assert len(data["insights"]) > 0

    # 2. List recommendations
    recs_res = client.get("/api/sops/optimization/recommendations", headers={"Authorization": f"Bearer {admin_token}"})
    assert recs_res.status_code == 200
    recs = recs_res.json()
    assert len(recs) > 0
    rec_id = recs[0]["id"]

    # 3. Review / Approve recommendation
    review_res = client.post(f"/api/sops/optimization/recommendations/{rec_id}/review", json={
        "action": "approve",
        "review_notes": "Reviewed and verified by COE Director."
    }, headers={"Authorization": f"Bearer {admin_token}"})
    assert review_res.status_code == 200
    assert review_res.json()["status"] == "APPROVED"
