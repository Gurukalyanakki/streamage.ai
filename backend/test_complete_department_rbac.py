import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def get_auth_token(email: str, password: str = "password123"):
    res = client.post("/api/auth/login", json={"identifier": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]

@pytest.fixture(scope="module")
def tokens():
    return {
        "admin": get_auth_token("admin@streamage.ai"),
        "head_eng": get_auth_token("head.eng@streamage.ai"),
        "head_ops": get_auth_token("head.ops@streamage.ai"),
        "dev_eng": get_auth_token("dev.john@streamage.ai"),
        "ops_sarah": get_auth_token("ops.sarah@streamage.ai"),
        "viewer": get_auth_token("analyst.mike@streamage.ai"),
    }

# ---------------------------------------------------------
# TEST 1: Task Access & Scoping
# ---------------------------------------------------------
def test_task_scoping_and_idor(tokens):
    headers_eng = {"Authorization": f"Bearer {tokens['head_eng']}"}
    headers_ops = {"Authorization": f"Bearer {tokens['head_ops']}"}
    headers_admin = {"Authorization": f"Bearer {tokens['admin']}"}

    # 1. Create task in Dept 2 (Engineering)
    res_eng = client.post("/api/tasks", json={
        "title": "Engineering Secret Architecture",
        "department_id": 2,
        "priority": "High",
        "status": "In Progress"
    }, headers=headers_eng)
    assert res_eng.status_code == 201
    eng_task = res_eng.json()
    eng_task_id = eng_task["id"]

    # 2. Create task in Dept 5 (Ops)
    res_ops = client.post("/api/tasks", json={
        "title": "Ops Secret Infrastructure",
        "department_id": 5,
        "priority": "Critical",
        "status": "In Progress"
    }, headers=headers_ops)
    assert res_ops.status_code == 201
    ops_task = res_ops.json()
    ops_task_id = ops_task["id"]

    # 3. Head Eng lists tasks -> ALL tasks must have department_id == 2
    res_list = client.get("/api/tasks", headers=headers_eng)
    assert res_list.status_code == 200
    eng_tasks = res_list.json()
    assert len(eng_tasks) > 0
    for t in eng_tasks:
        assert t["department_id"] == 2

    # 4. Head Eng gets own task -> 200 OK
    res_own = client.get(f"/api/tasks/{eng_task_id}", headers=headers_eng)
    assert res_own.status_code == 200

    # 5. IDOR Attack: Head Eng attempts to read Ops task -> 403 Forbidden
    res_idor = client.get(f"/api/tasks/{ops_task_id}", headers=headers_eng)
    assert res_idor.status_code == 403

    # 6. IDOR Attack: Head Eng attempts to modify Ops task -> 403 Forbidden
    res_mod = client.patch(f"/api/tasks/{ops_task_id}/status", json={"status": "Completed"}, headers=headers_eng)
    assert res_mod.status_code == 403

    # 7. Admin can access both tasks -> 200 OK
    assert client.get(f"/api/tasks/{eng_task_id}", headers=headers_admin).status_code == 200
    assert client.get(f"/api/tasks/{ops_task_id}", headers=headers_admin).status_code == 200

# ---------------------------------------------------------
# TEST 2: Project Access & Scoping
# ---------------------------------------------------------
def test_project_scoping_and_idor(tokens):
    import uuid
    headers_eng = {"Authorization": f"Bearer {tokens['head_eng']}"}
    headers_ops = {"Authorization": f"Bearer {tokens['head_ops']}"}

    uid = uuid.uuid4().hex[:6].upper()
    # 1. Create project in Dept 2
    res_p_eng = client.post("/api/projects", json={
        "name": f"ENG Project Alpha {uid}",
        "key": f"ENG-{uid}",
        "department_id": 2,
        "description": "Eng confidential"
    }, headers=headers_eng)
    assert res_p_eng.status_code == 201
    eng_project_id = res_p_eng.json()["id"]

    # 2. Create project in Dept 5
    res_p_ops = client.post("/api/projects", json={
        "name": f"OPS Project Beta {uid}",
        "key": f"OPS-{uid}",
        "department_id": 5,
        "description": "Ops confidential"
    }, headers=headers_ops)
    assert res_p_ops.status_code == 201
    ops_project_id = res_p_ops.json()["id"]

    # 3. Head Eng lists projects -> all must have department_id == 2
    res_list = client.get("/api/projects", headers=headers_eng)
    assert res_list.status_code == 200
    for p in res_list.json():
        assert p["department_id"] == 2

    # 4. Head Eng accesses own project -> 200
    assert client.get(f"/api/projects/{eng_project_id}", headers=headers_eng).status_code == 200

    # 5. IDOR Attack: Head Eng accesses Ops project -> 403
    assert client.get(f"/api/projects/{ops_project_id}", headers=headers_eng).status_code == 403

# ---------------------------------------------------------
# TEST 3: Blocker Access & Scoping
# ---------------------------------------------------------
def test_blocker_scoping_and_idor(tokens):
    headers_eng = {"Authorization": f"Bearer {tokens['head_eng']}"}
    headers_ops = {"Authorization": f"Bearer {tokens['head_ops']}"}

    # 1. Create task in Ops & create blocker on Ops task
    res_t = client.post("/api/tasks", json={
        "title": "Ops Task with Blocker",
        "department_id": 5,
        "priority": "High",
        "status": "In Progress"
    }, headers=headers_ops)
    ops_task_id = res_t.json()["id"]

    res_b = client.post("/api/blockers", json={
        "task_id": ops_task_id,
        "title": "Ops Server Outage",
        "severity": "CRITICAL",
        "root_cause": "Hardware failure"
    }, headers=headers_ops)
    assert res_b.status_code == 201
    ops_blocker_id = res_b.json()["id"]

    # 2. Head Eng lists blockers -> Ops blocker must NOT be present
    res_list = client.get("/api/blockers", headers=headers_eng)
    assert res_list.status_code == 200
    blocker_ids = [b["id"] for b in res_list.json()]
    assert ops_blocker_id not in blocker_ids

    # 3. IDOR Attack: Head Eng attempts to resolve Ops blocker -> 403
    res_res = client.post(
        f"/api/blockers/{ops_blocker_id}/resolve",
        json={"resolution_notes": "Hacked resolution"},
        headers=headers_eng
    )
    assert res_res.status_code == 403

# ---------------------------------------------------------
# TEST 4: SOP Access & Scoping
# ---------------------------------------------------------
def test_sop_scoping_and_idor(tokens):
    headers_eng = {"Authorization": f"Bearer {tokens['head_eng']}"}
    headers_ops = {"Authorization": f"Bearer {tokens['head_ops']}"}

    # 1. Create SOP in Dept 5 (Ops)
    res_sop = client.post("/api/sops", json={
        "title": "Ops Failover SOP",
        "department_id": 5,
        "category": "Operations",
        "content": "Ops internal failover procedure steps",
        "steps": [{"step_number": 1, "title": "Check nodes", "action": "Verify server status", "sla_minutes": 5}]
    }, headers=headers_ops)
    assert res_sop.status_code == 201
    ops_sop_id = res_sop.json()["id"]

    # 2. Head Eng lists SOPs -> must only see Dept 2 SOPs
    res_sops = client.get("/api/sops", headers=headers_eng)
    assert res_sops.status_code == 200
    for s in res_sops.json():
        assert s["department_id"] == 2

    # 3. IDOR Attack: Head Eng accesses Ops SOP -> 403
    assert client.get(f"/api/sops/{ops_sop_id}", headers=headers_eng).status_code == 403

# ---------------------------------------------------------
# TEST 5: Workload & Rebalance Scoping
# ---------------------------------------------------------
def test_workload_scoping_and_rebalance(tokens):
    headers_eng = {"Authorization": f"Bearer {tokens['head_eng']}"}
    headers_ops = {"Authorization": f"Bearer {tokens['head_ops']}"}

    # 1. Head Eng views capacity -> only Dept 2 (Software Engineering) capacity
    r = client.get("/api/workload/capacity", headers=headers_eng)
    assert r.status_code == 200
    capacity_data = r.json()
    assert "employees" in capacity_data
    for emp in capacity_data["employees"]:
        assert emp["department_name"] == "Software Engineering"

    # 2. Create Ops task
    res_t = client.post("/api/tasks", json={
        "title": "Ops Task for Rebalance Test",
        "department_id": 5,
        "priority": "Medium",
        "status": "To Do"
    }, headers=headers_ops)
    ops_task_id = res_t.json()["id"]

    # 3. Head Eng tries to rebalance Ops task -> 403
    r_rebal = client.post(
        "/api/workload/rebalance",
        json={"task_ids": [ops_task_id], "to_user_id": 4, "reason": "Rebalance test"},
        headers=headers_eng
    )
    assert r_rebal.status_code == 403

# ---------------------------------------------------------
# TEST 6: Analytics Scoping
# ---------------------------------------------------------
def test_analytics_scoping(tokens):
    headers_eng = {"Authorization": f"Bearer {tokens['head_eng']}"}

    # 1. Head Eng requests KPIs -> scoped to Dept 2
    r = client.get("/api/analytics/kpis", headers=headers_eng)
    assert r.status_code == 200

    # 2. Head Eng attempts to pass department_id=5 (Ops) -> 403 Forbidden
    r_forge = client.get("/api/analytics/kpis?department_id=5", headers=headers_eng)
    assert r_forge.status_code == 403

# ---------------------------------------------------------
# TEST 7: Search Scoping
# ---------------------------------------------------------
def test_search_scoping(tokens):
    headers_eng = {"Authorization": f"Bearer {tokens['head_eng']}"}

    # Head Eng searches
    r = client.get("/api/search?q=Ops", headers=headers_eng)
    assert r.status_code == 200
    data = r.json()

    # Verify no Ops tasks are leaked to Head Eng
    tasks = data.get("tasks", [])
    for t in tasks:
        assert t.get("department_id") == 2

# ---------------------------------------------------------
# TEST 8: COE & Executive Protection
# ---------------------------------------------------------
def test_coe_and_executive_protection(tokens):
    headers_eng = {"Authorization": f"Bearer {tokens['head_eng']}"}
    headers_dev = {"Authorization": f"Bearer {tokens['dev_eng']}"}
    headers_admin = {"Authorization": f"Bearer {tokens['admin']}"}
    headers_viewer = {"Authorization": f"Bearer {tokens['viewer']}"}

    # Head Eng cannot mutate COE org
    r_coe = client.patch("/api/coe/organization", json={"name": "Hacked"}, headers=headers_eng)
    assert r_coe.status_code == 403

    # Team Member cannot mutate COE org
    r_coe_dev = client.patch("/api/coe/organization", json={"name": "Hacked"}, headers=headers_dev)
    assert r_coe_dev.status_code == 403

    # Admin CAN access COE org
    r_coe_admin = client.get("/api/coe/organization", headers=headers_admin)
    assert r_coe_admin.status_code == 200

    # Viewer CAN access Executive brief (read-only)
    r_exec_viewer = client.get("/api/executive/brief", headers=headers_viewer)
    assert r_exec_viewer.status_code == 200

    # Head Eng cannot access Executive brief
    r_exec_eng = client.get("/api/executive/brief", headers=headers_eng)
    assert r_exec_eng.status_code == 403
