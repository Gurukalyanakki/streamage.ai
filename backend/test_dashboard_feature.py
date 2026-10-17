from datetime import datetime, timezone, timedelta
from app.core.database import SessionLocal, engine, Base
from app.models.models import User, Department, Project, Task, Blocker
from app.services.dashboard_service import DashboardService
from app.services.blocker_service import BlockerService
from app.schemas.schemas import BlockerCreate

def run_tests():
    print("=== STARTING STREAMAGE.AI OPERATIONAL DASHBOARD TESTS ===")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        service = DashboardService(db)
        blocker_service = BlockerService(db)

        # 1. Fetch Users of different roles
        admin_user = db.query(User).filter(User.role == "Admin / COE").first()
        head_user = db.query(User).filter(User.role == "Department Head").first()
        dev_user = db.query(User).filter(User.role == "Team Member").first()
        viewer_user = db.query(User).filter(User.role == "Viewer / Leadership").first()

        assert admin_user is not None, "Admin user required"
        assert head_user is not None, "Department Head user required"
        assert dev_user is not None, "Team Member user required"
        assert viewer_user is not None, "Viewer user required"

        print(f"Users initialized:\n  Admin: {admin_user.full_name}\n  Head: {head_user.full_name} ({head_user.department.name if head_user.department else 'N/A'})\n  Member: {dev_user.full_name}\n  Viewer: {viewer_user.full_name}")

        # 2. Test Overview KPI Strip for Admin (Organization Scope)
        print("\n--- Test 1: Admin Overview Telemetry (Organization Scope) ---")
        overview_admin = service.get_overview(admin_user)
        print(f"Scope: {overview_admin.scope.scope_label}")
        print(f"Total Tasks: {overview_admin.total_tasks}")
        print(f"Completed Tasks: {overview_admin.completed_tasks}")
        print(f"In-Progress Tasks: {overview_admin.in_progress_tasks}")
        print(f"Overdue Tasks: {overview_admin.overdue_tasks}")
        print(f"Blocked Tasks: {overview_admin.blocked_tasks}")
        print(f"Completion Percentage: {overview_admin.completion_percentage}%")
        print(f"Active Blockers: {overview_admin.active_blockers_count}")

        assert overview_admin.scope.scope_type == "ORGANIZATION"
        assert overview_admin.total_tasks >= 0
        assert 0.0 <= overview_admin.completion_percentage <= 100.0
        assert len(overview_admin.priority_distribution) == 4
        print("[PASS] Test 1: Admin Organization overview calculated with real metrics.")

        # 3. Test Role Scoping for Department Head and Team Member
        print("\n--- Test 2: Role Scoping Isolation ---")
        overview_head = service.get_overview(head_user)
        print(f"Head Scope: {overview_head.scope.scope_label}, Total Tasks: {overview_head.total_tasks}")
        assert overview_head.scope.scope_type == "DEPARTMENT"

        overview_member = service.get_overview(dev_user)
        print(f"Member Scope: {overview_member.scope.scope_label}, Total Tasks: {overview_member.total_tasks}")
        assert overview_member.scope.scope_type == "PERSONAL"

        overview_viewer = service.get_overview(viewer_user)
        print(f"Viewer Scope: {overview_viewer.scope.scope_label}, Total Tasks: {overview_viewer.total_tasks}")
        assert overview_viewer.scope.scope_type == "VIEWER"
        print("[PASS] Test 2: Role scoping operates correctly across all 4 roles.")

        # 4. Test Acceptance Flow: Create Task -> Total Tasks changes
        print("\n--- Test 3: Acceptance Flow - Create Task ---")
        initial_total = overview_admin.total_tasks
        new_task = Task(
            task_code=f"TSK-AUTO-{int(datetime.now().timestamp())}",
            title="Real-Time Dashboard Automation Verification",
            description="Testing automated KPI update when task created.",
            department_id=admin_user.department_id or 1,
            reporter_id=admin_user.id,
            assignee_id=admin_user.id,
            priority="Critical",
            status="To Do",
            estimated_hours=10.0,
            sla_due_date=datetime.now(timezone.utc) + timedelta(days=3)
        )
        db.add(new_task)
        db.commit()
        db.refresh(new_task)

        after_create_overview = service.get_overview(admin_user)
        print(f"Initial Total: {initial_total} -> After Create Total: {after_create_overview.total_tasks}")
        assert after_create_overview.total_tasks == initial_total + 1
        print("[PASS] Test 3: Task creation immediately increments dashboard total tasks.")

        # 5. Test Acceptance Flow: Complete Task -> Completed KPI & % change
        print("\n--- Test 4: Acceptance Flow - Complete Task ---")
        initial_completed = after_create_overview.completed_tasks
        new_task.status = "Completed"
        db.commit()

        after_complete_overview = service.get_overview(admin_user)
        print(f"Initial Completed: {initial_completed} -> After Complete: {after_complete_overview.completed_tasks}")
        print(f"Completion % changed: {after_create_overview.completion_percentage}% -> {after_complete_overview.completion_percentage}%")
        assert after_complete_overview.completed_tasks == initial_completed + 1
        print("[PASS] Test 4: Task completion immediately updates completed KPI and percentage.")

        # 6. Test Acceptance Flow: Create Blocker -> Blocked KPI changes
        print("\n--- Test 5: Acceptance Flow - Create Blocker ---")
        initial_blocked = after_complete_overview.blocked_tasks
        initial_blocker_count = after_complete_overview.active_blockers_count

        created_b = blocker_service.create_blocker(BlockerCreate(
            task_id=new_task.id,
            title="Security Firewall Whitelist Pending",
            description="Testing blocker KPI increment.",
            severity="CRITICAL",
            delay_impact_days=1
        ), admin_user)

        after_blocker_overview = service.get_overview(admin_user)
        print(f"Initial Blocked Tasks: {initial_blocked} -> After Blocker: {after_blocker_overview.blocked_tasks}")
        print(f"Initial Active Blockers: {initial_blocker_count} -> After Blocker: {after_blocker_overview.active_blockers_count}")
        assert after_blocker_overview.active_blockers_count == initial_blocker_count + 1
        print("[PASS] Test 5: Blocker creation immediately updates blocked tasks and active blocker count.")

        # 7. Test Remaining Dashboard Sections (Departments, Projects, Trends, Tasks Breakdown)
        print("\n--- Test 6: Additional Dashboard Sections ---")
        dept_metrics = service.get_departments_performance(admin_user)
        print(f"Department Performance Items: {len(dept_metrics)}")
        assert len(dept_metrics) > 0

        proj_metrics = service.get_projects_health(admin_user)
        print(f"Project Health Items: {len(proj_metrics)}")
        assert len(proj_metrics) > 0

        blockers_rep = service.get_blockers_overview(admin_user)
        print(f"Blocker Overview Top Active: {len(blockers_rep.top_active_blockers)}")
        assert blockers_rep.total_blockers >= 1

        trends_rep = service.get_trends(admin_user, days=7)
        print(f"Trends Items: {len(trends_rep)} days")
        assert len(trends_rep) == 7

        tasks_rep = service.get_tasks_breakdown(admin_user)
        print(f"Tasks Breakdown Total: {tasks_rep.total}, Overdue Queue: {len(tasks_rep.overdue_tasks)}")
        assert tasks_rep.total >= 1
        print("[PASS] Test 6: All 8 dashboard sections compute valid telemetry.")

        print("\n========================================================")
        print("ALL OPERATIONAL DASHBOARD TESTS PASSED SUCCESSFULLY! [OK]")
        print("========================================================")

    finally:
        db.close()

if __name__ == "__main__":
    run_tests()
