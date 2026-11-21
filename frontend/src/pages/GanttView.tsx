import React, { useState, useMemo } from 'react';
import { useTasks } from '../hooks/useTasks';
import { GanttView as GanttTimeline } from '../features/tasks/GanttView';
import { TaskDetailDrawer } from '../features/tasks/TaskDetailDrawer';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/ToastContext';
import {
  Clock,
  Calendar,
  Filter,
  Download,
  RefreshCw,
  Sparkles,
  Layers,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react';

export const GanttView: React.FC = () => {
  const { toast } = useToast();
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const { data: tasks = [], isLoading, refetch } = useTasks();

  // Filter tasks based on selected filters
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
      const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
      return matchesPriority && matchesStatus;
    });
  }, [tasks, priorityFilter, statusFilter]);

  // Aggregate KPI stats for the Timeline
  const totalTasks = tasks.length;
  const criticalCount = tasks.filter((t) => t.priority === 'Critical' || t.priority === 'L1').length;
  const inProgressCount = tasks.filter((t) => t.status === 'In Progress' || t.status === 'IN_PROGRESS').length;
  const blockedCount = tasks.filter((t) => t.status === 'Blocked' || t.status === 'BLOCKED').length;

  const handleExportTimeline = () => {
    const headers = ['Task Code', 'Title', 'Priority', 'Status', 'Start Date', 'SLA Due Date'];
    const rows = filteredTasks.map((t) => [
      t.task_code || `#${t.id}`,
      `"${t.title.replace(/"/g, '""')}"`,
      t.priority,
      t.status,
      t.created_at ? new Date(t.created_at).toLocaleDateString() : 'N/A',
      t.sla_due_date ? new Date(t.sla_due_date).toLocaleDateString() : 'N/A'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `streamage_timeline_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast('Timeline Schedule CSV Exported', { type: 'success' });
  };

  return (
    <div className="space-y-6 pb-16 text-left animate-fade-in">
      {/* Hero Header */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="space-y-2.5">
          <div className="landing-status-capsule cursor-default">
            <Clock className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
              TIMELINE ENGINE
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              {filteredTasks.length} Work Items Scheduled
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Operational Timeline & Gantt Workspace
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl leading-relaxed font-normal">
            Single-source-of-truth task duration bars, cross-functional SLA horizons, and critical path telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleExportTimeline}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Export Schedule
          </Button>
          <button
            onClick={() => refetch()}
            className="p-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/14 text-zinc-300 hover:text-white backdrop-blur-md transition-colors cursor-pointer shadow-sm"
            title="Refresh Timeline"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-purple-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI METRICS STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Scheduled Deliverables</span>
          <div className="text-2xl font-bold font-mono text-white">{totalTasks}</div>
          <span className="text-[11px] text-purple-300 font-mono">On Gantt Board</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Active In-Flight</span>
          <div className="text-2xl font-bold font-mono text-purple-200">{inProgressCount}</div>
          <span className="text-[11px] text-purple-400 font-mono">Under Execution</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Critical Path / L1</span>
          <div className="text-2xl font-bold font-mono text-rose-400">{criticalCount}</div>
          <span className="text-[11px] text-rose-300 font-mono">Tight SLA Deadlines</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#121020]/70 border border-white/10 backdrop-blur-md space-y-1">
          <span className="text-xs text-zinc-400 font-medium">Stalled Deliverables</span>
          <div className="text-2xl font-bold font-mono text-amber-400">{blockedCount}</div>
          <span className="text-[11px] text-amber-300 font-mono">Active Blockages</span>
        </div>
      </div>

      {/* TIMELINE FILTERS TOOLBAR */}
      <div className="p-3.5 rounded-2xl bg-[#0F0D1E]/70 border border-white/[0.1] backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-zinc-400 flex items-center gap-1 font-medium">
            <Filter className="w-3.5 h-3.5 text-purple-400" /> Filters:
          </span>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-[#141224] border border-white/14 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
          >
            <option value="ALL">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="L1">L1 Priority</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#141224] border border-white/14 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="In Progress">In Progress</option>
            <option value="Blocked">Blocked</option>
            <option value="Done">Completed</option>
            <option value="To Do">To Do</option>
          </select>

          {(priorityFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              onClick={() => {
                setPriorityFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="text-[11px] font-mono text-purple-300 hover:text-white px-2 py-1 rounded bg-white/[0.05] cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="text-[11px] font-mono text-zinc-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
          <span>Real-time Live Sync</span>
        </div>
      </div>

      {/* Main Gantt Timeline View */}
      {isLoading ? (
        <div className="h-72 bg-[#121020]/60 border border-white/10 rounded-3xl animate-pulse flex flex-col items-center justify-center gap-3 text-xs text-zinc-400">
          <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <span>Syncing Gantt execution schedule...</span>
        </div>
      ) : (
        <div className="rounded-3xl overflow-hidden border border-white/10 saas-card">
          <GanttTimeline tasks={filteredTasks} onTaskClick={(t) => setSelectedTaskId(t.id)} />
        </div>
      )}

      {/* Shared Task Detail Side Drawer */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        isOpen={!!selectedTaskId}
        onClose={() => {
          setSelectedTaskId(null);
          refetch();
        }}
      />
    </div>
  );
};

export default GanttView;
