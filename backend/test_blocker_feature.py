import sys
from datetime import datetime, timezone, timedelta
from app.core.database import SessionLocal, engine, Base
from app.models.models import User, Department, Project, Task, Blocker, BlockerPrediction
from app.schemas.schemas import BlockerCreate, BlockerResolve, BlockerUpdate
from app.services.blocker_service import BlockerService
from app.ai.ai_engine import ai_engine

def run_tests():
    print("=== STARTING STREAMAGE.AI BLOCKER MANAGEMENT & PREDICTION TESTS ===")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        service = BlockerService(db)

        # 1. Get or create test user and task
        test_user = db.query(User).filter(User.employee_code == "EMP-001").first()
        if not test_user:
            dept = Department(name="Test COE", code="TCOE", description="Test Department")
            db.add(dept)
            db.commit()
            test_user = User(
                employee_code="EMP-001",
                full_name="Alexandra Vance",
                email="admin@streamage.ai",
                password_hash="fakehash",
                role="Admin / COE",
                department_id=dept.id,
                title="VP"
            )
            db.add(test_user)
            db.commit()

        test_dept = db.query(Department).first()

        # Create a fresh isolated task for the test
        test_task = Task(
            task_code=f"TSK-TEST-{int(datetime.now().timestamp())}",
            title="Automate Blocker Predictive Analytics Pipeline",
            description="End to end test task for blocker triage and AI risk modeling.",
            department_id=test_dept.id,
            reporter_id=test_user.id,
            assignee_id=test_user.id,
            priority="High",
            status="In Progress",
            estimated_hours=20.0,
            sla_due_date=datetime.now(timezone.utc) + timedelta(days=2)
        )
        db.add(test_task)
        db.commit()
        db.refresh(test_task)

        print(f"Using test user: {test_user.full_name}, task: {test_task.task_code}")

        # 2. Test Blocker Creation
        print("\n--- Test 1: Creating Blocker ---")
        blocker_input = BlockerCreate(
            task_id=test_task.id,
            title="Database Connection Pool Starvation",
            description="High concurrency operations causing pool lockouts.",
            severity="CRITICAL",
            delay_impact_days=2,
            root_cause="Improper session closing in async queue worker",
            resolution_plan="Increase max pool size and add try/finally session closing"
        )

        created_blocker = service.create_blocker(blocker_input, test_user)
        print(f"Created Blocker ID: {created_blocker.id}")
        print(f"Title: {created_blocker.title}")
        print(f"Severity: {created_blocker.severity}")
        print(f"Status: {created_blocker.status}")
        print(f"Created by: {created_blocker.created_by}")

        assert created_blocker.status == "OPEN", f"Expected OPEN, got {created_blocker.status}"
        assert created_blocker.severity == "CRITICAL", f"Expected CRITICAL, got {created_blocker.severity}"

        # Verify task status transitioned to BLOCKED
        db.refresh(test_task)
        print(f"Task status after blocker creation: {test_task.status}")
        assert test_task.status == "BLOCKED", f"Expected task status BLOCKED, got {test_task.status}"
        print("[PASS] Test 1: Blocker created and task status transitioned to BLOCKED.")

        # 3. Test Blocker Metrics
        print("\n--- Test 2: Blocker Metrics Telemetry ---")
        metrics = service.get_blocker_metrics()
        print(f"Total Blockers: {metrics.total_blockers}")
        print(f"Open Blockers: {metrics.open_blockers}")
        print(f"Critical Blockers: {metrics.critical_blockers}")
        print(f"Overdue Blockers: {metrics.overdue_blockers}")
        print(f"Department counts: {[(d.department_name, d.blocker_count) for d in metrics.blockers_by_department]}")

        assert metrics.total_blockers >= 1, "Expected total blockers >= 1"
        assert metrics.open_blockers >= 1, "Expected open blockers >= 1"
        assert metrics.critical_blockers >= 1, "Expected critical blockers >= 1"
        print("[PASS] Test 2: Blocker metrics calculated correctly.")

        # 4. Test AI Blocker Prediction (Sufficient Data)
        print("\n--- Test 3: AI Blocker Risk Prediction ---")
        prediction = service.predict_task_blockers(test_task.id)
        print(f"AI Prediction for {test_task.task_code}:")
        print(f"  Risk Score: {prediction['risk_score']} ({round(prediction['risk_score'] * 100)}%)")
        print(f"  Risk Level: {prediction['risk_level']}")
        print(f"  Contributing Factors: {prediction['contributing_factors']}")
        print(f"  Recommendation: {prediction['recommendation']}")
        print(f"  Data Status: {prediction['data_status']}")

        assert prediction['risk_score'] >= 0.0, "Risk score must be valid float"
        assert prediction['risk_level'] in ["LOW", "MEDIUM", "HIGH", "CRITICAL"], "Valid risk level required"
        assert len(prediction['contributing_factors']) > 0, "Contributing factors required"
        assert len(prediction['recommendation']) > 0, "Recommendation required"

        # Verify stored in separate table
        db_preds = db.query(BlockerPrediction).filter(BlockerPrediction.task_id == test_task.id).all()
        assert len(db_preds) >= 1, "Expected prediction to be persisted in ai_blocker_predictions table"
        print(f"  Verified isolated persistence: {len(db_preds)} prediction record(s) in ai_blocker_predictions table.")
        print("[PASS] Test 3: AI prediction returns structured risk, factors, recommendation and persists separately.")

        # 5. Test Insufficient Historical Data Handling
        print("\n--- Test 4: Insufficient Data Handling ---")
        insufficient_pred = ai_engine.predict_blocker_risk({"id": 1, "title": "Sparse task"}, historical_task_count=1)
        print(f"Sparse Data Result: {insufficient_pred['recommendation']}")
        assert insufficient_pred["data_status"] == "INSUFFICIENT_DATA"
        assert insufficient_pred["recommendation"] == "Insufficient data for reliable prediction."
        print("[PASS] Test 4: Insufficient data properly displays 'Insufficient data for reliable prediction.' without hallucination.")

        # 6. Test Blocker Resolution
        print("\n--- Test 5: Resolving Blocker ---")
        resolution_notes = "Increased PostgreSQL pool max_overflow to 20 and optimized async database worker connections."
        resolved_blocker = service.resolve_blocker(created_blocker.id, resolution_notes, test_user)

        print(f"Blocker ID {resolved_blocker.id} status: {resolved_blocker.status}")
        print(f"Resolution notes: {resolved_blocker.resolution_notes}")
        print(f"Resolved by: {resolved_blocker.resolved_by}")
        print(f"Resolved at: {resolved_blocker.resolved_at}")

        assert resolved_blocker.status == "RESOLVED"
        assert resolved_blocker.resolution_notes == resolution_notes
        assert resolved_blocker.resolved_by is not None
        assert resolved_blocker.resolved_at is not None

        # Verify task status unblocked
        db.refresh(test_task)
        print(f"Task status after all blockers resolved: {test_task.status}")
        assert test_task.status != "BLOCKED", f"Expected task status not BLOCKED, got {test_task.status}"
        print("[PASS] Test 5: Blocker resolved and task status unblocked.")

        print("\n========================================================")
        print("ALL STREAMAGE.AI BLOCKER TESTS PASSED SUCCESSFULLY! [OK]")
        print("========================================================")

    finally:
        db.close()

if __name__ == "__main__":
    run_tests()
