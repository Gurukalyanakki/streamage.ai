export type UserRole = 'Admin / COE' | 'Department Head' | 'Team Member' | 'Viewer / Leadership';

export interface Department {
  id: number;
  name: string;
  code: string;
  description?: string;
  head_id?: number;
  sla_target_hours?: number;
  escalation_rule?: Record<string, any>;
  created_at: string;
}

export interface User {
  id: number;
  employee_code: string;
  full_name: string;
  email: string;
  role: UserRole;
  department_id?: number;
  department?: Department;
  title?: string;
  capacity_hours?: number;
  skills?: string[];
  availability_status?: string;
  timezone?: string;
  is_active: boolean;
  avatar_url?: string;
  created_at: string;
}

export interface Organization {
  id: number;
  name: string;
  slug: string;
  logo_url?: string;
  timezone: string;
  working_hours: Record<string, any>;
  business_calendar: Record<string, any>;
  sla_defaults: Record<string, any>;
  notification_defaults: Record<string, any>;
  security_policies: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  name: string;
  key: string;
  description?: string;
  department_id: number;
  department?: Department;
  owner_id?: number;
  owner?: User;
  status: 'Active' | 'Planning' | 'At Risk' | 'Completed' | 'On Hold';
  target_date?: string;
  progress: number;
  health_score?: number;
  risk_level?: string;
  milestones?: { id?: string; title: string; target_date?: string; completed: boolean }[];
  dependency_project_ids?: number[];
  created_at: string;
}

export type TaskPriority = 'Critical' | 'High' | 'Medium' | 'Low' | 'L1' | 'L2' | 'L3';
export type TaskStatus = 'BACKLOG' | 'NOT_STARTED' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE' | 'Backlog' | 'To Do' | 'In Progress' | 'In Review' | 'Completed' | 'Blocked';

export interface UserWorkload {
  user_id: number;
  full_name: string;
  employee_code: string;
  department_id?: number;
  role: UserRole;
  active_task_count: number;
  total_estimated_hours: number;
  workload_percentage: number;
}

export interface TaskChecklistItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskCreateInput {
  title: string;
  description?: string;
  project_id?: number;
  department_id: number;
  assignee_id?: number;
  priority?: string;
  status?: string;
  sla_due_date?: string;
  estimated_hours?: number;
  sop_id?: number;
  checklist?: TaskChecklistItem[];
  tags?: string[];
  dependency_ids?: number[];
  comments?: string;
}

export interface TaskUpdateInput {
  title?: string;
  description?: string;
  project_id?: number;
  department_id?: number;
  assignee_id?: number;
  priority?: string;
  status?: string;
  sla_due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  sop_id?: number;
  checklist?: TaskChecklistItem[];
  tags?: string[];
  dependency_ids?: number[];
}

export interface Task {
  id: number;
  task_code: string;
  title: string;
  description?: string;
  project_id?: number;
  project?: Project;
  department_id: number;
  department?: Department;
  assignee_id?: number;
  assignee?: User;
  reporter_id: number;
  reporter?: User;
  sop_id?: number;
  priority: TaskPriority;
  status: TaskStatus;
  risk_level?: string;
  operational_score?: number;
  sla_due_date?: string;
  estimated_hours: number;
  actual_hours: number;
  checklist?: TaskChecklistItem[];
  activity_log?: { timestamp: string; actor: string; action: string }[];
  ai_priority_score: number;
  ai_risk_assessment?: string;
  ai_recommended_priority?: string;
  ai_confidence?: number;
  ai_reasoning?: string;
  ai_factors?: string[];
  ai_model_version?: string;
  ai_recommendation_created_at?: string;
  ai_approved_by?: string;
  ai_approved_at?: string;
  ai_approval_status?: string;
  tags: string[];
  dependency_ids: number[];
  blockers?: Blocker[];
  created_at: string;
  updated_at: string;
}

export type BlockerSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'Low' | 'Medium' | 'High' | 'Critical';
export type BlockerStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'Active' | 'Investigating' | 'Mitigated' | 'Resolved';

export interface Blocker {
  id: number;
  task_id: number;
  task?: Task;
  reporter_id?: number;
  reporter?: User;
  owner_id?: number;
  owner?: User;
  title: string;
  description?: string;
  category?: string;
  impact?: string;
  severity: BlockerSeverity;
  status: BlockerStatus;
  escalation_level?: string;
  expected_delay_hours?: number;
  mitigation_strategy?: string;
  root_cause?: string;
  resolution_plan?: string;
  resolution_notes?: string;
  resolution?: string;
  created_by?: string;
  resolved_by?: string;
  delay_impact_days: number;
  created_at: string;
  resolved_at?: string;
}

export interface DepartmentBlockerCount {
  department_id: number;
  department_name: string;
  department_code?: string;
  blocker_count: number;
}

export interface BlockerMetricsResponse {
  total_blockers: number;
  open_blockers: number;
  critical_blockers: number;
  overdue_blockers: number;
  blockers_by_department: DepartmentBlockerCount[];
  recurring_patterns?: { category: string; frequency: number; percentage: number; insight: string }[];
  average_resolution_hours?: number;
}

export interface AIBlockerPredictionResult {
  task_id: number;
  task_title?: string;
  risk_score: number;
  risk_level: string;
  contributing_factors: string[];
  recommendation: string;
  data_status: 'RELIABLE' | 'INSUFFICIENT_DATA' | string;
  created_at?: string;
  predicted_delay_probability?: number;
  recommended_mitigation?: string;
  reasons?: string[];
}

export interface DashboardScopeInfo {
  role: string;
  scope_type: 'ORGANIZATION' | 'DEPARTMENT' | 'PERSONAL' | 'VIEWER';
  scope_label: string;
  department_id?: number;
  department_name?: string;
  user_id?: number;
  user_name?: string;
}

export interface DashboardPriorityDistributionItem {
  priority: string;
  count: number;
  percentage: number;
  color: string;
}

export interface DashboardRecentActivityItem {
  id: string;
  type: string;
  title: string;
  description: string;
  timestamp: string;
  badge?: string;
  variant?: 'blue' | 'emerald' | 'rose' | 'amber' | 'purple' | 'zinc';
  task_id?: number;
  task_code?: string;
}

export interface DashboardOverviewResponse {
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  overdue_tasks: number;
  blocked_tasks: number;
  completion_percentage: number;
  active_blockers_count: number;
  priority_distribution: DashboardPriorityDistributionItem[];
  recent_activity: DashboardRecentActivityItem[];
  scope: DashboardScopeInfo;
}

export interface DashboardOverdueTaskItem {
  id: number;
  task_code: string;
  title: string;
  priority: string;
  status: string;
  sla_due_date: string;
  days_overdue: number;
  department_name?: string;
  assignee_name?: string;
}

export interface DashboardTasksResponse {
  total: number;
  by_status: Record<string, number>;
  by_priority: Record<string, number>;
  overdue_tasks: DashboardOverdueTaskItem[];
  high_risk_tasks_count: number;
}

export interface DashboardDepartmentMetric {
  department_id: number;
  department_name: string;
  department_code: string;
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  blocked_tasks: number;
  completion_rate: number;
  active_blockers: number;
  sla_compliance_rate: number;
}

export interface DashboardProjectMetric {
  project_id: number;
  name: string;
  key: string;
  status: string;
  progress: number;
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  blocked_tasks: number;
  health_status: 'ON_TRACK' | 'AT_RISK' | 'CRITICAL';
  target_date?: string;
  department_name?: string;
}

export interface DashboardTopBlockerItem {
  id: number;
  title: string;
  severity: string;
  status: string;
  task_id: number;
  task_code?: string;
  task_title?: string;
  department_name?: string;
  created_at: string;
  delay_impact_days: number;
  created_by?: string;
}

export interface DashboardBlockersResponse {
  total_blockers: number;
  open_blockers: number;
  critical_blockers: number;
  overdue_blockers: number;
  by_severity: Record<string, number>;
  by_department: { department: string; count: number }[];
  top_active_blockers: DashboardTopBlockerItem[];
}

export interface DashboardTrendItem {
  date: string;
  day_name: string;
  created_tasks: number;
  completed_tasks: number;
  blocked_tasks: number;
  completion_rate: number;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  title: string;
  message: string;
  category?: string;
  priority?: 'Informational' | 'Warning' | 'High' | 'Critical' | string;
  type: 'task' | 'blocker' | 'sla' | 'followup' | 'system' | string;
  is_read: boolean;
  link_url?: string;
  created_at: string;
}

export interface SOPStep {
  step: number;
  title: string;
  description: string;
}

export interface SOP {
  id: number;
  title: string;
  department_id: number;
  department?: Department;
  category: string;
  content: string;
  version: string;
  steps?: SOPStep[];
  inputs?: string[];
  outputs?: string[];
  common_mistakes?: string[];
  review_date?: string;
  change_history?: { version: string; author: string; date: string; summary: string }[];
  ai_optimizations?: string;
  last_optimized_at?: string;
  created_at: string;
  updated_at: string;
}

export interface SLAPolicy {
  id: number;
  name: string;
  department_id?: number;
  department?: Department;
  priority: string;
  target_hours: number;
  warning_threshold_pct: number;
  escalation_path: string[];
  is_active: boolean;
  created_at: string;
}

export interface AIRecommendationRecord {
  id: number;
  recommendation_id: string;
  type: string;
  target_entity_type: string;
  target_entity_id?: number;
  title: string;
  recommendation: string;
  confidence: number;
  factors: string[];
  model: string;
  prompt_version: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'APPLIED' | string;
  reviewed_by?: string;
  reviewed_at?: string;
  review_notes?: string;
  outcome?: string;
  is_fallback: boolean;
  created_at: string;
}

export interface AIConfiguration {
  id: number;
  is_enabled: boolean;
  model_name: string;
  confidence_threshold: number;
  auto_priority_reordering: boolean;
  auto_workload_reassignment: boolean;
  fallback_engine: string;
  notification_policy: string;
  updated_at: string;
}

export interface AuditLog {
  id: number;
  user_id?: number;
  user?: User;
  action: string;
  entity_type: string;
  entity_id?: number;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | string;
  ip_address?: string;
  previous_value?: Record<string, any>;
  new_value?: Record<string, any>;
  details?: string;
  created_at: string;
}

export interface OperationalHealthContributor {
  category: string;
  impact: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  score_delta: number;
  description: string;
  action_target_url?: string;
}

export interface OperationalHealthResponse {
  overall_health_score: number;
  previous_score: number;
  trend: 'IMPROVING' | 'STABLE' | 'DEGRADING';
  status_label: 'OPTIMAL' | 'MODERATE RISK' | 'CRITICAL ATTENTION' | string;
  sla_performance_pct: number;
  blocker_impact_rate: number;
  task_completion_pct: number;
  dependency_health_pct: number;
  workload_balance_pct: number;
  positive_contributors: OperationalHealthContributor[];
  negative_contributors: OperationalHealthContributor[];
  primary_risks: string[];
}

export interface COEExecutiveOverviewResponse {
  health: OperationalHealthResponse;
  active_tasks: number;
  critical_tasks: number;
  sla_at_risk: number;
  sla_breached: number;
  active_blockers: number;
  critical_blockers: number;
  cross_department_dependencies: number;
  workload_imbalance_count: number;
  sop_optimization_opportunities: number;
  departments_summary: {
    department_id: number;
    name: string;
    code: string;
    health_score: number;
    status_label: string;
    active_tasks: number;
    open_blockers: number;
    employee_count: number;
  }[];
  projects_summary: {
    project_id: number;
    name: string;
    key: string;
    status: string;
    progress: number;
    health_score: number;
    risk_level: string;
    task_count: number;
  }[];
}

export interface WorkloadEmployeeCapacity {
  user_id: number;
  employee_code: string;
  full_name: string;
  department_name: string;
  role: UserRole;
  capacity_hours: number;
  assigned_hours: number;
  utilization_pct: number;
  status: 'OVERLOADED' | 'OPTIMAL' | 'UNDERUTILIZED';
  active_task_count: number;
  overdue_task_count: number;
  blocker_count: number;
  skills: string[];
}

export interface WorkloadRebalanceRecommendation {
  id: string;
  title: string;
  description: string;
  from_user_id: number;
  from_user_name: string;
  to_user_id: number;
  to_user_name: string;
  task_ids: number[];
  task_titles: string[];
  from_utilization_before: number;
  from_utilization_after: number;
  to_utilization_before: number;
  to_utilization_after: number;
  confidence: number;
  reasoning: string;
}

export interface CapacityPlanningResponse {
  total_workforce: number;
  overloaded_count: number;
  underutilized_count: number;
  average_utilization_pct: number;
  employees: WorkloadEmployeeCapacity[];
  recommendations: WorkloadRebalanceRecommendation[];
}

export interface DependencyNode {
  id: string;
  label: string;
  type: 'task' | 'project' | 'department' | string;
  status: string;
  priority?: string;
  sla_status?: 'HEALTHY' | 'AT_RISK' | 'BREACHED' | string;
  owner_name?: string;
  department_name?: string;
}

export interface DependencyEdge {
  source: string;
  target: string;
  type: 'blocks' | 'depends_on' | 'cross_department' | string;
  is_critical_path: boolean;
  delay_risk_hours: number;
}

export interface DependencyGraphResponse {
  nodes: DependencyNode[];
  edges: DependencyEdge[];
  blocked_chains_count: number;
  critical_path_tasks: string[];
  cross_department_bottlenecks: {
    upstream_task: string;
    upstream_dept: string;
    downstream_task: string;
    downstream_dept: string;
    risk_impact: string;
  }[];
}

export interface RiskItem {
  id: string;
  category: 'SLA' | 'Project' | 'Department' | 'Dependency' | 'Blocker' | 'Capacity' | string;
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | string;
  title: string;
  description: string;
  evidence: string;
  entity_type: string;
  entity_id?: number;
  impact_score: number;
  recommended_action: string;
}

export interface RiskRadarMatrixResponse {
  total_risks: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  risks_by_category: Record<string, RiskItem[]>;
  items: RiskItem[];
}

export interface AIExecutiveBriefResponse {
  generated_at: string;
  summary: string;
  what_is_going_well: string[];
  what_needs_attention: string[];
  biggest_operational_risks: string[];
  departments_requiring_intervention: string[];
  projects_at_risk: string[];
  recommended_executive_actions: string[];
  confidence: number;
  model_version: string;
}

export interface GlobalSearchResultItem {
  id: number;
  type: 'task' | 'project' | 'blocker' | 'sop' | 'user' | 'department';
  title: string;
  subtitle?: string;
  badge?: string;
  url: string;
}

export interface GlobalSearchResponse {
  query: string;
  total_results: number;
  results: GlobalSearchResultItem[];
}

export interface TeamMemberTodayFocus {
  top_task?: Task;
  focus_recommendation: string;
  due_today_count: number;
  blocked_task_count: number;
  sla_critical_count: number;
  active_tasks: Task[];
}

export interface PersonalPerformanceStats {
  tasks_completed_month: number;
  avg_completion_days: number;
  sla_compliance_pct: number;
  blockers_reported: number;
  blockers_resolved_helped: number;
  current_workload_hours: number;
  capacity_hours: number;
  weekly_trend: { day: string; completed: number; hours: number }[];
}

export interface SOPOptimizationRecommendation {
  id: number;
  sop_id?: number;
  department_id?: number;
  title: string;
  problem_observed: string;
  evidence: string;
  suggested_improvement: string;
  expected_benefit: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW' | string;
  source_period: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'IMPLEMENTED' | string;
  reviewed_by?: string;
  reviewed_at?: string;
  review_notes?: string;
  created_at: string;
  department_name?: string;
  sop_title?: string;
}

export interface SOPPatternItem {
  id: string;
  name: string;
  category: string;
  description: string;
  frequency: number;
  impact_level: 'HIGH' | 'MEDIUM' | 'LOW' | string;
}

export interface SOPRecurringIssueItem {
  id: string;
  category: string;
  frequency: number;
  description: string;
  affected_department?: string;
  average_delay_days: number;
}

export interface SOPSuggestedChangeItem {
  id: string;
  sop_id?: number;
  sop_title: string;
  section: string;
  current_text: string;
  proposed_text: string;
  rationale: string;
}

export interface SOPOptimizationAnalysisResult {
  insights: string[];
  patterns: SOPPatternItem[];
  recurring_issues: SOPRecurringIssueItem[];
  recommendations: SOPOptimizationRecommendation[];
  suggested_sop_changes: SOPSuggestedChangeItem[];
  confidence: string;
  data_period: string;
  data_status: 'RELIABLE' | 'INSUFFICIENT_DATA' | string;
}

export interface KPIMetrics {
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  blocked_tasks: number;
  overdue_tasks: number;
  sla_compliance_rate: number;
  avg_resolution_hours: number;
  active_blockers_count: number;
  high_risk_tasks_count: number;
  departmental_throughput: {
    department: string;
    code: string;
    total: number;
    completed: number;
    completion_rate: number;
  }[];
  workload_distribution: {
    user_id: number;
    name: string;
    task_count: number;
    total_hours: number;
  }[];
  blocker_turnaround_days: number;
}

export interface TaskComment {
  id: number;
  task_id: number;
  user_id: number;
  user?: User;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface AIFollowUpItem {
  id: string;
  task_id: number;
  task_code: string;
  task_title: string;
  assignee_name: string;
  assignee_email: string;
  due_date?: string;
  progress: number;
  urgency: 'URGENT' | 'HIGH' | 'MEDIUM';
  reason: string;
  suggested_message: string;
}

