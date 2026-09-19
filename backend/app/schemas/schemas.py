from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr, Field

# --- Base Entity Read Schemas ---
class DepartmentRead(BaseModel):
    id: int
    name: str
    code: str
    description: Optional[str] = None
    head_id: Optional[int] = None
    sla_target_hours: Optional[float] = 48.0
    escalation_rule: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True

class UserRead(BaseModel):
    id: int
    employee_code: str
    full_name: str
    email: EmailStr
    role: str
    department_id: Optional[int] = None
    department: Optional[DepartmentRead] = None
    title: Optional[str] = None
    capacity_hours: Optional[float] = 40.0
    skills: List[str] = []
    availability_status: Optional[str] = "Available"
    timezone: Optional[str] = "UTC"
    is_active: bool
    avatar_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# --- Organization Schemas ---
class OrganizationRead(BaseModel):
    id: int
    name: str
    slug: str
    logo_url: Optional[str] = None
    timezone: str
    working_hours: Dict[str, Any]
    business_calendar: Dict[str, Any]
    sla_defaults: Dict[str, Any]
    notification_defaults: Dict[str, Any]
    security_policies: Dict[str, Any]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class OrganizationUpdate(BaseModel):
    name: Optional[str] = None
    logo_url: Optional[str] = None
    timezone: Optional[str] = None
    working_hours: Optional[Dict[str, Any]] = None
    business_calendar: Optional[Dict[str, Any]] = None
    sla_defaults: Optional[Dict[str, Any]] = None
    notification_defaults: Optional[Dict[str, Any]] = None
    security_policies: Optional[Dict[str, Any]] = None

# --- Auth Schemas ---
class Token(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    token_type: str = "bearer"
    user: UserRead

    class Config:
        from_attributes = True

class TokenData(BaseModel):
    user_id: Optional[str] = None

class LoginRequest(BaseModel):
    identifier: Optional[str] = None # Can be Work Email or Employee ID
    email: Optional[str] = None
    password: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class UserCreate(BaseModel):
    employee_code: Optional[str] = None
    full_name: str
    email: EmailStr
    password: str
    department_id: Optional[int] = None
    role: Optional[str] = "Team Member"
    title: Optional[str] = "Team Member"
    capacity_hours: Optional[float] = 40.0
    skills: Optional[List[str]] = []

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    title: Optional[str] = None
    department_id: Optional[int] = None
    role: Optional[str] = None
    capacity_hours: Optional[float] = None
    skills: Optional[List[str]] = None
    availability_status: Optional[str] = None
    timezone: Optional[str] = None
    is_active: Optional[bool] = None

# --- Department Schemas ---
class DepartmentCreate(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    head_id: Optional[int] = None
    sla_target_hours: Optional[float] = 48.0
    escalation_rule: Optional[Dict[str, Any]] = None

class DepartmentUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    head_id: Optional[int] = None
    sla_target_hours: Optional[float] = None
    escalation_rule: Optional[Dict[str, Any]] = None

class DepartmentBlockerCount(BaseModel):
    department_id: int
    department_name: str
    department_code: Optional[str] = None
    blocker_count: int

# --- Project Schemas ---
class ProjectCreate(BaseModel):
    name: str
    key: str
    description: Optional[str] = None
    department_id: int
    owner_id: Optional[int] = None
    target_date: Optional[datetime] = None
    milestones: Optional[List[Dict[str, Any]]] = []
    dependency_project_ids: Optional[List[int]] = []

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    owner_id: Optional[int] = None
    status: Optional[str] = None
    target_date: Optional[datetime] = None
    progress: Optional[float] = None
    health_score: Optional[float] = None
    risk_level: Optional[str] = None
    milestones: Optional[List[Dict[str, Any]]] = None
    dependency_project_ids: Optional[List[int]] = None

class ProjectRead(BaseModel):
    id: int
    name: str
    key: str
    description: Optional[str] = None
    department_id: int
    department: Optional[DepartmentRead] = None
    owner_id: Optional[int] = None
    owner: Optional[UserRead] = None
    status: str
    target_date: Optional[datetime] = None
    progress: float
    health_score: float = 100.0
    risk_level: str = "LOW"
    milestones: List[Dict[str, Any]] = []
    dependency_project_ids: List[int] = []
    created_at: datetime

    class Config:
        from_attributes = True

# --- Task Schemas ---
class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    project_id: Optional[int] = None
    department_id: int
    assignee_id: Optional[int] = None
    priority: str = "Medium"
    status: str = "To Do"
    sla_due_date: Optional[datetime] = None
    estimated_hours: float = 0.0
    sop_id: Optional[int] = None
    checklist: Optional[List[Dict[str, Any]]] = []
    tags: List[str] = []
    dependency_ids: List[int] = []

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    project_id: Optional[int] = None
    department_id: Optional[int] = None
    assignee_id: Optional[int] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    risk_level: Optional[str] = None
    operational_score: Optional[float] = None
    sla_due_date: Optional[datetime] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    sop_id: Optional[int] = None
    checklist: Optional[List[Dict[str, Any]]] = None
    tags: Optional[List[str]] = None
    dependency_ids: Optional[List[int]] = None

class TaskStatusPatch(BaseModel):
    status: str
    comment: Optional[str] = None

class TaskAssignPatch(BaseModel):
    assignee_id: Optional[int] = None

class TaskPriorityPatch(BaseModel):
    priority: str

class TaskChecklistPatch(BaseModel):
    checklist: List[Dict[str, Any]]

class AIPriorityRecommendationResponse(BaseModel):
    recommended_priority: str
    confidence: float
    reasoning: str
    factors: List[str] = []
    model_version: str = "streamage-coe-gpt4o-v1"

    model_config = {"protected_namespaces": ()}

class TaskRead(BaseModel):
    id: int
    task_code: str
    title: str
    description: Optional[str] = None
    project_id: Optional[int] = None
    project: Optional[ProjectRead] = None
    department_id: int
    department: Optional[DepartmentRead] = None
    assignee_id: Optional[int] = None
    assignee: Optional[UserRead] = None
    reporter_id: int
    reporter: Optional[UserRead] = None
    sop_id: Optional[int] = None
    priority: str
    status: str
    risk_level: str = "LOW"
    operational_score: float = 50.0
    sla_due_date: Optional[datetime] = None
    estimated_hours: float
    actual_hours: float
    checklist: List[Dict[str, Any]] = []
    activity_log: List[Dict[str, Any]] = []
    ai_priority_score: float
    ai_risk_assessment: Optional[str] = None
    ai_recommended_priority: Optional[str] = None
    ai_confidence: Optional[float] = None
    ai_reasoning: Optional[str] = None
    ai_factors: List[str] = []
    ai_model_version: Optional[str] = None
    ai_recommendation_created_at: Optional[datetime] = None
    ai_approved_by: Optional[str] = None
    ai_approved_at: Optional[datetime] = None
    ai_approval_status: str = "NONE"
    tags: List[str] = []
    dependency_ids: List[int] = []
    created_at: datetime
    updated_at: datetime

    model_config = {"protected_namespaces": (), "from_attributes": True}

# --- Task Comment Schemas ---
class TaskCommentCreate(BaseModel):
    content: str

class TaskCommentRead(BaseModel):
    id: int
    task_id: int
    user_id: int
    user: Optional[UserRead] = None
    content: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class AIFollowUpItem(BaseModel):
    id: str
    task_id: int
    task_code: str
    task_title: str
    assignee_name: str
    assignee_email: str
    due_date: Optional[str] = None
    progress: float
    urgency: str
    reason: str
    suggested_message: str

# --- Blocker Schemas ---
class BlockerCreate(BaseModel):
    task_id: int
    title: str
    description: Optional[str] = None
    category: str = "Technical"
    impact: str = "HIGH"
    severity: str = "HIGH"
    owner_id: Optional[int] = None
    root_cause: Optional[str] = None
    resolution_plan: Optional[str] = None
    expected_delay_hours: float = 24.0
    delay_impact_days: int = 1
    mitigation_strategy: Optional[str] = None

class BlockerUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    impact: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[str] = None
    owner_id: Optional[int] = None
    escalation_level: Optional[str] = None
    expected_delay_hours: Optional[float] = None
    root_cause: Optional[str] = None
    resolution_plan: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolution: Optional[str] = None
    delay_impact_days: Optional[int] = None
    mitigation_strategy: Optional[str] = None

class BlockerResolve(BaseModel):
    resolution: Optional[str] = None
    resolution_notes: Optional[str] = None

class BlockerRead(BaseModel):
    id: int
    task_id: int
    task: Optional[TaskRead] = None
    reporter_id: int
    reporter: Optional[UserRead] = None
    owner_id: Optional[int] = None
    owner: Optional[UserRead] = None
    title: str
    description: Optional[str] = None
    category: str = "Technical"
    impact: str = "HIGH"
    severity: str
    status: str
    escalation_level: str = "Team Member"
    expected_delay_hours: float = 24.0
    mitigation_strategy: Optional[str] = None
    root_cause: Optional[str] = None
    resolution_plan: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolution: Optional[str] = None
    created_by: Optional[str] = None
    resolved_by: Optional[str] = None
    delay_impact_days: int
    created_at: datetime
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class BlockerMetricsResponse(BaseModel):
    total_blockers: int
    open_blockers: int
    critical_blockers: int
    overdue_blockers: int
    blockers_by_department: List[Any] = []
    recurring_patterns: List[Dict[str, Any]] = []
    average_resolution_hours: float = 0.0

class AIBlockerPredictionResult(BaseModel):
    task_id: int
    risk_score: float = 0.0
    risk_level: str = "LOW"
    contributing_factors: List[str] = []
    recommendation: str = ""
    data_status: str = "RELIABLE"
    created_at: Optional[datetime] = None
    task_title: Optional[str] = ""
    predicted_delay_probability: Optional[float] = 0.0
    recommended_mitigation: Optional[str] = ""
    reasons: List[str] = []

    model_config = {"protected_namespaces": ()}

# --- SOP Schemas ---
class SOPCreate(BaseModel):
    title: str
    department_id: int
    category: str = "Operations"
    content: str
    version: str = "1.0"
    steps: Optional[List[Dict[str, Any]]] = []
    inputs: Optional[List[str]] = []
    outputs: Optional[List[str]] = []
    common_mistakes: Optional[List[str]] = []

class SOPUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    content: Optional[str] = None
    version: Optional[str] = None
    steps: Optional[List[Dict[str, Any]]] = None
    inputs: Optional[List[str]] = None
    outputs: Optional[List[str]] = None
    common_mistakes: Optional[List[str]] = None
    review_date: Optional[datetime] = None

class SOPRead(BaseModel):
    id: int
    title: str
    department_id: int
    department: Optional[DepartmentRead] = None
    category: str
    content: str
    version: str
    steps: List[Dict[str, Any]] = []
    inputs: List[str] = []
    outputs: List[str] = []
    common_mistakes: List[str] = []
    review_date: Optional[datetime] = None
    change_history: List[Dict[str, Any]] = []
    ai_optimizations: Optional[str] = None
    last_optimized_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# --- SLA & Escalation Schemas ---
class SLAPolicyCreate(BaseModel):
    name: str
    department_id: Optional[int] = None
    priority: str = "High"
    target_hours: float = 24.0
    warning_threshold_pct: float = 75.0
    escalation_path: Optional[List[str]] = ["Team Member", "Department Head", "COE", "Executive"]

class SLAPolicyUpdate(BaseModel):
    name: Optional[str] = None
    department_id: Optional[int] = None
    priority: Optional[str] = None
    target_hours: Optional[float] = None
    warning_threshold_pct: Optional[float] = None
    escalation_path: Optional[List[str]] = None
    is_active: Optional[bool] = None

class SLAPolicyRead(BaseModel):
    id: int
    name: str
    department_id: Optional[int] = None
    department: Optional[DepartmentRead] = None
    priority: str
    target_hours: float
    warning_threshold_pct: float
    escalation_path: List[str] = []
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

# --- AI Recommendation & Explainability Schemas ---
class AIRecommendationRecordRead(BaseModel):
    id: int
    recommendation_id: str
    type: str
    target_entity_type: str
    target_entity_id: Optional[int] = None
    title: str
    recommendation: str
    confidence: float
    factors: List[str] = []
    model: str
    prompt_version: str
    status: str
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    review_notes: Optional[str] = None
    outcome: Optional[str] = None
    is_fallback: bool
    created_at: datetime

    class Config:
        from_attributes = True

class AIRecommendationActionRequest(BaseModel):
    action: str
    review_notes: Optional[str] = None

class AIConfigurationRead(BaseModel):
    id: int
    is_enabled: bool
    model_name: str
    confidence_threshold: float
    auto_priority_reordering: bool
    auto_workload_reassignment: bool
    fallback_engine: str
    notification_policy: str
    updated_at: datetime

    model_config = {"protected_namespaces": (), "from_attributes": True}

class AIConfigurationUpdate(BaseModel):
    is_enabled: Optional[bool] = None
    model_name: Optional[str] = None
    confidence_threshold: Optional[float] = None
    auto_priority_reordering: Optional[bool] = None
    auto_workload_reassignment: Optional[bool] = None
    fallback_engine: Optional[str] = None
    notification_policy: Optional[str] = None

    model_config = {"protected_namespaces": ()}

# --- Audit Schemas ---
class AuditLogRead(BaseModel):
    id: int
    user_id: Optional[int] = None
    user: Optional[UserRead] = None
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    severity: str = "INFO"
    ip_address: Optional[str] = None
    previous_value: Optional[Dict[str, Any]] = None
    new_value: Optional[Dict[str, Any]] = None
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# --- Notifications ---
class NotificationRead(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    category: str = "Task"
    priority: str = "Informational"
    type: str
    is_read: bool
    link_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# --- Analytics, Legacy Dashboard & Reporting Schemas ---
class KPIMetrics(BaseModel):
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    blocked_tasks: int
    overdue_tasks: int
    sla_compliance_rate: float
    avg_resolution_hours: float
    active_blockers_count: int
    high_risk_tasks_count: int
    departmental_throughput: List[dict]
    workload_distribution: List[dict]
    blocker_turnaround_days: float

class AIPrioritiseRequest(BaseModel):
    task_id: Optional[int] = None

class UserWorkload(BaseModel):
    user_id: int
    full_name: str
    employee_code: str
    department_id: Optional[int] = None
    role: str
    active_task_count: int
    total_estimated_hours: float
    workload_percentage: float

    class Config:
        from_attributes = True

class DashboardScopeInfo(BaseModel):
    role: str
    scope_type: str
    scope_label: str
    department_id: Optional[int] = None
    department_name: Optional[str] = None
    user_id: Optional[int] = None
    user_name: Optional[str] = None

class DashboardPriorityDistributionItem(BaseModel):
    priority: str
    count: int
    percentage: float
    color: str

class DashboardRecentActivityItem(BaseModel):
    id: str
    type: str
    title: str
    description: str
    timestamp: datetime
    badge: Optional[str] = None
    variant: Optional[str] = "blue"
    task_id: Optional[int] = None
    task_code: Optional[str] = None

class DashboardOverviewResponse(BaseModel):
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    overdue_tasks: int
    blocked_tasks: int
    completion_percentage: float
    active_blockers_count: int
    priority_distribution: List[DashboardPriorityDistributionItem] = []
    recent_activity: List[DashboardRecentActivityItem] = []
    scope: DashboardScopeInfo

class DashboardOverdueTaskItem(BaseModel):
    id: int
    task_code: str
    title: str
    priority: str
    status: str
    sla_due_date: datetime
    days_overdue: float
    department_name: Optional[str] = None
    assignee_name: Optional[str] = None

class DashboardTasksResponse(BaseModel):
    total: int
    by_status: dict
    by_priority: dict
    overdue_tasks: List[DashboardOverdueTaskItem] = []
    high_risk_tasks_count: int

class DashboardDepartmentMetric(BaseModel):
    department_id: int
    department_name: str
    department_code: str
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    blocked_tasks: int
    completion_rate: float
    active_blockers: int
    sla_compliance_rate: float

class DashboardProjectMetric(BaseModel):
    project_id: int
    name: str
    key: str
    status: str
    progress: float
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    blocked_tasks: int
    health_status: str
    target_date: Optional[datetime] = None
    department_name: Optional[str] = None

class DashboardTopBlockerItem(BaseModel):
    id: int
    title: str
    severity: str
    status: str
    task_id: int
    task_code: Optional[str] = None
    task_title: Optional[str] = None
    department_name: Optional[str] = None
    created_at: datetime
    delay_impact_days: int
    created_by: Optional[str] = None

class DashboardBlockersResponse(BaseModel):
    total_blockers: int
    open_blockers: int
    critical_blockers: int
    overdue_blockers: int
    by_severity: dict
    by_department: List[dict] = []
    top_active_blockers: List[DashboardTopBlockerItem] = []

class DashboardTrendItem(BaseModel):
    date: str
    day_name: str
    created_tasks: int
    completed_tasks: int
    blocked_tasks: int
    completion_rate: float

# --- Continuous SOP Optimization Schemas ---
class SOPPatternItem(BaseModel):
    id: str
    name: str
    category: str
    description: str
    frequency: int
    impact_level: str

class SOPRecurringIssueItem(BaseModel):
    id: str
    category: str
    frequency: int
    description: str
    affected_department: Optional[str] = None
    average_delay_days: float

class SOPSuggestedChangeItem(BaseModel):
    id: str
    sop_id: Optional[int] = None
    sop_title: str
    section: str
    current_text: str
    proposed_text: str
    rationale: str

class SOPOptimizationRecommendationRead(BaseModel):
    id: int
    sop_id: Optional[int] = None
    department_id: Optional[int] = None
    title: str
    problem_observed: str
    evidence: str
    suggested_improvement: str
    expected_benefit: str
    confidence: str
    source_period: str
    status: str
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    review_notes: Optional[str] = None
    created_at: datetime
    department_name: Optional[str] = None
    sop_title: Optional[str] = None

    class Config:
        from_attributes = True

class SOPOptimizationAnalysisResult(BaseModel):
    insights: List[str] = []
    patterns: List[Any] = []
    recurring_issues: List[Any] = []
    recommendations: List[SOPOptimizationRecommendationRead] = []
    suggested_sop_changes: List[Any] = []
    confidence: str
    data_period: str
    data_status: str

class SOPRecommendationReviewRequest(BaseModel):
    action: str
    review_notes: Optional[str] = None

# --- Saved View Schemas ---
class SavedViewCreate(BaseModel):
    name: str
    entity_type: str = "tasks"
    filters: Optional[Dict[str, Any]] = {}
    sort_by: Optional[str] = "sla_due_date"
    view_mode: Optional[str] = "table"
    is_default: Optional[bool] = False

class SavedViewRead(BaseModel):
    id: int
    user_id: int
    name: str
    entity_type: str
    filters: Dict[str, Any] = {}
    sort_by: str
    view_mode: str
    is_default: bool
    created_at: datetime

    class Config:
        from_attributes = True

# --- Operational Intelligence & Executive Schemas ---
class OperationalHealthContributor(BaseModel):
    category: str
    impact: str
    score_delta: float
    description: str
    action_target_url: Optional[str] = None

class OperationalHealthResponse(BaseModel):
    overall_health_score: float
    previous_score: float
    trend: str
    status_label: str
    sla_performance_pct: float
    blocker_impact_rate: float
    task_completion_pct: float
    dependency_health_pct: float
    workload_balance_pct: float
    positive_contributors: List[OperationalHealthContributor] = []
    negative_contributors: List[OperationalHealthContributor] = []
    primary_risks: List[str] = []

class COEExecutiveOverviewResponse(BaseModel):
    health: OperationalHealthResponse
    active_tasks: int
    critical_tasks: int
    sla_at_risk: int
    sla_breached: int
    active_blockers: int
    critical_blockers: int
    cross_department_dependencies: int
    workload_imbalance_count: int
    sop_optimization_opportunities: int
    departments_summary: List[Dict[str, Any]] = []
    projects_summary: List[Dict[str, Any]] = []

class WorkloadEmployeeCapacity(BaseModel):
    user_id: int
    employee_code: str
    full_name: str
    department_name: str
    role: str
    capacity_hours: float
    assigned_hours: float
    utilization_pct: float
    status: str
    active_task_count: int
    overdue_task_count: int
    blocker_count: int
    skills: List[str] = []

class WorkloadRebalanceRecommendation(BaseModel):
    id: str
    title: str
    description: str
    from_user_id: int
    from_user_name: str
    to_user_id: int
    to_user_name: str
    task_ids: List[int]
    task_titles: List[str]
    from_utilization_before: float
    from_utilization_after: float
    to_utilization_before: float
    to_utilization_after: float
    confidence: float
    reasoning: str

class CapacityPlanningResponse(BaseModel):
    total_workforce: int
    overloaded_count: int
    underutilized_count: int
    average_utilization_pct: float
    employees: List[WorkloadEmployeeCapacity] = []
    recommendations: List[WorkloadRebalanceRecommendation] = []

class RebalanceExecuteRequest(BaseModel):
    task_ids: List[int]
    to_user_id: int
    reason: Optional[str] = "AI Workload Rebalance Executed"

class DependencyNode(BaseModel):
    id: str
    label: str
    type: str
    status: str
    priority: Optional[str] = None
    sla_status: Optional[str] = "HEALTHY"
    owner_name: Optional[str] = None
    department_name: Optional[str] = None

class DependencyEdge(BaseModel):
    source: str
    target: str
    type: str
    is_critical_path: bool = False
    delay_risk_hours: float = 0.0

class DependencyGraphResponse(BaseModel):
    nodes: List[DependencyNode] = []
    edges: List[DependencyEdge] = []
    blocked_chains_count: int
    critical_path_tasks: List[str] = []
    cross_department_bottlenecks: List[Dict[str, Any]] = []

class RiskItem(BaseModel):
    id: str
    category: str
    level: str
    title: str
    description: str
    evidence: str
    entity_type: str
    entity_id: Optional[int] = None
    impact_score: float
    recommended_action: str

class RiskRadarMatrixResponse(BaseModel):
    total_risks: int
    critical_count: int
    high_count: int
    medium_count: int
    low_count: int
    risks_by_category: Dict[str, List[RiskItem]] = {}
    items: List[RiskItem] = []

class AIExecutiveBriefResponse(BaseModel):
    generated_at: datetime
    summary: str
    what_is_going_well: List[str] = []
    what_needs_attention: List[str] = []
    biggest_operational_risks: List[str] = []
    departments_requiring_intervention: List[str] = []
    projects_at_risk: List[str] = []
    recommended_executive_actions: List[str] = []
    confidence: float
    model_version: str

    model_config = {"protected_namespaces": ()}

class GlobalSearchResultItem(BaseModel):
    id: int
    type: str
    title: str
    subtitle: Optional[str] = None
    badge: Optional[str] = None
    url: str

class GlobalSearchResponse(BaseModel):
    query: str
    total_results: int
    results: List[GlobalSearchResultItem] = []

# --- Personal Team Member Schemas ---
class TeamMemberTodayFocus(BaseModel):
    top_task: Optional[TaskRead] = None
    focus_recommendation: str
    due_today_count: int
    blocked_task_count: int
    sla_critical_count: int
    active_tasks: List[TaskRead] = []

class PersonalPerformanceStats(BaseModel):
    tasks_completed_month: int
    avg_completion_days: float
    sla_compliance_pct: float
    blockers_reported: int
    blockers_resolved_helped: int
    current_workload_hours: float
    capacity_hours: float
    weekly_trend: List[Dict[str, Any]] = []

# --- Checklist Schemas ---
class ChecklistItemCreate(BaseModel):
    title: str
    task_id: Optional[int] = None
    project_id: Optional[int] = None
    position: Optional[int] = 0

class ChecklistItemUpdate(BaseModel):
    title: Optional[str] = None
    completed: Optional[bool] = None
    position: Optional[int] = None
    task_id: Optional[int] = None
    project_id: Optional[int] = None

class ChecklistItemLinkTask(BaseModel):
    task_id: int

class ChecklistItemConvertToTask(BaseModel):
    project_id: Optional[int] = None
    department_id: Optional[int] = None
    priority: Optional[str] = "Medium"
    assignee_id: Optional[int] = None
    sla_due_date: Optional[datetime] = None
    description: Optional[str] = None
    estimated_hours: Optional[float] = 4.0

class ChecklistItemRead(BaseModel):
    id: int
    user_id: int
    title: str
    completed: bool
    task_id: Optional[int] = None
    project_id: Optional[int] = None
    position: int = 0
    created_at: datetime
    updated_at: datetime
    task: Optional[TaskRead] = None
    project: Optional[ProjectRead] = None

    class Config:
        from_attributes = True
