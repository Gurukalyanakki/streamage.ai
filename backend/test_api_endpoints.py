import urllib.request
import json

BASE_URL = "http://127.0.0.1:8000/api"

def make_request(path, method="GET", data=None, token=None):
    url = f"{BASE_URL}{path}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    req_data = json.dumps(data).encode("utf-8") if data else None
    req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
    
    try:
        with urllib.request.urlopen(req) as resp:
            resp_body = resp.read().decode("utf-8")
            return resp.status, json.loads(resp_body) if resp_body else {}
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        return e.code, json.loads(err_body) if err_body else {}

def test_api():
    print("=== TESTING BLOCKER API ENDPOINTS OVER HTTP ===")
    
    # 1. Login
    status, login_res = make_request("/auth/login", method="POST", data={
        "identifier": "admin@streamage.ai",
        "password": "password123"
    })
    print(f"Login status: {status}")
    assert status == 200, f"Login failed: {login_res}"
    token = login_res.get("access_token")
    print(f"Logged in as: {login_res['user']['full_name']} ({login_res['user']['role']})")
    
    # 2. Get Blocker Metrics
    status, metrics = make_request("/blockers/metrics", token=token)
    print(f"\nBlocker Metrics Status: {status}")
    print(f"Total Blockers: {metrics['total_blockers']}")
    print(f"Open Blockers: {metrics['open_blockers']}")
    print(f"Critical Blockers: {metrics['critical_blockers']}")
    print(f"Overdue Blockers: {metrics['overdue_blockers']}")
    print(f"Depts: {[(d['department_name'], d['blocker_count']) for d in metrics['blockers_by_department']]}")
    assert status == 200, "Metrics endpoint failed"
    
    # 3. List Tasks to get a task ID
    status, tasks = make_request("/tasks", token=token)
    assert status == 200 and len(tasks) > 0, "No tasks found"
    target_task = tasks[0]
    print(f"\nTarget Task: [{target_task['task_code']}] {target_task['title']} (status: {target_task['status']})")
    
    # 4. Create Blocker via POST /blockers
    print("\n--- Creating Operational Blocker via API ---")
    status, new_blocker = make_request("/blockers", method="POST", token=token, data={
        "task_id": target_task["id"],
        "title": "Third-Party OAuth Rate Limit Exceeded",
        "description": "Integration tests blocked waiting for token quota refresh.",
        "severity": "HIGH",
        "delay_impact_days": 1,
        "root_cause": "Uncached token validation in middleware",
        "resolution_plan": "Implement Redis token cache with TTL"
    })
    print(f"Create Blocker Status: {status}")
    print(f"Created Blocker ID: {new_blocker.get('id')}")
    print(f"Title: {new_blocker.get('title')}")
    print(f"Severity: {new_blocker.get('severity')}")
    print(f"Status: {new_blocker.get('status')}")
    print(f"Created by: {new_blocker.get('created_by')}")
    assert status == 201, f"Failed to create blocker: {new_blocker}"
    assert new_blocker["status"] == "OPEN"
    blocker_id = new_blocker["id"]
    
    # 5. Check Single Blocker Detail via GET /blockers/{id}
    print(f"\n--- Fetching Blocker Detail for ID {blocker_id} ---")
    status, detail = make_request(f"/blockers/{blocker_id}", token=token)
    print(f"Get Detail Status: {status}")
    print(f"Blocker Task: {detail.get('task', {}).get('task_code')}")
    print(f"Severity: {detail.get('severity')}")
    print(f"Status: {detail.get('status')}")
    assert status == 200
    
    # 6. Request AI Prediction via POST /blockers/predict/{task_id}
    print(f"\n--- Requesting AI Blocker Prediction for Task ID {target_task['id']} ---")
    status, pred = make_request(f"/blockers/predict/{target_task['id']}", method="POST", token=token)
    print(f"Prediction Status: {status}")
    print(f"Risk Score: {pred['risk_score']} ({round(pred['risk_score'] * 100)}%)")
    print(f"Risk Level: {pred['risk_level']}")
    print(f"Contributing Factors: {pred['contributing_factors']}")
    print(f"Recommended Action: {pred['recommendation']}")
    print(f"Data Status: {pred['data_status']}")
    assert status == 200
    assert pred["risk_level"] in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    assert len(pred["contributing_factors"]) > 0
    assert len(pred["recommendation"]) > 0
    
    # 7. Resolve Blocker via POST /blockers/{id}/resolve
    print(f"\n--- Resolving Blocker ID {blocker_id} ---")
    status, resolved = make_request(f"/blockers/{blocker_id}/resolve", method="POST", token=token, data={
        "resolution": "Configured distributed Redis cache with 3600s TTL. Validated token hit rate > 98%."
    })
    print(f"Resolve Status: {status}")
    print(f"Blocker Status: {resolved.get('status')}")
    print(f"Resolution: {resolved.get('resolution')}")
    print(f"Resolved by: {resolved.get('resolved_by')}")
    assert status == 200
    assert resolved["status"] == "RESOLVED"
    assert resolved["resolution"] is not None
    assert resolved["resolved_by"] is not None
    
    print("\n========================================================")
    print("ALL HTTP API INTEGRATION TESTS PASSED SUCCESSFULLY! [OK]")
    print("========================================================")

if __name__ == "__main__":
    test_api()
