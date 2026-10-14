from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.models.models import (
    Organization, Department, User, Project, Task, Blocker, SOP, Notification,
    SLAPolicy, AIRecommendationRecord, AIConfiguration, AuditLog
)

def seed_db():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    try:
        if db.query(User).count() > 0:
            print("Database already contains data. Skipping initial seeding.")
            return

        print("Seeding Streamage.ai database with Enterprise COE operational dataset...")
        now = datetime.now(timezone.utc)

        # 1. Organization & Governance Defaults
        org = Organization(
            name="Streamage Enterprise COE",
            slug="streamage-coe",
            timezone="UTC",
            working_hours={"start": "09:00", "end": "18:00", "days": ["Mon", "Tue", "Wed", "Thu", "Fri"]},
            business_calendar={"holidays": ["2026-01-01", "2026-12-25"], "quarter_end_dates": ["2026-03-31", "2026-06-30", "2026-09-30", "2026-12-31"]},
            sla_defaults={"critical_hours": 12, "high_hours": 24, "medium_hours": 48, "low_hours": 96},
            notification_defaults={"email_on_breach": True, "slack_on_blocker": True, "digest_frequency": "daily"},
            security_policies={"mfa_required": False, "session_timeout_minutes": 120, "password_expiry_days": 90}
        )
        db.add(org)

        # 2. Departments
        coe_dept = Department(name="COE Operations", code="COE", description="Center of Excellence Operations, SLA Control & Governance", sla_target_hours=24.0)
        eng_dept = Department(name="Software Engineering", code="ENG", description="Product Engineering, Core Services & Platform Architecture", sla_target_hours=36.0)
        pm_dept = Department(name="Product Management", code="PM", description="Product Strategy, Roadmaps & User Research", sla_target_hours=48.0)
        qa_dept = Department(name="Quality Assurance", code="QA", description="Test Automation, Regression & Quality Control", sla_target_hours=24.0)
        ops_dept = Department(name="DevOps & Cloud Ops", code="OPS", description="Cloud Reliability, Infrastructure & Security", sla_target_hours=12.0)
        cs_dept = Department(name="Customer Success", code="CS", description="Enterprise Client Support & SLA Delivery", sla_target_hours=18.0)

        db.add_all([coe_dept, eng_dept, pm_dept, qa_dept, ops_dept, cs_dept])
        db.commit()

        for d in [coe_dept, eng_dept, pm_dept, qa_dept, ops_dept, cs_dept]:
            db.refresh(d)

        # 3. Users across all 4 Role Personas
        password_hash = get_password_hash("password123")

        # Role 1: Admin / COE Command Center
        admin_user = User(
            employee_code="EMP-001",
            full_name="Alexandra Vance",
            email="admin@streamage.ai",
            password_hash=password_hash,
            role="Admin / COE",
            department_id=coe_dept.id,
            title="VP of Operational Excellence & COE",
            capacity_hours=40.0,
            skills=["COE Governance", "SLA Optimization", "Resource Allocation", "Root Cause Analysis"],
            availability_status="Available"
        )
        # Role 2: Department Heads
        head_eng = User(
            employee_code="EMP-002",
            full_name="Marcus Sterling",
            email="head.eng@streamage.ai",
            password_hash=password_hash,
            role="Department Head",
            department_id=eng_dept.id,
            title="Director of Software Engineering",
            capacity_hours=40.0,
            skills=["System Architecture", "Python", "React", "Team Leadership"],
            availability_status="Available"
        )
        head_ops = User(
            employee_code="EMP-003",
            full_name="Elena Rostova",
            email="head.ops@streamage.ai",
            password_hash=password_hash,
            role="Department Head",
            department_id=ops_dept.id,
            title="Head of Cloud Infrastructure & SRE",
            capacity_hours=40.0,
            skills=["Kubernetes", "AWS", "Incident Management", "Terraform"],
            availability_status="Available"
        )
        # Role 3: Team Members
        team_dev = User(
            employee_code="EMP-004",
            full_name="Jonathan Chen",
            email="dev.john@streamage.ai",
            password_hash=password_hash,
            role="Team Member",
            department_id=eng_dept.id,
            title="Senior Staff Engineer",
            capacity_hours=38.0,
            skills=["Python", "FastAPI", "PostgreSQL", "System Optimization"],
            availability_status="Overloaded"
        )
        team_ops = User(
            employee_code="EMP-005",
            full_name="Sarah Jenkins",
            email="ops.sarah@streamage.ai",
            password_hash=password_hash,
            role="Team Member",
            department_id=ops_dept.id,
            title="Lead Site Reliability Engineer",
            capacity_hours=40.0,
            skills=["CI/CD", "Docker", "Monitoring", "Incident Triage"],
            availability_status="Available"
        )
        team_qa = User(
            employee_code="EMP-006",
            full_name="David Kim",
            email="qa.david@streamage.ai",
            password_hash=password_hash,
            role="Team Member",
            department_id=qa_dept.id,
            title="Senior QA Automation Specialist",
            capacity_hours=40.0,
            skills=["Playwright", "Cypress", "Performance Testing", "API Testing"],
            availability_status="Available"
        )
        team_cs = User(
            employee_code="EMP-007",
            full_name="Maya Lin",
            email="cs.maya@streamage.ai",
            password_hash=password_hash,
            role="Team Member",
            department_id=cs_dept.id,
            title="Enterprise Escalation Manager",
            capacity_hours=40.0,
            skills=["Client SLA Management", "Escalation Triage", "Customer Success"],
            availability_status="Available"
        )
        # Role 4: Viewer / Leadership
        viewer_leadership = User(
            employee_code="EMP-008",
            full_name="Michael Thornton",
            email="analyst.mike@streamage.ai",
            password_hash=password_hash,
            role="Viewer / Leadership",
            department_id=coe_dept.id,
            title="Executive Operational Analyst",
            capacity_hours=40.0,
            skills=["Executive Briefings", "Strategic Analysis", "KPI Reporting"],
            availability_status="Available"
        )

        db.add_all([admin_user, head_eng, head_ops, team_dev, team_ops, team_qa, team_cs, viewer_leadership])
        db.commit()

        # Link Department Heads
        coe_dept.head_id = admin_user.id
        eng_dept.head_id = head_eng.id
        ops_dept.head_id = head_ops.id
        qa_dept.head_id = team_qa.id
        cs_dept.head_id = team_cs.id
        db.commit()

        # 4. Strategic Projects
        p1 = Project(
            name="Q3 AI Automation Rollout",
            key="AI-AUTO",
            description="Deploy intelligent task triage, blocker forecasting, and automated routing across engineering.",
            department_id=eng_dept.id,
            owner_id=head_eng.id,
            status="Active",
            progress=68.0,
            health_score=84.0,
            risk_level="MEDIUM",
            target_date=now + timedelta(days=45),
            milestones=[
                {"id": "m1", "title": "Pipeline Architecture", "target_date": "2026-09-10", "completed": True},
                {"id": "m2", "title": "Model Validation Gate", "target_date": "2026-09-25", "completed": False},
                {"id": "m3", "title": "Production Deployment", "target_date": "2026-10-15", "completed": False}
            ]
        )
        p2 = Project(
            name="Enterprise SLA Optimization",
            key="SLA-OPT",
            description="Streamline cross-functional blocker turnaround and establish sub-12h resolution SLA.",
            department_id=ops_dept.id,
            owner_id=head_ops.id,
            status="At Risk",
            progress=45.0,
            health_score=62.0,
            risk_level="HIGH",
            target_date=now + timedelta(days=20),
            milestones=[
                {"id": "m1", "title": "Notification Integration", "target_date": "2026-09-01", "completed": True},
                {"id": "m2", "title": "Escalation Policy Rollout", "target_date": "2026-09-18", "completed": False}
            ]
        )
        p3 = Project(
            name="COE Process Modernization",
            key="COE-MOD",
            description="Standardize SOPs, continuous optimization recommendations, and executive analytics cockpit.",
            department_id=coe_dept.id,
            owner_id=admin_user.id,
            status="Active",
            progress=88.0,
            health_score=94.0,
            risk_level="LOW",
            target_date=now + timedelta(days=15),
            milestones=[
                {"id": "m1", "title": "SOP Standard Matrix", "target_date": "2026-08-15", "completed": True},
                {"id": "m2", "title": "Executive Radar Dashboard", "target_date": "2026-09-05", "completed": True}
            ]
        )

        db.add_all([p1, p2, p3])
        db.commit()

        # 5. SOPs
        sop1 = SOP(
            title="Cross-Department Incident Escalation Playbook",
            department_id=coe_dept.id,
            category="Incident Management",
            content="Standard Operating Procedure for handling SLA breaches and operational blockers. Requires 15-minute response for Critical severity blockers.",
            version="2.1",
            steps=[
                {"step": 1, "title": "Identify & Mark Blocker", "description": "Click 'Report Blocker' in Streamage.ai with category, impact, and expected delay."},
                {"step": 2, "title": "Automated Notification Triage", "description": "System alerts Department Head and auto-sets task status to BLOCKED."},
                {"step": 3, "title": "Root Cause & Mitigation Plan", "description": "Assigned resolution owner documents technical root cause and mitigation path within 2 hours."},
                {"step": 4, "title": "Resolution Verification & Unblocking", "description": "Resolve blocker with resolution notes; system automatically restores task status to In Progress."}
            ],
            inputs=["Blocker title", "Detailed technical symptoms", "Affected upstream/downstream task codes"],
            outputs=["Resolved blocker record", "Updated audit trail", "Restored task execution flow"],
            common_mistakes=["Delaying blocker reporting until next day standup", "Omitting root cause explanation", "Resolving without resolution notes"]
        )
        sop2 = SOP(
            title="AI Task Allocation & Workload Balancing SOP",
            department_id=eng_dept.id,
            category="Resource Allocation",
            content="Guidelines for assigning and rebalancing tasks based on team member capacity indicators and skill tags.",
            version="1.0",
            steps=[
                {"step": 1, "title": "Review Workload Heatmap", "description": "Inspect department utilization %; flag employees exceeding 100% capacity."},
                {"step": 2, "title": "Evaluate AI Rebalance Recommendations", "description": "Examine suggested task shifts and projected before/after utilization percentages."},
                {"step": 3, "title": "Human Confirmation Gate", "description": "Review and approve task reassignments to ensure skill alignment."},
                {"step": 4, "title": "Automated Notification & Audit", "description": "System dispatches reassignment notifications to involved engineers and logs audit events."}
            ],
            inputs=["Team capacity hours", "Active task estimated hours", "Employee skill tags"],
            outputs=["Balanced department utilization (<95%)", "Rebalanced task assignments", "Capacity planning log"],
            common_mistakes=["Reassigning critical path tasks without recipient verification", "Ignoring skill compatibility"]
        )
        db.add_all([sop1, sop2])
        db.commit()

        # 6. Tasks with Checklist, Dependencies, and Operational Scores
        t1 = Task(
            task_code="TSK-1001",
            title="Deploy Neural Blocker Prediction Pipeline",
            description="Implement backend background worker for real-time risk assessment on active project tasks.",
            project_id=p1.id,
            department_id=eng_dept.id,
            assignee_id=team_dev.id,
            reporter_id=admin_user.id,
            sop_id=sop1.id,
            priority="Critical",
            status="In Progress",
            risk_level="HIGH",
            operational_score=94.5,
            sla_due_date=now + timedelta(days=2),
            estimated_hours=24.0,
            actual_hours=14.0,
            checklist=[
                {"id": "chk-1", "title": "Verify Redis connection pool", "completed": True},
                {"id": "chk-2", "title": "Benchmark LLM fallback latency", "completed": True},
                {"id": "chk-3", "title": "Execute end-to-end integration tests", "completed": False}
            ],
            ai_priority_score=94.5,
            ai_risk_assessment="[High Risk] Critical SLA target in 48h. Direct dependency on upstream model gateway.",
            ai_recommended_priority="L1",
            ai_confidence=0.94,
            ai_reasoning="Critical deliverable with downstream dependencies and active high-severity infrastructure blocker.",
            ai_factors=["Critical SLA proximity (<48h)", "Downstream milestone dependency", "Infrastructure gateway latency"],
            tags=["AI", "Prediction", "Backend"]
        )

        t2 = Task(
            task_code="TSK-1002",
            title="Configure SLA Expiry Alert Notifications",
            description="Setup automated follow-up reminders for tasks approaching 80% SLA elapsed time.",
            project_id=p2.id,
            department_id=ops_dept.id,
            assignee_id=team_ops.id,
            reporter_id=head_ops.id,
            sop_id=sop1.id,
            priority="High",
            status="Blocked",
            risk_level="CRITICAL",
            operational_score=88.0,
            sla_due_date=now + timedelta(hours=18),
            estimated_hours=12.0,
            actual_hours=8.0,
            checklist=[
                {"id": "chk-1", "title": "Draft email notification templates", "completed": True},
                {"id": "chk-2", "title": "Resolve SMTP rate throttle blocker", "completed": False}
            ],
            ai_priority_score=88.0,
            ai_risk_assessment="[Critical Risk] Blocked task approaching SLA breach in <18 hours.",
            ai_recommended_priority="L1",
            ai_confidence=0.91,
            ai_reasoning="Immediate escalation required due to active critical blocker on SLA alert path.",
            ai_factors=["Active Critical Blocker", "SLA expiring in <18h", "Cross-department visibility impact"],
            tags=["SLA", "Notifications", "Blocked"]
        )

        t3 = Task(
            task_code="TSK-1003",
            title="Executive COE Operations KPI Dashboard",
            description="Build interactive Recharts analytics view for executive leadership tracking throughput and compliance.",
            project_id=p3.id,
            department_id=coe_dept.id,
            assignee_id=admin_user.id,
            reporter_id=admin_user.id,
            sop_id=sop2.id,
            priority="Medium",
            status="In Review",
            risk_level="LOW",
            operational_score=62.0,
            sla_due_date=now + timedelta(days=4),
            estimated_hours=18.0,
            actual_hours=16.0,
            checklist=[
                {"id": "chk-1", "title": "Implement KPI stat cards", "completed": True},
                {"id": "chk-2", "title": "Integrate Operational Health meter", "completed": True},
                {"id": "chk-3", "title": "Review with executive analysts", "completed": False}
            ],
            ai_priority_score=62.0,
            ai_risk_assessment="[Low Risk] Execution proceeding smoothly towards scheduled review.",
            ai_recommended_priority="L2",
            ai_confidence=0.86,
            tags=["Dashboard", "Analytics", "Executive"]
        )

        t4 = Task(
            task_code="TSK-1004",
            title="Automate Weekly PDF & CSV Operational Reporting",
            description="Generate ReportLab PDF executive summaries and master task export endpoints.",
            project_id=p3.id,
            department_id=eng_dept.id,
            assignee_id=team_dev.id,
            reporter_id=head_eng.id,
            priority="High",
            status="Completed",
            risk_level="LOW",
            operational_score=45.0,
            sla_due_date=now - timedelta(days=1),
            estimated_hours=16.0,
            actual_hours=15.5,
            checklist=[
                {"id": "chk-1", "title": "Configure PDF table formatting", "completed": True},
                {"id": "chk-2", "title": "Add CSV export stream", "completed": True}
            ],
            ai_priority_score=45.0,
            ai_risk_assessment="[Low Risk] Successfully completed within SLA boundaries.",
            tags=["Reporting", "PDF", "Export"]
        )

        t5 = Task(
            task_code="TSK-1005",
            title="Optimize SOP for Cross-Department Incident Triage",
            description="Apply AI SOP recommendations to update operational escalation protocols.",
            project_id=p1.id,
            department_id=coe_dept.id,
            assignee_id=viewer_leadership.id,
            reporter_id=admin_user.id,
            priority="Low",
            status="To Do",
            risk_level="LOW",
            operational_score=38.0,
            sla_due_date=now + timedelta(days=6),
            estimated_hours=8.0,
            actual_hours=0.0,
            checklist=[
                {"id": "chk-1", "title": "Review draft SOP revisions", "completed": False}
            ],
            ai_priority_score=38.0,
            ai_risk_assessment="[Low Risk] Normal queue scheduling.",
            tags=["SOP", "Governance"]
        )

        db.add_all([t1, t2, t3, t4, t5])
        db.commit()

        # Update dependencies
        t1.dependency_ids = [t2.id]
        t3.dependency_ids = [t4.id]
        db.commit()

        # 7. Blockers
        b1 = Blocker(
            task_id=t2.id,
            reporter_id=team_ops.id,
            owner_id=head_ops.id,
            title="SMTP Notification API Auth Throttle",
            description="Notification mail server credentials rate-limited under heavy load.",
            category="Technical",
            impact="CRITICAL",
            severity="CRITICAL",
            status="OPEN",
            escalation_level="Department Head",
            expected_delay_hours=18.0,
            delay_impact_days=1,
            created_by=f"{team_ops.full_name} ({team_ops.employee_code})",
            root_cause="Missing connection pooling and exponential backoff retry in background mail queue.",
            resolution_plan="Deploy asynchronous Redis queue client with token bucket rate-limiter.",
            mitigation_strategy="Route critical SLA breach alerts via fallback webhook while SMTP is optimized.",
            created_at=now - timedelta(days=1)
        )
        b2 = Blocker(
            task_id=t1.id,
            reporter_id=team_dev.id,
            owner_id=head_eng.id,
            title="Upstream Model Gateway Latency Spike",
            description="LLM endpoint response times intermittently exceeding 12s causing task queue timeouts.",
            category="Technical",
            impact="HIGH",
            severity="HIGH",
            status="IN_PROGRESS",
            escalation_level="COE",
            expected_delay_hours=24.0,
            delay_impact_days=1,
            created_by=f"{team_dev.full_name} ({team_dev.employee_code})",
            root_cause="Gateway proxy connection pool exhaustion under concurrent inference load.",
            resolution_plan="Scale inference replica count and implement client-side timeout fallback cache.",
            mitigation_strategy="Activate deterministic rules fallback engine during peak latency windows.",
            created_at=now - timedelta(hours=14)
        )
        b3 = Blocker(
            task_id=t4.id,
            reporter_id=team_dev.id,
            owner_id=team_dev.id,
            title="PDF Canvas Font Rendering Dependency Missing",
            description="Linux worker container lacked Liberation Sans font binaries for ReportLab table exports.",
            category="Technical",
            impact="MEDIUM",
            severity="MEDIUM",
            status="RESOLVED",
            created_by=f"{team_dev.full_name} ({team_dev.employee_code})",
            root_cause="Dockerfile base image minimal footprint omitted system font packs.",
            resolution="Added font packages to base container and validated PDF generation pipeline.",
            resolution_notes="Added font packages to base container and validated PDF generation pipeline.",
            resolved_by=f"{admin_user.full_name} ({admin_user.employee_code})",
            resolved_at=now - timedelta(hours=6),
            delay_impact_days=1,
            created_at=now - timedelta(days=3)
        )
        db.add_all([b1, b2, b3])
        db.commit()

        # 8. SLA Policies & AI Configuration
        p_crit = SLAPolicy(
            name="Critical Enterprise Deliverable SLA",
            department_id=eng_dept.id,
            priority="Critical",
            target_hours=12.0,
            warning_threshold_pct=75.0,
            escalation_path=["Team Member", "Department Head", "COE", "Executive"],
            is_active=True
        )
        p_high = SLAPolicy(
            name="Standard High Priority SLA",
            department_id=None,
            priority="High",
            target_hours=24.0,
            warning_threshold_pct=80.0,
            escalation_path=["Team Member", "Department Head", "COE"],
            is_active=True
        )
        db.add_all([p_crit, p_high])

        ai_config = AIConfiguration(
            is_enabled=True,
            model_name="gpt-4o",
            confidence_threshold=75.0,
            auto_priority_reordering=False,
            auto_workload_reassignment=False,
            fallback_engine="deterministic-rules-engine",
            notification_policy="all-high-confidence"
        )
        db.add(ai_config)

        # 9. AI Recommendation Records for Transparency
        ai_rec1 = AIRecommendationRecord(
            recommendation_id="REC-AI-1001",
            type="WORKLOAD_BALANCING",
            target_entity_type="User",
            target_entity_id=team_dev.id,
            title=f"Rebalance 2 tasks from {team_dev.full_name} to underutilized engineer",
            recommendation=f"Move 12h of medium-priority work to reduce {team_dev.full_name}'s projected utilization from 118% to 88%.",
            confidence=92.5,
            factors=["Assigned hours exceed weekly threshold (45h/38h)", "Recipient has 16h available capacity", "Matching skill tags (FastAPI, Python)"],
            model="streamage-coe-gpt4o-v1",
            prompt_version="v2.4",
            status="PENDING",
            is_fallback=False
        )
        ai_rec2 = AIRecommendationRecord(
            recommendation_id="REC-AI-1002",
            type="SOP_OPTIMIZATION",
            target_entity_type="SOP",
            target_entity_id=sop1.id,
            title="Automate 15-Minute Blocker Escalation Protocol",
            recommendation="Mandate automated Department Head paging when critical blockers remain unassigned >15 minutes.",
            confidence=95.0,
            factors=["2 critical blockers logged in past 7 days", "Average notification lag was 4.2 hours", "Potential SLA breach prevention"],
            model="streamage-coe-gpt4o-v1",
            prompt_version="v2.4",
            status="ACCEPTED",
            reviewed_by=f"{admin_user.full_name} ({admin_user.employee_code})",
            reviewed_at=now - timedelta(days=1),
            review_notes="Approved and incorporated into SOP v2.1.",
            is_fallback=False
        )
        db.add_all([ai_rec1, ai_rec2])

        # 10. Audit Logs
        audit1 = AuditLog(
            user_id=admin_user.id,
            action="SYSTEM_INITIALIZE",
            entity_type="Organization",
            entity_id=org.id,
            severity="INFO",
            details="Streamage Enterprise COE operations platform initialized with live operational telemetry."
        )
        audit2 = AuditLog(
            user_id=team_ops.id,
            action="BLOCKER_CREATED",
            entity_type="Blocker",
            entity_id=b1.id,
            severity="CRITICAL",
            details=f"{team_ops.full_name} logged CRITICAL blocker '{b1.title}' on task {t2.task_code}."
        )
        db.add_all([audit1, audit2])

        # 11. Notifications
        n1 = Notification(
            user_id=admin_user.id,
            title="Streamage.ai COE Command Center Operational",
            message="Your enterprise workspace is active with live SLA telemetry, workload capacity forecasting, and AI optimization.",
            category="System",
            priority="Informational",
            type="system",
            link_url="/app/dashboard"
        )
        n2 = Notification(
            user_id=head_ops.id,
            title=f"Blocker Escalation: Task {t2.task_code}",
            message=f"Critical blocker '{b1.title}' requires immediate triage in your department.",
            category="Blocker",
            priority="Critical",
            type="blocker",
            link_url="/app/blockers"
        )
        db.add_all([n1, n2])

        db.commit()
        print("Enterprise COE initial database seeding completed successfully!")

    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
