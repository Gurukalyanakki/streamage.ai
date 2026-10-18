import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal, Base, engine
from app.seed import seed_db
from app.models.models import Task, User, TaskComment

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    seed_db()
    yield

def get_auth_headers(email="admin@streamage.ai", password="password123"):
    res = client.post("/api/auth/login", json={"identifier": email, "password": password})
    assert res.status_code == 200, f"Login failed: {res.text}"
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_task_comments_lifecycle():
    headers = get_auth_headers("admin@streamage.ai")
    
    # 1. Get first task
    tasks_res = client.get("/api/tasks", headers=headers)
    assert tasks_res.status_code == 200
    task_id = tasks_res.json()[0]["id"]
    
    # 2. Add comment
    add_res = client.post(
        f"/api/tasks/{task_id}/comments",
        json={"content": "Automated test comment on task delivery milestones"},
        headers=headers
    )
    assert add_res.status_code == 201
    comment_data = add_res.json()
    assert comment_data["content"] == "Automated test comment on task delivery milestones"
    comment_id = comment_data["id"]
    
    # 3. List comments
    list_res = client.get(f"/api/tasks/{task_id}/comments", headers=headers)
    assert list_res.status_code == 200
    comments = list_res.json()
    assert any(c["id"] == comment_id for c in comments)
    
    # 4. Verify task activity log updated
    task_detail = client.get(f"/api/tasks/{task_id}", headers=headers).json()
    assert any("added comment" in str(act.get("action", "")) for act in task_detail.get("activity_log", []))
    
    # 5. Delete comment
    del_res = client.delete(f"/api/tasks/{task_id}/comments/{comment_id}", headers=headers)
    assert del_res.status_code == 204

def test_ai_follow_ups_endpoint():
    headers = get_auth_headers("admin@streamage.ai")
    res = client.get("/api/tasks-ai/follow-ups", headers=headers)
    assert res.status_code == 200
    follow_ups = res.json()
    assert isinstance(follow_ups, list)

def test_notifications_bulk_read():
    headers = get_auth_headers("admin@streamage.ai")
    res = client.post("/api/notifications/mark-read", headers=headers)
    assert res.status_code == 200
    assert "marked as read" in res.json()["message"]
