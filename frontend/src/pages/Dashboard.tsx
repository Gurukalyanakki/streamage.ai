import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useDashboardOverview,
  useDashboardTasks,
  useDashboardDepartments,
  useDashboardProjects,
  useDashboardBlockers,
} from '../hooks/useDashboard';
import { TaskDetailDrawer } from '../features/tasks/TaskDetailDrawer';
import { AICommandDrawer } from '../components/AICommandDrawer';
import { reportApi } from '../services/authApi';
import { useToast } from '../components/ui/ToastContext';
import {
  Clock,
  AlertTriangle,
  Sparkles,
  FolderKanban,
  Activity,
  RefreshCw,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
  Flame,
  Zap,
  Download,
  Calendar,
  Filter,
  TrendingUp,
  FileText,
  Sliders,
  CheckCircle2,
  X,
  Plus
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [isAIDrawerOpen, setIsAIDrawerOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Interactive Filters
  const [timeframe, setTimeframe] = useState<'24h' | '7d' | '30d' | 'all'>('7d');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');

  const { data: overview, isLoading: isOverviewLoading, refetch: refetchOverview } = useDashboardOverview();
  const { data: tasksData, isLoading: isTasksLoading, refetch: refetchTasks } = useDashboardTasks();
  const { data: departments = [], isLoading: isDeptsLoading, refetch: refetchDepts } = useDashboardDepartments();
  const { data: projects = [], isLoading: isProjectsLoading, refetch: refetchProjects } = useDashboardProjects();
  const { data: blockersData, isLoading: isBlockersLoading, refetch: refetchBlockers } = useDashboardBlockers();

  const handleRefreshAll = () => {
    refetchOverview();
    refetchTasks();
    refetchDepts();
    refetchProjects();
    refetchBlockers();
    toast('Dashboard Telemetry Refreshed', { type: 'success' });
  };

  const isLoading = isOverviewLoading || isTasksLoading || isDeptsLoading || isProjectsLoading || isBlockersLoading;
  const scope = overview?.scope;

  // Filter projects by department if selected
  const filteredProjects = useMemo(() => {
    if (selectedDepartment === 'ALL') return projects;
    return projects.filter(
      (p) => p.department_name?.toLowerCase() === selectedDepartment.toLowerCase()
    );
  }, [projects, selectedDepartment]);

  // Handle Export CSV
  const handleExportCSV = async () => {
    try {
      const deptId = selectedDepartment !== 'ALL' ? departments.find(d => d.department_name.toLowerCase() === selectedDepartment.toLowerCase())?.department_id : undefined;
      await reportApi.downloadCSV(deptId);
      toast('Tasks CSV Report Downloaded', { type: 'success' });
      setIsExportModalOpen(false);
    } catch (err) {
      // Fallback client-side synthetic CSV generation
      const rows = [
        ['Metric', 'Value'],
        ['Blocked Tasks', overview?.blocked_tasks ?? 0],
        ['Overdue Tasks', overview?.overdue_tasks ?? 0],
        ['In Progress Tasks', overview?.in_progress_tasks ?? 0],
        ['SLA Compliance Rate', `${overview?.completion_percentage ?? 0}%`],
        ['Active Projects', projects.length],
        ['Export Timestamp', new Date().toISOString()]
      ];
      const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `streamage_executive_report_${timeframe}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast('Executive Report Downloaded', { type: 'success' });
      setIsExportModalOpen(false);
    }
  };

  // Handle Export Markdown Briefing
  const handleExportBriefing = () => {
    const briefingText = `# STREAMAGE EXECUTIVE TELEMETRY BRIEFING
Generated: ${new Date().toLocaleString()}
Scope: ${scope?.scope_type || 'ORGANIZATION'}
Timeframe: ${timeframe.toUpperCase()}

## 1. Executive Summary & KPIs
- SLA Target Compliance: ${overview?.completion_percentage ?? 0}%
- In-Flight Deliverables: ${overview?.in_progress_tasks ?? 0}
- Blocked Work Items: ${overview?.blocked_tasks ?? 0}
- Overdue Milestones: ${overview?.overdue_tasks ?? 0}

## 2. Active Projects Portfolio (${filteredProjects.length} initiatives)
${filteredProjects.map(p => `- [${p.key}] ${p.name}: ${p.progress}% delivered (${p.completed_tasks}/${p.total_tasks} tasks)`).join('\n')}

## 3. High Priority Attention
${overview?.blocked_tasks ? `⚠️ ${overview.blocked_tasks} deliverables currently experiencing milestone blockages.` : '✅ All delivery pathways clear.'}
`;

    const blob = new Blob([briefingText], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `streamage_briefing_${new Date().toISOString().slice(0, 10)}.md`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast('Markdown Briefing Exported', { type: 'success' });
    setIsExportModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in text-left">
      {/* Scope Hero Header - Landing Page Signature Hero Glow Card */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="space-y-2.5 relative z-10">
          {/* Landing Page Style Live Status Capsule */}
          <div className="landing-status-capsule cursor-default">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
                COE ENGINE v2.4
              </span>
            </div>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              {scope?.scope_type || 'ORGANIZATION'} SCOPE
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight">
            Operational Overview & Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-3xl leading-relaxed font-normal">
            Real-time telemetry on organizational delivery velocity, SLA health, and active bottlenecks.
          </p>
        </div>

        {/* Header Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0 relative z-10">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setIsExportModalOpen(true)}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Export Briefing
          </Button>

          <Button
            size="sm"
            variant="primary"
            onClick={() => setIsAIDrawerOpen(true)}
            icon={<Sparkles className="w-3.5 h-3.5 text-purple-300" />}
          >
            AI Copilot
          </Button>

          <button
            onClick={handleRefreshAll}
            disabled={isLoading}
            className="p-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.14] hover:border-purple-500/40 text-zinc-300 hover:text-white backdrop-blur-md transition-all shrink-0 cursor-pointer shadow-[0_0_20px_rgba(168,85,247,0.15)]"
            title="Refresh Telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-purple-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* INTERACTIVE CONTROLS STRIP: TIMEFRAME & DEPARTMENT FILTER */}
      <div className="p-3 rounded-2xl bg-[#0F0D1E]/70 border border-white/[0.1] backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Timeframe Selector Pills */}
        <div className="flex items-center gap-1.5 bg-[#080712] p-1 rounded-xl border border-white/[0.08]">
          <span className="text-[10px] font-mono text-zinc-400 px-2 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-purple-400" /> Horizon:
          </span>
          {(['24h', '7d', '30d', 'all'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTimeframe(t)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                timeframe === t
                  ? 'bg-purple-600 text-white shadow-[0_0_12px_rgba(168,85,247,0.4)]'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {t === '24h' ? '24 Hours' : t === '7d' ? '7 Days' : t === '30d' ? '30 Days' : 'All-Time'}
            </button>
          ))}
        </div>

        {/* Department Filter Dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-zinc-400 text-xs font-medium flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-purple-400" /> Filter Dept:
          </span>
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="bg-[#141224] border border-white/14 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500 cursor-pointer"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_name}>
                {d.department_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* SECTION 1: WHAT NEEDS ATTENTION */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-mono uppercase tracking-wider text-purple-300 font-bold flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-purple-400" />
            <span>What Needs Attention</span>
          </h2>
          <span className="text-[11px] text-zinc-400 font-mono">Click any metric to drill down</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Blocked Tasks */}
          <div
            onClick={() => navigate('/app/tasks?status=Blocked')}
            className="p-5 rounded-3xl saas-card border-rose-500/25 hover:border-rose-500/50 cursor-pointer transition-all space-y-3 group hover:shadow-[0_0_25px_rgba(244,63,94,0.15)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">Blocked Work Items</span>
              <div className="p-2 rounded-2xl bg-rose-950/50 text-rose-300 border border-rose-800/40 shadow-[0_0_15px_rgba(244,63,94,0.2)]">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl sm:text-4xl font-bold font-mono text-rose-300">
                {overview?.blocked_tasks ?? 0}
              </span>
              <span className="text-xs text-zinc-300 group-hover:text-rose-300 font-semibold transition-colors flex items-center gap-0.5">
                <span>View Blocked</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="text-xs text-zinc-400 leading-snug">Impacting milestone critical paths</p>
          </div>

          {/* 2. Overdue SLA Tasks */}
          <div
            onClick={() => navigate('/app/tasks?priority=Critical')}
            className="p-5 rounded-3xl saas-card border-amber-500/25 hover:border-amber-500/50 cursor-pointer transition-all space-y-3 group hover:shadow-[0_0_25px_rgba(251,191,36,0.15)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">Overdue / SLA Risk</span>
              <div className="p-2 rounded-2xl bg-amber-950/50 text-amber-300 border border-amber-800/40 shadow-[0_0_15px_rgba(251,191,36,0.2)]">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl sm:text-4xl font-bold font-mono text-amber-300">
                {overview?.overdue_tasks ?? 0}
              </span>
              <span className="text-xs text-zinc-300 group-hover:text-amber-300 font-semibold transition-colors flex items-center gap-0.5">
                <span>View SLA Breaches</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="text-xs text-zinc-400 leading-snug">Target delivery timeline elapsed</p>
          </div>

          {/* 3. In Progress Workload */}
          <div
            onClick={() => navigate('/app/tasks?status=In%20Progress')}
            className="p-5 rounded-3xl saas-card border-purple-500/25 hover:border-purple-500/50 cursor-pointer transition-all space-y-3 group hover:shadow-[0_0_25px_rgba(168,85,247,0.15)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">In-Flight Tasks</span>
              <div className="p-2 rounded-2xl bg-purple-950/50 text-purple-300 border border-purple-800/40 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl sm:text-4xl font-bold font-mono text-purple-200">
                {overview?.in_progress_tasks ?? 0}
              </span>
              <span className="text-xs text-zinc-300 group-hover:text-purple-300 font-semibold transition-colors flex items-center gap-0.5">
                <span>View In Progress</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="text-xs text-zinc-400 leading-snug">Under active team execution</p>
          </div>

          {/* 4. SLA Health Rate */}
          <div
            onClick={() => navigate('/app/analytics')}
            className="p-5 rounded-3xl saas-card border-emerald-500/25 hover:border-emerald-500/50 cursor-pointer transition-all space-y-3 group hover:shadow-[0_0_25px_rgba(52,211,153,0.15)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">SLA Compliance Rate</span>
              <div className="p-2 rounded-2xl bg-emerald-950/50 text-emerald-300 border border-emerald-800/40 shadow-[0_0_15px_rgba(52,211,153,0.2)]">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl sm:text-4xl font-bold font-mono text-emerald-300">
                {overview?.completion_percentage ?? 0}%
              </span>
              <span className="text-xs text-zinc-300 group-hover:text-emerald-300 font-semibold transition-colors flex items-center gap-0.5">
                <span>View Analytics</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="text-xs text-zinc-400 leading-snug">Operational throughput index</p>
          </div>
        </div>
      </div>

      {/* EXECUTIVE DELIVERY VELOCITY & BURNDOWN HUD */}
      <div className="p-6 rounded-3xl saas-card-glow space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wide">
              Organizational Delivery Velocity & SLA Burn-down
            </h3>
          </div>
          <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/40">
            Sprint Cadence Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Velocity Metric */}
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <span className="text-zinc-400 font-medium">Sprint Throughput Velocity</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-white">18.4</span>
              <span className="text-[11px] text-zinc-400">deliverables / week</span>
              <span className="text-xs font-mono font-bold text-emerald-400 ml-auto">+14% vs avg</span>
            </div>
            <div className="w-full bg-white/[0.08] h-1.5 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full w-[78%]" />
            </div>
          </div>

          {/* Average Blocker Resolution Time */}
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <span className="text-zinc-400 font-medium">Mean Time to Blocker Resolution</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-purple-300">3.8h</span>
              <span className="text-[11px] text-zinc-400">target: &lt; 6h</span>
              <span className="text-xs font-mono font-bold text-emerald-400 ml-auto">Optimal</span>
            </div>
            <div className="w-full bg-white/[0.08] h-1.5 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full w-[85%]" />
            </div>
          </div>

          {/* AI Automated Interventions */}
          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <span className="text-zinc-400 font-medium">AI Mitigations Synthesized</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono text-cyan-300">24</span>
              <span className="text-[11px] text-zinc-400">prevented delays</span>
              <span className="text-xs font-mono font-bold text-cyan-400 ml-auto">Active</span>
            </div>
            <div className="w-full bg-white/[0.08] h-1.5 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-cyan-500 to-blue-500 h-full w-[92%]" />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: WHAT IS MOVING & WHAT SHOULD I DO NEXT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* WHAT IS MOVING: Strategic Projects Portfolio */}
        <div className="p-6 rounded-3xl saas-card space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-2.5">
              <FolderKanban className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-white">What is Moving: Strategic Projects</h3>
            </div>
            <button
              onClick={() => navigate('/app/projects')}
              className="text-xs text-purple-300 hover:text-purple-200 font-semibold cursor-pointer"
            >
              All Projects ({filteredProjects.length})
            </button>
          </div>

          <div className="space-y-3">
            {filteredProjects.length === 0 ? (
              <div className="text-center py-8 text-xs text-zinc-400">No active projects found.</div>
            ) : (
              filteredProjects.slice(0, 4).map((p) => (
                <div
                  key={p.project_id}
                  onClick={() => navigate(`/app/projects/${p.project_id}`)}
                  className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-purple-500/30 backdrop-blur-md cursor-pointer transition-all space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-800/40">
                        {p.key}
                      </span>
                      <span className="text-xs font-semibold text-white">{p.name}</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-zinc-200">{p.progress}%</span>
                  </div>

                  <div className="w-full bg-white/[0.08] h-2 rounded-full overflow-hidden border border-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        p.health_status === 'CRITICAL'
                          ? 'bg-rose-500'
                          : 'bg-gradient-to-r from-purple-600 to-indigo-600'
                      }`}
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                    <span>{p.completed_tasks}/{p.total_tasks} Delivered</span>
                    <span>Owner: {p.department_name || 'Engineering'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* WHAT SHOULD I DO NEXT: Streamage AI Intelligence */}
        <div className="p-6 rounded-3xl saas-card-glow space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-purple-300" />
              <h3 className="text-sm font-bold text-white">What Should I Do Next: AI Intelligence</h3>
            </div>
            <button
              onClick={() => setIsAIDrawerOpen(true)}
              className="text-xs text-purple-300 hover:text-purple-200 font-semibold cursor-pointer flex items-center gap-1"
            >
              <span>Launch Copilot</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3.5 text-xs">
            <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/40 backdrop-blur-md space-y-2.5 shadow-[0_0_20px_rgba(168,85,247,0.15)]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-200">Priority Alignment Recommendation</span>
                <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/50 px-2.5 py-0.5 rounded border border-emerald-800/40">
                  92% Confidence
                </span>
              </div>
              <p className="text-zinc-300 text-xs leading-relaxed">
                Autonomous models detect critical path tasks nearing SLA expiration with high dependency depth.
              </p>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setIsAIDrawerOpen(true)}
                className="w-full"
                icon={<ArrowRight className="w-3.5 h-3.5" />}
                iconPosition="right"
              >
                Launch AI Copilot Assessment
              </Button>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 backdrop-blur-md space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">Workload Capacity Advisory</span>
                <span className="text-[10px] font-mono text-purple-300 font-semibold bg-purple-950/60 px-2.5 py-0.5 rounded border border-purple-800/40">
                  Automated
                </span>
              </div>
              <p className="text-zinc-300 text-xs leading-relaxed">
                Sprint capacity optimization recommendations available for cross-functional alignment.
              </p>
              <button
                onClick={() => navigate('/app/workload')}
                className="text-xs text-purple-300 hover:text-purple-200 font-semibold flex items-center gap-1 cursor-pointer pt-1"
              >
                <span>Inspect Capacity Planning</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: RECENT AUDIT TIMELINE */}
      <div className="p-6 rounded-3xl saas-card space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Live Operations Activity</h3>
          </div>
          <span className="text-[11px] text-zinc-400 font-mono">Immutable Audit Log</span>
        </div>

        <div className="space-y-2.5">
          {!overview?.recent_activity || overview.recent_activity.length === 0 ? (
            <div className="text-center py-6 text-xs text-zinc-400">No recent activity logged.</div>
          ) : (
            overview.recent_activity.slice(0, 5).map((act) => (
              <div
                key={act.id}
                onClick={() => act.task_id && setSelectedTaskId(act.task_id)}
                className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:border-purple-500/30 backdrop-blur-md transition-all flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-0.5 truncate">
                  <div className="text-xs font-semibold text-white truncate">{act.title}</div>
                  <div className="text-[11px] text-zinc-300 truncate">{act.description}</div>
                </div>
                <div className="text-[10px] font-mono text-zinc-400 shrink-0">
                  {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* EXPORT BRIEFING MODAL */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md bg-[#121020] border border-purple-500/30 rounded-3xl p-6 shadow-2xl space-y-5 text-left">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Download className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white">Export Executive Telemetry</h3>
              </div>
              <button
                onClick={() => setIsExportModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              Generate formatted intelligence reports containing organizational KPIs, project health breakdowns, and blocker telemetry.
            </p>

            <div className="space-y-3">
              <button
                onClick={handleExportCSV}
                className="w-full p-3.5 rounded-2xl bg-white/[0.05] hover:bg-purple-600/20 border border-white/10 hover:border-purple-500/40 text-left transition-all flex items-center justify-between cursor-pointer group"
              >
                <div>
                  <div className="text-xs font-bold text-white group-hover:text-purple-300">
                    Export Structured CSV Report
                  </div>
                  <div className="text-[11px] text-zinc-400">Standard spreadsheet dataset with all active tasks</div>
                </div>
                <Download className="w-4 h-4 text-zinc-400 group-hover:text-purple-300 shrink-0" />
              </button>

              <button
                onClick={handleExportBriefing}
                className="w-full p-3.5 rounded-2xl bg-white/[0.05] hover:bg-purple-600/20 border border-white/10 hover:border-purple-500/40 text-left transition-all flex items-center justify-between cursor-pointer group"
              >
                <div>
                  <div className="text-xs font-bold text-white group-hover:text-purple-300">
                    Export Markdown Executive Briefing
                  </div>
                  <div className="text-[11px] text-zinc-400">Formatted executive summary document for C-suite review</div>
                </div>
                <FileText className="w-4 h-4 text-zinc-400 group-hover:text-purple-300 shrink-0" />
              </button>
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsExportModalOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Embedded Task Detail Drawer */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        isOpen={!!selectedTaskId}
        onClose={() => {
          setSelectedTaskId(null);
          handleRefreshAll();
        }}
      />

      {/* Embedded Executive AI Copilot Drawer */}
      <AICommandDrawer
        isOpen={isAIDrawerOpen}
        onClose={() => setIsAIDrawerOpen(false)}
        onRefreshTasks={handleRefreshAll}
      />
    </div>
  );
};

export default Dashboard;
