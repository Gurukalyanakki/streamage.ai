from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, Float, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship

from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class Organization(Base):
    __tablename__ = "organizations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False, default="Streamage Enterprise COE")
    slug = Column(String(100), nullable=False, unique=True, default="streamage-coe")
    logo_url = Column(String(255), nullable=True)
    timezone = Column(String(50), nullable=False, default="UTC")
    working_hours = Column(JSON, default=lambda: {"start": "09:00", "end": "18:00", "days": ["Mon", "Tue", "Wed", "Thu", "Fri"]})
    business_calendar = Column(JSON, default=lambda: {"holidays": [], "quarter_end_dates": []})
    sla_defaults = Column(JSON, default=lambda: {"critical_hours": 12, "high_hours": 24, "medium_hours": 48, "low_hours": 96})
    notification_defaults = Column(JSON, default=lambda: {"email_on_breach": True, "slack_on_blocker": True, "digest_frequency": "daily"})
    security_policies = Column(JSON, default=lambda: {"mfa_required": False, "session_timeout_minutes": 120, "password_expiry_days": 90})
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    code = Column(String(20), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    head_id = Column(Integer, ForeignKey("users.id", use_alter=True, name="fk_department_head"), nullable=True)
    sla_target_hours = Column(Float, default=48.0)
    escalation_rule = Column(JSON, default=lambda: {"warning_threshold_pct": 75, "tiers": ["Team Member", "Department Head", "COE", "Executive"]})
    created_at = Column(DateTime, default=utc_now)

    employees = relationship("User", foreign_keys="[User.department_id]", back_populates="department")
    tasks = relationship("Task", back_populates="department")
    projects = relationship("Project", back_populates="department")

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    employee_code = Column(String(50), nullable=False, unique=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="Team Member")  # Admin / COE, Department Head, Team Member, Viewer / Leadership
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    title = Column(String(100), nullable=True)
    capacity_hours = Column(Float, default=40.0)
    skills = Column(JSON, default=list)  # ["Python", "FastAPI", "React", "SOP Triage"]
    availability_status = Column(String(50), default="Available")  # Available, Busy, On Leave, Overloaded
    timezone = Column(String(50), default="UTC")
    is_active = Column(Boolean, default=True)
    avatar_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    department = relationship("Department", foreign_keys=[department_id], back_populates="employees")
    assigned_tasks = relationship("Task", foreign_keys="[Task.assignee_id]", back_populates="assignee")
    reported_tasks = relationship("Task", foreign_keys="[Task.reporter_id]", back_populates="reporter")

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    key = Column(String(20), nullable=False, unique=True)
    description = Column(Text, nullable=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    status = Column(String(50), nullable=False, default="Active")  # Active, Planning, At Risk, Completed, On Hold
    target_date = Column(DateTime, nullable=True)
    progress = Column(Float, default=0.0)
    health_score = Column(Float, default=100.0)
    risk_level = Column(String(50), default="LOW")  # LOW, MEDIUM, HIGH, CRITICAL
    milestones = Column(JSON, default=list)  # [{"name": "Phase 1", "due_date": "2026-09-15", "completed": true}]
    dependency_project_ids = Column(JSON, default=list)
    created_at = Column(DateTime, default=utc_now)

    department = relationship("Department", back_populates="projects")
    owner = relationship("User", foreign_keys=[owner_id])
    tasks = relationship("Task", back_populates="project", cascade="all, delete-orphan")

class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    task_code = Column(String(50), nullable=False, unique=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True, index=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False, index=True)
    assignee_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    sop_id = Column(Integer, ForeignKey("sops.id"), nullable=True, index=True)
    priority = Column(String(50), nullable=False, default="Medium", index=True)  # Critical, High, Medium, Low
    status = Column(String(50), nullable=False, default="To Do", index=True)     # Backlog, To Do, In Progress, In Review, Completed, Blocked
    risk_level = Column(String(50), default="LOW", index=True)                   # LOW, MEDIUM, HIGH, CRITICAL
    operational_score = Column(Float, default=50.0)
    sla_due_date = Column(DateTime, nullable=True, index=True)
    estimated_hours = Column(Float, default=0.0)
    actual_hours = Column(Float, default=0.0)
    checklist = Column(JSON, default=list)       # [{"id": "chk-1", "title": "Check logs", "completed": false}]
    activity_log = Column(JSON, default=list)    # [{"timestamp": "...", "actor": "...", "action": "..."}]
    ai_priority_score = Column(Float, default=50.0)
    ai_risk_assessment = Column(Text, nullable=True)
    ai_recommended_priority = Column(String(50), nullable=True)
    ai_confidence = Column(Float, nullable=True)
    ai_reasoning = Column(Text, nullable=True)
    ai_factors = Column(JSON, default=list)
    ai_model_version = Column(String(100), nullable=True, default="streamage-coe-gpt4o-v1")
    ai_recommendation_created_at = Column(DateTime, nullable=True)
    ai_approved_by = Column(String(150), nullable=True)
    ai_approved_at = Column(DateTime, nullable=True)
    ai_approval_status = Column(String(50), nullable=False, default="NONE")
    tags = Column(JSON, default=list)            # List of strings e.g. ["SOP", "Automation"]
    dependency_ids = Column(JSON, default=list)  # List of task IDs
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    project = relationship("Project", back_populates="tasks")
    department = relationship("Department", back_populates="tasks")
    assignee = relationship("User", foreign_keys=[assignee_id], back_populates="assigned_tasks")
    reporter = relationship("User", foreign_keys=[reporter_id], back_populates="reported_tasks")
    sop = relationship("SOP", foreign_keys=[sop_id])
    blockers = relationship("Blocker", back_populates="task", cascade="all, delete-orphan")
    comments = relationship("TaskComment", back_populates="task", cascade="all, delete-orphan")
    checklist_items = relationship("ChecklistItem", back_populates="task", foreign_keys="[ChecklistItem.task_id]")

class ChecklistItem(Base):
    __tablename__ = "checklist_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(300), nullable=False)
    completed = Column(Boolean, default=False, nullable=False, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True, index=True)
    position = Column(Integer, default=0)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    user = relationship("User")
    task = relationship("Task", foreign_keys=[task_id], back_populates="checklist_items")
    project = relationship("Project", foreign_keys=[project_id])

class TaskComment(Base):
    __tablename__ = "task_comments"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    task = relationship("Task", back_populates="comments")
    user = relationship("User")

class Blocker(Base):
    __tablename__ = "blockers"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=False, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=False, default="Technical") # Technical, Vendor, Resource, Dependency, Process
    impact = Column(String(50), nullable=False, default="HIGH")         # CRITICAL, HIGH, MEDIUM, LOW
    severity = Column(String(50), nullable=False, default="HIGH", index=True)  # CRITICAL, HIGH, MEDIUM, LOW
    status = Column(String(50), nullable=False, default="OPEN", index=True)     # OPEN, IN_PROGRESS, RESOLVED
    escalation_level = Column(String(50), default="Team Member")                # Team Member, Department Head, COE, Executive
    expected_delay_hours = Column(Float, default=24.0)
    mitigation_strategy = Column(Text, nullable=True)
    root_cause = Column(Text, nullable=True)
    resolution_plan = Column(Text, nullable=True)
    resolution_notes = Column(Text, nullable=True)
    resolution = Column(Text, nullable=True)
    created_by = Column(String(150), nullable=True)
    resolved_by = Column(String(150), nullable=True)
    delay_impact_days = Column(Integer, default=1)
    created_at = Column(DateTime, default=utc_now)
    resolved_at = Column(DateTime, nullable=True)

    task = relationship("Task", back_populates="blockers")
    reporter = relationship("User", foreign_keys=[reporter_id])
    owner = relationship("User", foreign_keys=[owner_id])

class BlockerPrediction(Base):
    __tablename__ = "ai_blocker_predictions"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=False)
    risk_score = Column(Float, nullable=False, default=0.0)      # e.g. 0.78 for 78%
    risk_level = Column(String(50), nullable=False, default="LOW")  # LOW, MEDIUM, HIGH, CRITICAL
    contributing_factors = Column(JSON, default=list)
    recommendation = Column(Text, nullable=False)
    data_status = Column(String(50), default="RELIABLE")           # RELIABLE, INSUFFICIENT_DATA
    created_at = Column(DateTime, default=utc_now)

    task = relationship("Task")

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True, index=True)
    channel = Column(String(50), nullable=False, default="in-app")  # in-app, email, slack
    category = Column(String(50), nullable=False, default="Task")   # Task, SLA, Blocker, Dependency, Project, AI, SOP, System
    priority = Column(String(50), nullable=False, default="Informational") # Informational, Warning, High, Critical
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), nullable=False, default="system")  # task, blocker, sla, followup, system
    is_read = Column(Boolean, default=False, index=True)
    status = Column(String(50), default="SENT")  # PENDING, SENT, FAILED, CANCELLED
    error = Column(Text, nullable=True)
    scheduled_at = Column(DateTime, nullable=True)
    sent_at = Column(DateTime, nullable=True)
    link_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    user = relationship("User", foreign_keys=[user_id])
    task = relationship("Task", foreign_keys=[task_id])

class SOP(Base):
    __tablename__ = "sops"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)
    category = Column(String(100), nullable=False, default="Operations")
    content = Column(Text, nullable=False)
    version = Column(String(20), default="1.0")
    steps = Column(JSON, default=list)             # [{"step": 1, "title": "...", "description": "..."}]
    inputs = Column(JSON, default=list)            # ["Service credentials", "Incident Ticket ID"]
    outputs = Column(JSON, default=list)           # ["Root cause report", "SLA log update"]
    common_mistakes = Column(JSON, default=list)   # ["Skipping approval gate", "Incomplete log capture"]
    review_date = Column(DateTime, nullable=True)
    change_history = Column(JSON, default=list)    # [{"version": "1.0", "author": "...", "date": "...", "summary": "..."}]
    ai_optimizations = Column(Text, nullable=True)
    last_optimized_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    department = relationship("Department")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    action = Column(String(100), nullable=False, index=True)
    entity_type = Column(String(50), nullable=False, index=True)
    entity_id = Column(Integer, nullable=True, index=True)
    severity = Column(String(50), default="INFO", index=True)  # INFO, WARNING, CRITICAL
    ip_address = Column(String(50), nullable=True)
    previous_value = Column(JSON, nullable=True)
    new_value = Column(JSON, nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now, index=True)

    user = relationship("User")

class SOPOptimizationRecommendation(Base):
    __tablename__ = "sop_optimization_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    sop_id = Column(Integer, ForeignKey("sops.id"), nullable=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    title = Column(String(255), nullable=False)
    problem_observed = Column(Text, nullable=False)
    evidence = Column(Text, nullable=False)
    suggested_improvement = Column(Text, nullable=False)
    expected_benefit = Column(Text, nullable=False)
    confidence = Column(String(20), nullable=False, default="HIGH")  # HIGH, MEDIUM, LOW
    source_period = Column(String(100), nullable=False, default="Past 30 Days")
    status = Column(String(30), nullable=False, default="PENDING")  # PENDING, APPROVED, REJECTED, IMPLEMENTED
    reviewed_by = Column(String(150), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    review_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    sop = relationship("SOP")
    department = relationship("Department")

class SLAPolicy(Base):
    __tablename__ = "sla_policies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    priority = Column(String(50), nullable=False, default="High")  # Critical, High, Medium, Low
    target_hours = Column(Float, nullable=False, default=24.0)
    warning_threshold_pct = Column(Float, default=75.0)
    escalation_path = Column(JSON, default=lambda: ["Team Member", "Department Head", "COE", "Executive"])
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)

    department = relationship("Department")

class AIRecommendationRecord(Base):
    __tablename__ = "ai_recommendation_records"

    id = Column(Integer, primary_key=True, index=True)
    recommendation_id = Column(String(50), nullable=False, unique=True, index=True)
    type = Column(String(50), nullable=False, index=True) # TASK_PRIORITY, BLOCKER_PREDICTION, WORKLOAD_BALANCING, SOP_OPTIMIZATION, SLA_RISK, DEPENDENCY_RISK, EXECUTIVE_BRIEF
    target_entity_type = Column(String(50), nullable=False) # Task, Blocker, SOP, User, Department, Organization
    target_entity_id = Column(Integer, nullable=True)
    title = Column(String(255), nullable=False)
    recommendation = Column(Text, nullable=False)
    confidence = Column(Float, default=85.0)
    factors = Column(JSON, default=list)
    model = Column(String(100), default="streamage-coe-gpt4o-v1")
    prompt_version = Column(String(50), default="v2.4")
    status = Column(String(50), default="PENDING", index=True) # PENDING, ACCEPTED, REJECTED, EXPIRED, APPLIED
    reviewed_by = Column(String(150), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    review_notes = Column(Text, nullable=True)
    outcome = Column(Text, nullable=True)
    is_fallback = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now)

class AIConfiguration(Base):
    __tablename__ = "ai_configurations"

    id = Column(Integer, primary_key=True, index=True)
    is_enabled = Column(Boolean, default=True)
    model_name = Column(String(100), default="gpt-4o")
    confidence_threshold = Column(Float, default=70.0)
    auto_priority_reordering = Column(Boolean, default=False)
    auto_workload_reassignment = Column(Boolean, default=False)
    fallback_engine = Column(String(50), default="deterministic-rules-engine")
    notification_policy = Column(String(50), default="all-high-confidence")
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

class SavedView(Base):
    __tablename__ = "saved_views"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    entity_type = Column(String(50), nullable=False, default="tasks") # tasks, projects, blockers
    filters = Column(JSON, default=dict)
    sort_by = Column(String(50), default="sla_due_date")
    view_mode = Column(String(50), default="table") # table, list, kanban, gantt, calendar
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utc_now)

    user = relationship("User")
