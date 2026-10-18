import json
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
        "viewer": get_auth_token("analyst.mike@streamage.ai"),
    }

@pytest.fixture(scope="module")
def setup_projects(tokens):
    import uuid
    uid = uuid.uuid4().hex[:6].upper()
    # 1. Create Project in Dept 2 (Engineering)
    res_eng = client.post(
        "/api/projects",
        json={"name": f"Realtime Eng Proj {uid}", "key": f"RT-ENG-{uid}", "department_id": 2, "description": "Eng Realtime test"},
        headers={"Authorization": f"Bearer {tokens['head_eng']}"}
    )
    assert res_eng.status_code == 201
    eng_proj = res_eng.json()

    # 2. Create Project in Dept 5 (Ops)
    res_ops = client.post(
        "/api/projects",
        json={"name": f"Realtime Ops Proj {uid}", "key": f"RT-OPS-{uid}", "department_id": 5, "description": "Ops Realtime test"},
        headers={"Authorization": f"Bearer {tokens['head_ops']}"}
    )
    assert res_ops.status_code == 201
    ops_proj = res_ops.json()

    return {"eng_proj_id": eng_proj["id"], "ops_proj_id": ops_proj["id"]}

# ---------------------------------------------------------
# TEST 1: WebSocket Authentication Rejection
# ---------------------------------------------------------
def test_ws_auth_rejection(setup_projects):
    eng_proj_id = setup_projects["eng_proj_id"]

    # 1. Connect without token -> rejected with code 4001
    with pytest.raises(Exception):
        with client.websocket_connect(f"/ws/projects/{eng_proj_id}") as ws:
            pass

    # 2. Connect with invalid token -> rejected with code 4001
    with pytest.raises(Exception):
        with client.websocket_connect(f"/ws/projects/{eng_proj_id}?token=invalid.jwt.token") as ws:
            pass

# ---------------------------------------------------------
# TEST 2: Department Scoping on WebSocket Connection
# ---------------------------------------------------------
def test_ws_department_scoping(tokens, setup_projects):
    eng_proj_id = setup_projects["eng_proj_id"]
    ops_proj_id = setup_projects["ops_proj_id"]

    # 1. Head Eng connecting to Eng Project (Dept 2) -> Allowed
    with client.websocket_connect(f"/ws/projects/{eng_proj_id}?token={tokens['head_eng']}") as ws:
        msg = json.loads(ws.receive_text())
        assert msg["type"] == "CONNECTION_ESTABLISHED"
        assert msg["channel"] == "project"
        assert msg["project_id"] == eng_proj_id

    # 2. IDOR Attack: Head Eng attempting to connect to Ops Project (Dept 5) -> Rejected with 4003 Forbidden
    with pytest.raises(Exception):
        with client.websocket_connect(f"/ws/projects/{ops_proj_id}?token={tokens['head_eng']}") as ws:
            pass

    # 3. Admin connecting to Ops Project (Dept 5) -> Allowed
    with client.websocket_connect(f"/ws/projects/{ops_proj_id}?token={tokens['admin']}") as ws:
        msg = json.loads(ws.receive_text())
        assert msg["type"] == "CONNECTION_ESTABLISHED"
        assert msg["project_id"] == ops_proj_id

# ---------------------------------------------------------
# TEST 3: Realtime Event Delivery to Connected Project Room
# ---------------------------------------------------------
def test_ws_event_delivery(tokens, setup_projects):
    eng_proj_id = setup_projects["eng_proj_id"]

    # Head Eng connects to Eng Project room
    with client.websocket_connect(f"/ws/projects/{eng_proj_id}?token={tokens['head_eng']}") as ws_eng:
        # First message is connection handshake
        handshake = json.loads(ws_eng.receive_text())
        assert handshake["type"] == "CONNECTION_ESTABLISHED"

        # Receive the USER_ONLINE presence broadcast
        online_event = json.loads(ws_eng.receive_text())
        assert online_event["type"] == "USER_ONLINE"

        # Send PING and receive PONG
        ws_eng.send_text(json.dumps({"type": "PING", "timestamp": "2026-09-17T12:00:00Z"}))
        pong = json.loads(ws_eng.receive_text())
        assert pong["type"] == "PONG"

        # Now perform REST API task creation in Eng project
        res_t = client.post(
            "/api/tasks",
            json={
                "title": "Live Realtime Task",
                "project_id": eng_proj_id,
                "department_id": 2,
                "priority": "High",
                "status": "In Progress"
            },
            headers={"Authorization": f"Bearer {tokens['head_eng']}"}
        )
        assert res_t.status_code == 201
        task_id = res_t.json()["id"]

        # Verify WebSocket received the TASK_CREATED event live!
        raw_event = ws_eng.receive_text()
        event = json.loads(raw_event)
        assert event["type"] == "TASK_CREATED"
        assert event["project_id"] == eng_proj_id
        assert event["task"]["id"] == task_id
        assert event["task"]["title"] == "Live Realtime Task"

# ---------------------------------------------------------
# TEST 4: Cross-Department Event Isolation
# ---------------------------------------------------------
def test_ws_cross_department_event_isolation(tokens, setup_projects):
    eng_proj_id = setup_projects["eng_proj_id"]
    ops_proj_id = setup_projects["ops_proj_id"]

    # Head Ops connects to Ops Project room
    with client.websocket_connect(f"/ws/projects/{ops_proj_id}?token={tokens['head_ops']}") as ws_ops:
        # Handshake & presence
        assert json.loads(ws_ops.receive_text())["type"] == "CONNECTION_ESTABLISHED"
        assert json.loads(ws_ops.receive_text())["type"] == "USER_ONLINE"

        # Now perform REST API task update on Eng Project (Dept 2)
        res_t = client.post(
            "/api/tasks",
            json={
                "title": "Eng Private Task",
                "project_id": eng_proj_id,
                "department_id": 2,
                "priority": "Critical",
                "status": "In Progress"
            },
            headers={"Authorization": f"Bearer {tokens['head_eng']}"}
        )
        assert res_t.status_code == 201

        # Send PING from Ops WS. If any cross-department event leaked, it would precede the PONG.
        ws_ops.send_text(json.dumps({"type": "PING", "timestamp": "2026-09-17T12:00:00Z"}))
        pong = json.loads(ws_ops.receive_text())
        # Confirms ONLY the PONG was received — NO Eng events leaked to Ops room!
        assert pong["type"] == "PONG"

# ---------------------------------------------------------
# TEST 5: Realtime Blocker Events
# ---------------------------------------------------------
def test_ws_blocker_events(tokens, setup_projects):
    eng_proj_id = setup_projects["eng_proj_id"]

    with client.websocket_connect(f"/ws/projects/{eng_proj_id}?token={tokens['head_eng']}") as ws_eng:
        # Handshake & presence
        assert json.loads(ws_eng.receive_text())["type"] == "CONNECTION_ESTABLISHED"
        assert json.loads(ws_eng.receive_text())["type"] == "USER_ONLINE"

        # Create task in project
        res_t = client.post(
            "/api/tasks",
            json={
                "title": "Task for Blocker Test",
                "project_id": eng_proj_id,
                "department_id": 2,
                "priority": "Medium",
                "status": "In Progress"
            },
            headers={"Authorization": f"Bearer {tokens['head_eng']}"}
        )
        task_id = res_t.json()["id"]

        # Consume TASK_CREATED event
        ev_task = json.loads(ws_eng.receive_text())
        assert ev_task["type"] == "TASK_CREATED"

        # Report Blocker via REST API
        res_b = client.post(
            "/api/blockers",
            json={
                "task_id": task_id,
                "title": "Database Connection Pool Exhausted",
                "severity": "HIGH",
                "root_cause": "Max connections reached"
            },
            headers={"Authorization": f"Bearer {tokens['head_eng']}"}
        )
        assert res_b.status_code == 201
        blocker_id = res_b.json()["id"]

        # Verify BLOCKER_CREATED event arrived on WebSocket!
        ev_blocker = json.loads(ws_eng.receive_text())
        assert ev_blocker["type"] == "BLOCKER_CREATED"
        assert ev_blocker["blocker_id"] == blocker_id
        assert ev_blocker["blocker"]["severity"] == "HIGH"

# ---------------------------------------------------------
# TEST 6: My Work & Notification WebSocket Channels
# ---------------------------------------------------------
def test_ws_my_work_and_notifications(tokens):
    # Dev connects to /ws/my-work
    with client.websocket_connect(f"/ws/my-work?token={tokens['dev_eng']}") as ws_my_work:
        handshake = json.loads(ws_my_work.receive_text())
        assert handshake["type"] == "CONNECTION_ESTABLISHED"
        assert handshake["channel"] == "my_work"

    # Dev connects to /ws/notifications
    with client.websocket_connect(f"/ws/notifications?token={tokens['dev_eng']}") as ws_notif:
        handshake = json.loads(ws_notif.receive_text())
        assert handshake["type"] == "CONNECTION_ESTABLISHED"
        assert handshake["channel"] == "notifications"
