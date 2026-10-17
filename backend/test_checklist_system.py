import pytest
import uuid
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
def setup_context(tokens):
    uid = uuid.uuid4().hex[:6].upper()
    # 1. Create Eng Project (Dept 2)
    res_eng = client.post(
        "/api/projects",
        json={"name": f"Checklist Eng Proj {uid}", "key": f"CK-ENG-{uid}", "department_id": 2, "description": "Eng checklist test"},
        headers={"Authorization": f"Bearer {tokens['head_eng']}"}
    )
    assert res_eng.status_code == 201
    eng_proj = res_eng.json()

    # 2. Create Ops Project (Dept 5)
    res_ops = client.post(
        "/api/projects",
        json={"name": f"Checklist Ops Proj {uid}", "key": f"CK-OPS-{uid}", "department_id": 5, "description": "Ops checklist test"},
        headers={"Authorization": f"Bearer {tokens['head_ops']}"}
    )
    assert res_ops.status_code == 201
    ops_proj = res_ops.json()

    # 3. Create Task in Eng Project
    res_task = client.post(
        "/api/tasks",
        json={
            "title": f"Core Eng Task {uid}",
            "project_id": eng_proj["id"],
            "department_id": 2,
            "status": "Todo",
            "priority": "High"
        },
        headers={"Authorization": f"Bearer {tokens['head_eng']}"}
    )
    assert res_task.status_code == 201
    eng_task = res_task.json()

    return {
        "eng_proj_id": eng_proj["id"],
        "ops_proj_id": ops_proj["id"],
        "eng_task_id": eng_task["id"],
    }


# =====================================================================
# 1. PERSONAL CHECKLIST CRUD
# =====================================================================
def test_personal_checklist_crud(tokens):
    dev_token = tokens["dev_eng"]
    auth_header = {"Authorization": f"Bearer {dev_token}"}

    # 1. Create item
    res_create = client.post(
        "/api/checklists",
        json={"title": "Review API documentation and write test specs"},
        headers=auth_header
    )
    assert res_create.status_code == 201
    item = res_create.json()
    assert item["title"] == "Review API documentation and write test specs"
    assert item["completed"] is False
    assert item["task_id"] is None
    item_id = item["id"]

    # 2. Read personal checklist
    res_list = client.get("/api/checklists", headers=auth_header)
    assert res_list.status_code == 200
    items = res_list.json()
    assert any(i["id"] == item_id for i in items)

    # 3. Toggle completed
    res_toggle = client.post(f"/api/checklists/{item_id}/toggle", headers=auth_header)
    assert res_toggle.status_code == 200
    assert res_toggle.json()["completed"] is True

    # 4. Toggle back
    res_toggle2 = client.post(f"/api/checklists/{item_id}/toggle", headers=auth_header)
    assert res_toggle2.status_code == 200
    assert res_toggle2.json()["completed"] is False

    # 5. Update title
    res_patch = client.patch(
        f"/api/checklists/{item_id}",
        json={"title": "Updated API documentation title"},
        headers=auth_header
    )
    assert res_patch.status_code == 200
    assert res_patch.json()["title"] == "Updated API documentation title"

    # 6. Delete item
    res_del = client.delete(f"/api/checklists/{item_id}", headers=auth_header)
    assert res_del.status_code == 204

    # Verify deleted
    res_list_after = client.get("/api/checklists", headers=auth_header)
    assert not any(i["id"] == item_id for i in res_list_after.json())


# =====================================================================
# 2. PERSONAL CHECKLIST ISOLATION (USER PRIVACY)
# =====================================================================
def test_personal_checklist_isolation(tokens):
    admin_token = tokens["admin"]
    dev_token = tokens["dev_eng"]

    # Admin creates private checklist item
    res_admin = client.post(
        "/api/checklists",
        json={"title": "Confidential Admin Checklist Item"},
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert res_admin.status_code == 201
    admin_item_id = res_admin.json()["id"]

    # Dev Eng tries to list checklist -> Should NOT see Admin's item
    res_dev_list = client.get(
        "/api/checklists",
        headers={"Authorization": f"Bearer {dev_token}"}
    )
    assert res_dev_list.status_code == 200
    assert not any(i["id"] == admin_item_id for i in res_dev_list.json())

    # Dev Eng tries to update Admin's checklist item -> 403 Forbidden
    res_unauth_patch = client.patch(
        f"/api/checklists/{admin_item_id}",
        json={"title": "Hacked Title"},
        headers={"Authorization": f"Bearer {dev_token}"}
    )
    assert res_unauth_patch.status_code == 403

    # Dev Eng tries to toggle Admin's checklist item -> 403 Forbidden
    res_unauth_toggle = client.post(
        f"/api/checklists/{admin_item_id}/toggle",
        headers={"Authorization": f"Bearer {dev_token}"}
    )
    assert res_unauth_toggle.status_code == 403

    # Dev Eng tries to delete Admin's checklist item -> 403 Forbidden
    res_unauth_del = client.delete(
        f"/api/checklists/{admin_item_id}",
        headers={"Authorization": f"Bearer {dev_token}"}
    )
    assert res_unauth_del.status_code == 403


# =====================================================================
# 3. TASK LINKING & INITIAL SYNC
# =====================================================================
def test_task_linking_and_initial_sync(tokens, setup_context):
    head_token = tokens["head_eng"]
    auth_header = {"Authorization": f"Bearer {head_token}"}
    task_id = setup_context["eng_task_id"]

    # 1. Create a checklist item
    res_create = client.post(
        "/api/checklists",
        json={"title": "Pending Item To Link"},
        headers=auth_header
    )
    assert res_create.status_code == 201
    item_id = res_create.json()["id"]

    # 2. Link the task
    res_link = client.post(
        f"/api/checklists/{item_id}/link-task",
        json={"task_id": task_id},
        headers=auth_header
    )
    assert res_link.status_code == 200
    linked_item = res_link.json()
    assert linked_item["task_id"] == task_id
    assert linked_item["task"] is not None
    assert linked_item["task"]["id"] == task_id


# =====================================================================
# 4. BI-DIRECTIONAL TASK -> CHECKLIST STATUS SYNCHRONIZATION
# =====================================================================
def test_task_status_sync_to_checklist(tokens, setup_context):
    head_token = tokens["head_eng"]
    auth_header = {"Authorization": f"Bearer {head_token}"}
    task_id = setup_context["eng_task_id"]

    # 1. Create checklist item linked to task
    res_create = client.post(
        "/api/checklists",
        json={"title": "Tracked Item For Status Sync", "task_id": task_id},
        headers=auth_header
    )
    assert res_create.status_code == 201
    item_id = res_create.json()["id"]
    assert res_create.json()["completed"] is False

    # 2. Complete the Task via Task API
    res_task_update = client.patch(
        f"/api/tasks/{task_id}",
        json={"status": "Completed"},
        headers=auth_header
    )
    assert res_task_update.status_code == 200
    assert res_task_update.json()["status"] == "Completed"

    # 3. Verify the Checklist Item is now completed
    res_item = client.get("/api/checklists", headers=auth_header)
    assert res_item.status_code == 200
    synced_item = next(i for i in res_item.json() if i["id"] == item_id)
    assert synced_item["completed"] is True
    assert synced_item["task"]["status"] == "Completed"

    # 4. Reopen the Task to "In Progress"
    res_reopen = client.patch(
        f"/api/tasks/{task_id}",
        json={"status": "In Progress"},
        headers=auth_header
    )
    assert res_reopen.status_code == 200

    # 5. Verify the Checklist Item reset to uncompleted
    res_item2 = client.get("/api/checklists", headers=auth_header)
    assert res_item2.status_code == 200
    synced_item2 = next(i for i in res_item2.json() if i["id"] == item_id)
    assert synced_item2["completed"] is False
    assert synced_item2["task"]["status"] == "In Progress"


# =====================================================================
# 5. CONVERT CHECKLIST ITEM TO TASK
# =====================================================================
def test_convert_checklist_item_to_task(tokens, setup_context):
    head_token = tokens["head_eng"]
    auth_header = {"Authorization": f"Bearer {head_token}"}
    eng_proj_id = setup_context["eng_proj_id"]

    # 1. Create unlinked checklist item
    res_create = client.post(
        "/api/checklists",
        json={"title": "Convert me into an enterprise task"},
        headers=auth_header
    )
    assert res_create.status_code == 201
    item_id = res_create.json()["id"]

    # 2. Convert to task
    res_convert = client.post(
        f"/api/checklists/{item_id}/convert-to-task",
        json={
            "project_id": eng_proj_id,
            "priority": "High",
            "description": "Converted from personal checklist"
        },
        headers=auth_header
    )
    assert res_convert.status_code == 200
    converted_item = res_convert.json()
    assert converted_item["task_id"] is not None
    assert converted_item["project_id"] == eng_proj_id
    assert converted_item["task"] is not None
    assert converted_item["task"]["title"] == "Convert me into an enterprise task"
    assert converted_item["task"]["project_id"] == eng_proj_id
    assert converted_item["task"]["priority"] == "High"


# =====================================================================
# 6. PROJECT CHECKLIST & RBAC SCOPING
# =====================================================================
def test_project_checklist_and_rbac(tokens, setup_context):
    head_eng = tokens["head_eng"]
    head_ops = tokens["head_ops"]
    admin = tokens["admin"]
    eng_proj_id = setup_context["eng_proj_id"]

    # 1. Head Eng creates a project checklist item
    res_eng_create = client.post(
        f"/api/projects/{eng_proj_id}/checklist",
        json={"title": "Deploy staging server cluster"},
        headers={"Authorization": f"Bearer {head_eng}"}
    )
    assert res_eng_create.status_code == 201
    eng_item = res_eng_create.json()
    assert eng_item["project_id"] == eng_proj_id
    assert eng_item["title"] == "Deploy staging server cluster"

    # 2. Head Eng reads project checklist
    res_eng_list = client.get(
        f"/api/projects/{eng_proj_id}/checklist",
        headers={"Authorization": f"Bearer {head_eng}"}
    )
    assert res_eng_list.status_code == 200
    assert any(i["id"] == eng_item["id"] for i in res_eng_list.json())

    # 3. Head Ops (Department 5) tries to access Eng Project Checklist -> 403 Forbidden
    res_ops_forbidden = client.get(
        f"/api/projects/{eng_proj_id}/checklist",
        headers={"Authorization": f"Bearer {head_ops}"}
    )
    assert res_ops_forbidden.status_code == 403

    # 4. Head Ops tries to create item in Eng Project Checklist -> 403 Forbidden
    res_ops_create_forbidden = client.post(
        f"/api/projects/{eng_proj_id}/checklist",
        json={"title": "Unauthorized Ops Item"},
        headers={"Authorization": f"Bearer {head_ops}"}
    )
    assert res_ops_create_forbidden.status_code == 403

    # 5. Admin (COE) can access Eng Project Checklist
    res_admin_list = client.get(
        f"/api/projects/{eng_proj_id}/checklist",
        headers={"Authorization": f"Bearer {admin}"}
    )
    assert res_admin_list.status_code == 200
    assert any(i["id"] == eng_item["id"] for i in res_admin_list.json())
