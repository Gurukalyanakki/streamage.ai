import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  AlertTriangle,
  Clock,
  Sparkles,
  Zap,
  Kanban,
  List,
  Table as TableIcon,
  Calendar as CalendarIcon,
  GanttChartSquare,
  ArrowRight,
  RefreshCw,
  Plus,
  CheckCircle2,
  AlertOctagon,
  BookOpen,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { useTasks, useUpdateTaskStatus } from '../hooks/useTasks';
import { teamMemberApi } from '../services/teamMemberApi';
import { apiClient } from '../services/apiClient';
import { authApi } from '../services/authApi';
import { taskApi } from '../services/taskApi';
import { Task, TeamMemberTodayFocus, Department, Project, User } from '../types';

import { KanbanBoard } from '../features/tasks/KanbanBoard';
import { ListView } from '../features/tasks/ListView';
import { TableView } from '../features/tasks/TableView';
import { CalendarView } from '../features/tasks/CalendarView';
import { GanttView } from '../features/tasks/GanttView';
import { TaskDetailDrawer } from '../features/tasks/TaskDetailDrawer';
import { TaskCreateModal } from '../features/tasks/TaskCreateModal';
import { AIExplainabilityModal } from '../components/AIExplainabilityModal';
import { SOPAssistantModal } from '../components/SOPAssistantModal';
import { ReportBlockerModal } from '../components/ReportBlockerModal';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useToast } from '../components/ui/ToastContext';
import { useRealtimeMyWork } from '../hooks/useRealtimeMyWork';
import { ChecklistWidget } from '../features/checklist/ChecklistWidget';

type ViewMode = 'focus' | 'board' | 'list' | 'table' | 'calendar' | 'timeline' | 'checklist';

export const MyWork: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentView = (searchParams.get('view') as ViewMode) || 'focus';
  const [viewMode, setViewMode] = useState<ViewMode>(currentView);
  const [focusFilter, setFocusFilter] = useState<'ALL' | 'OVERDUE' | 'TODAY' | 'BLOCKED' | 'AI_RISK'>('ALL');

  useEffect(() => {
    setViewMode(currentView);
  }, [currentView]);

  // Focus Telemetry Data
  const [focusData, setFocusData] = useState<TeamMemberTodayFocus | null>(null);
  const [loadingFocus, setLoadingFocus] = useState(true);

  // Full Tasks dataset for view switchers
  const {
    data: tasks = [],
    isLoading: isTasksLoading,
    refetch: refetchTasks
  } = useTasks();

  const updateStatusMutation = useUpdateTaskStatus();

  // Modals & Drawers
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [explainTaskId, setExplainTaskId] = useState<number | null>(null);
  const [sopTaskId, setSopTaskId] = useState<number | null>(null);
  const [blockerTask, setBlockerTask] = useState<Task | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Filter state for board/list/table views
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedProject, setSelectedProject] = useState('');

  // Metadata
  const [departments, setDepartments] = useState<Department[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    authApi.getPublicDepartments().then(setDepartments).catch(console.error);
    taskApi.getEmployeesByDepartment().then(setUsers).catch(console.error);
    taskApi.getProjects().then(setProjects).catch(console.error);
  }, []);

  const loadFocusData = async () => {
    try {
      setLoadingFocus(true);
      const res = await teamMemberApi.getTodayFocus();
      setFocusData(res);
    } catch (err) {
      console.error("Failed to load today's focus:", err);
    } finally {
      setLoadingFocus(false);
    }
  };

  useEffect(() => {
    loadFocusData();
  }, []);

  const { isLive: isMyWorkLive } = useRealtimeMyWork({
    onTaskChange: () => {
      loadFocusData();
      refetchTasks();
    },
    onBlockerChange: () => {
      loadFocusData();
      refetchTasks();
    }
  });

  const handleRefresh = () => {
    loadFocusData();
    refetchTasks();
  };

  const handleViewChange = (v: ViewMode) => {
    setViewMode(v);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (v === 'focus') next.delete('view');
      else next.set('view', v);
      return next;
    }, { replace: true });
  };

  const handleToggleChecklist = async (task: Task, chkId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedChecklist = (task.checklist || []).map((c) =>
      c.id === chkId ? { ...c, completed: !c.completed } : c
    );
    try {
      await teamMemberApi.updateChecklist(task.id, updatedChecklist);
      loadFocusData();
      refetchTasks();
    } catch (err) {
      console.error("Failed to update checklist:", err);
      toast("Failed to update checklist item", { type: 'error' });
    }
  };

  const handleStatusChange = async (taskId: number, newStatus: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await apiClient.patch(`/tasks/${taskId}/status`, { status: newStatus });
      toast(`Task marked as ${newStatus}`, { type: 'success' });
      loadFocusData();
      refetchTasks();
    } catch (err) {
      console.error("Failed to update status:", err);
      toast("Failed to update task status", { type: 'error' });
    }
  };

  const getPriorityBadgeVariant = (priority?: string): 'rose' | 'amber' | 'purple' | 'zinc' => {
    if (!priority) return 'zinc';
    const p = priority.toLowerCase();
    if (p.includes('crit') || p === 'l1') return 'rose';
    if (p.includes('high') || p === 'l2') return 'amber';
    if (p.includes('med') || p === 'l3') return 'purple';
    return 'zinc';
  };

  // Filter tasks assigned to current user or active focus
  const activeTasks = focusData?.active_tasks || [];
  const topTask = focusData?.top_task;

  // Counts for attention cards
  const now = new Date();
  const overdueTasks = activeTasks.filter(
    (t) => t.status !== 'Completed' && t.status !== 'DONE' && t.sla_due_date && new Date(t.sla_due_date) < now
  );
  const todayTasks = activeTasks.filter(
    (t) => t.status !== 'Completed' && t.status !== 'DONE' && t.status !== 'Blocked' && t.status !== 'BLOCKED'
  );
  const blockedTasks = activeTasks.filter((t) => t.status === 'Blocked' || t.status === 'BLOCKED');
  const aiRiskTasks = activeTasks.filter((t) => t.ai_risk_assessment || (t.ai_priority_score && t.ai_priority_score > 60));

  // Filtered tasks for focus list
  const filteredFocusList = useMemo(() => {
    let list = activeTasks;
    if (focusFilter === 'OVERDUE') list = overdueTasks;
    else if (focusFilter === 'TODAY') list = todayTasks;
    else if (focusFilter === 'BLOCKED') list = blockedTasks;
    else if (focusFilter === 'AI_RISK') list = aiRiskTasks;

    if (searchQuery) {
      list = list.filter((t) =>
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.task_code?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return list;
  }, [activeTasks, focusFilter, searchQuery, overdueTasks, todayTasks, blockedTasks, aiRiskTasks]);

  // Tasks dataset for view modes (Kanban, List, Table, Calendar, Gantt)
  const filteredViewTasks = useMemo(() => {
    let dataset = tasks;
    if (searchQuery) {
      dataset = dataset.filter((t) =>
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.task_code?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    if (selectedDepartment) {
      dataset = dataset.filter((t) => t.department_id === Number(selectedDepartment));
    }
    if (selectedProject) {
      dataset = dataset.filter((t) => t.project_id === Number(selectedProject));
    }
    return dataset;
  }, [tasks, searchQuery, selectedDepartment, selectedProject]);

  return (
    <div className="space-y-6 animate-fade-in text-left pb-16">
      {/* Hero Attention Header */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="space-y-2 relative z-10">
          <div className="landing-status-capsule cursor-default">
            <CheckSquare className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
              PERSONAL EXECUTION CENTER
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              {user?.full_name || 'My Work'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Good {now.getHours() < 12 ? 'morning' : now.getHours() < 18 ? 'afternoon' : 'evening'}, {user?.full_name?.split(' ')[0] || 'Operator'}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl leading-relaxed">
            Here is what needs your attention right now. Execute tasks, unblock dependencies, and maintain continuous delivery flow.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 z-10">
          <button
            onClick={handleRefresh}
            disabled={loadingFocus || isTasksLoading}
            className="p-2.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-zinc-300 hover:text-white transition-all cursor-pointer shadow-sm"
            title="Refresh Tasks"
          >
            <RefreshCw className={`w-4 h-4 ${(loadingFocus || isTasksLoading) ? 'animate-spin text-purple-400' : ''}`} />
          </button>
          <Button
            size="sm"
            onClick={() => setIsCreateOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            variant="primary"
          >
            Create Task
          </Button>
        </div>
      </div>

      {/* 4 PRIMARY ATTENTION CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. OVERDUE */}
        <div
          onClick={() => {
            setViewMode('focus');
            setFocusFilter('OVERDUE');
          }}
          className={`p-5 rounded-3xl border transition-all cursor-pointer space-y-3 group ${
            focusFilter === 'OVERDUE' && viewMode === 'focus'
              ? 'bg-rose-950/40 border-rose-500 shadow-[0_0_25px_rgba(244,63,94,0.25)]'
              : 'saas-card border-rose-500/20 hover:border-rose-500/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-300 uppercase font-mono tracking-wider">OVERDUE</span>
            <div className="p-2 rounded-2xl bg-rose-950/60 text-rose-400 border border-rose-800/40">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold font-mono text-rose-400">
              {overdueTasks.length}
            </span>
            <span className="text-xs text-zinc-400 group-hover:text-rose-300 font-medium transition-colors flex items-center gap-1">
              <span>{overdueTasks.length === 1 ? 'task needs attention' : 'tasks need attention'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 leading-tight">Missed SLA milestone commitment</p>
        </div>

        {/* 2. TODAY */}
        <div
          onClick={() => {
            setViewMode('focus');
            setFocusFilter('TODAY');
          }}
          className={`p-5 rounded-3xl border transition-all cursor-pointer space-y-3 group ${
            focusFilter === 'TODAY' && viewMode === 'focus'
              ? 'bg-purple-950/40 border-purple-500 shadow-[0_0_25px_rgba(168,85,247,0.25)]'
              : 'saas-card border-purple-500/20 hover:border-purple-500/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-300 uppercase font-mono tracking-wider">TODAY'S WORK</span>
            <div className="p-2 rounded-2xl bg-purple-950/60 text-purple-300 border border-purple-800/40">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold font-mono text-purple-300">
              {todayTasks.length}
            </span>
            <span className="text-xs text-zinc-400 group-hover:text-purple-300 font-medium transition-colors flex items-center gap-1">
              <span>active work items</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 leading-tight">Ready for immediate execution</p>
        </div>

        {/* 3. BLOCKED */}
        <div
          onClick={() => {
            setViewMode('focus');
            setFocusFilter('BLOCKED');
          }}
          className={`p-5 rounded-3xl border transition-all cursor-pointer space-y-3 group ${
            focusFilter === 'BLOCKED' && viewMode === 'focus'
              ? 'bg-amber-950/40 border-amber-500 shadow-[0_0_25px_rgba(245,158,11,0.25)]'
              : 'saas-card border-amber-500/20 hover:border-amber-500/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-300 uppercase font-mono tracking-wider">BLOCKED</span>
            <div className="p-2 rounded-2xl bg-amber-950/60 text-amber-400 border border-amber-800/40">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold font-mono text-amber-400">
              {blockedTasks.length}
            </span>
            <span className="text-xs text-zinc-400 group-hover:text-amber-300 font-medium transition-colors flex items-center gap-1">
              <span>waiting on dependencies</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 leading-tight">Requires upstream clearance</p>
        </div>

        {/* 4. AI INSIGHTS */}
        <div
          onClick={() => {
            setViewMode('focus');
            setFocusFilter('AI_RISK');
          }}
          className={`p-5 rounded-3xl border transition-all cursor-pointer space-y-3 group ${
            focusFilter === 'AI_RISK' && viewMode === 'focus'
              ? 'bg-indigo-950/40 border-indigo-500 shadow-[0_0_25px_rgba(99,102,241,0.25)]'
              : 'saas-card border-indigo-500/20 hover:border-indigo-500/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-300 uppercase font-mono tracking-wider">AI RADAR</span>
            <div className="p-2 rounded-2xl bg-indigo-950/60 text-indigo-400 border border-indigo-800/40">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold font-mono text-indigo-300">
              {aiRiskTasks.length}
            </span>
            <span className="text-xs text-zinc-400 group-hover:text-indigo-300 font-medium transition-colors flex items-center gap-1">
              <span>execution risks</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 leading-tight">Proactive anomaly detection</p>
        </div>
      </div>

      {/* TOP PRIORITY TASK SPOTLIGHT */}
      {topTask && viewMode === 'focus' && focusFilter === 'ALL' && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-purple-950/40 via-indigo-950/30 to-purple-950/20 border border-purple-500/30 shadow-2xl backdrop-blur-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-[10px] font-mono font-bold text-purple-300 uppercase">
                AI #1 Recommended Next Action
              </span>
              {topTask.priority && (
                <Badge variant={getPriorityBadgeVariant(topTask.priority)}>
                  {topTask.priority}
                </Badge>
              )}
            </div>
            <div className="text-xs font-mono text-zinc-400">
              Task #{topTask.task_code || topTask.id}
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3
                onClick={() => setSelectedTaskId(topTask.id)}
                className="text-lg font-bold text-white hover:text-purple-300 cursor-pointer transition-colors"
              >
                {topTask.title}
              </h3>
              <p className="text-xs text-zinc-300 max-w-2xl line-clamp-2">
                {topTask.description || 'No description provided.'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setExplainTaskId(topTask.id)}
                className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs text-zinc-200 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>AI Why</span>
              </button>
              <button
                onClick={() => setSopTaskId(topTask.id)}
                className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs text-zinc-200 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                <span>SOP</span>
              </button>
              <button
                onClick={() => handleStatusChange(topTask.id, 'In Progress')}
                className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <span>Start Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW CONTROLS & FILTER BAR */}
      <div className="p-4 rounded-3xl saas-card flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Left View Switcher Tabs: [Focus] [Board] [List] [Table] [Calendar] [Timeline] */}
        <div className="flex items-center gap-1 bg-[#121020]/80 p-1 rounded-2xl border border-white/10 overflow-x-auto scrollbar-none">
          <button
            onClick={() => handleViewChange('focus')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
              viewMode === 'focus'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Focus Feed</span>
          </button>
          <button
            onClick={() => handleViewChange('board')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
              viewMode === 'board'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
          <button
            onClick={() => handleViewChange('list')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
              viewMode === 'list'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
          <button
            onClick={() => handleViewChange('table')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
              viewMode === 'table'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>Table</span>
          </button>
          <button
            onClick={() => handleViewChange('calendar')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
              viewMode === 'calendar'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Calendar</span>
          </button>
          <button
            onClick={() => handleViewChange('timeline')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
              viewMode === 'timeline'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
            }`}
          >
            <GanttChartSquare className="w-3.5 h-3.5" />
            <span>Timeline</span>
          </button>
          <button
            onClick={() => handleViewChange('checklist')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
              viewMode === 'checklist'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>My Checklist</span>
          </button>
        </div>

        {/* Right Search and Subfilters */}
        <div className="flex items-center gap-2.5">
          <input
            type="text"
            placeholder="Search work..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-48 px-3 py-1.5 bg-[#121020]/80 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 transition-colors"
          />

          {viewMode === 'focus' && (
            <div className="flex items-center gap-1 text-xs">
              <button
                onClick={() => setFocusFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  focusFilter === 'ALL' ? 'bg-purple-600 text-white font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                All Focus
              </button>
            </div>
          )}
        </div>
      </div>

      {/* DYNAMIC VIEW CONTAINER */}
      <div>
        {/* 1. FOCUS FEED VIEW */}
        {viewMode === 'focus' && (
          <div className="space-y-4">
            {filteredFocusList.length === 0 ? (
              <div className="p-12 text-center rounded-3xl saas-card space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto opacity-75" />
                <h3 className="text-base font-semibold text-white">All clear in this category</h3>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  No active items matching the selected filter. You're ready to pick up new work or review upcoming milestones.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredFocusList.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className="p-5 rounded-3xl saas-card border-white/[0.08] hover:border-purple-500/40 transition-all cursor-pointer space-y-4 group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-purple-300">
                          #{task.task_code || task.id}
                        </span>
                        {task.priority && (
                          <Badge variant={getPriorityBadgeVariant(task.priority)}>
                            {task.priority}
                          </Badge>
                        )}
                        <span className="text-[11px] font-mono text-zinc-400">{task.status}</span>
                      </div>

                      {task.sla_due_date && (
                        <div className="flex items-center gap-1 text-[11px] font-mono text-zinc-400">
                          <Clock className="w-3.5 h-3.5 text-zinc-500" />
                          <span>{new Date(task.sla_due_date).toLocaleDateString()}</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                          {task.description}
                        </p>
                      )}
                    </div>

                    {/* Interactive Checklist */}
                    {task.checklist && task.checklist.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                          Checklist ({task.checklist.filter(c => c.completed).length}/{task.checklist.length})
                        </div>
                        <div className="space-y-1 max-h-32 overflow-y-auto">
                          {task.checklist.map((item) => (
                            <div
                              key={item.id}
                              onClick={(e) => handleToggleChecklist(task, item.id, e)}
                              className="flex items-center gap-2 text-xs text-zinc-300 hover:text-white p-1 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer"
                            >
                              <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                                item.completed ? 'bg-purple-600 border-purple-500' : 'border-zinc-600'
                              }`}>
                                {item.completed && <CheckCircle2 className="w-3 h-3 text-white" />}
                              </div>
                              <span className={`truncate ${item.completed ? 'line-through text-zinc-500' : ''}`}>
                                {item.title}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Contextual Action Toolbar */}
                    <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setExplainTaskId(task.id);
                          }}
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-zinc-400 hover:text-purple-300 transition-colors"
                          title="AI Explainability"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSopTaskId(task.id);
                          }}
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-zinc-400 hover:text-indigo-300 transition-colors"
                          title="SOP Assistant"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setBlockerTask(task);
                          }}
                          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-rose-950/40 text-zinc-400 hover:text-rose-300 transition-colors"
                          title="Report Blocker"
                        >
                          <AlertOctagon className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {task.status !== 'Completed' && task.status !== 'DONE' && (
                          <button
                            onClick={(e) => handleStatusChange(task.id, 'Completed', e)}
                            className="px-2.5 py-1 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 font-semibold text-xs transition-all cursor-pointer flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Done</span>
                          </button>
                        )}
                        <span className="text-zinc-500 group-hover:text-purple-300 transition-colors">
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. BOARD VIEW */}
        {viewMode === 'board' && (
          <div className="p-2">
            <KanbanBoard
              tasks={filteredViewTasks}
              onTaskClick={(t) => setSelectedTaskId(t.id)}
            />
          </div>
        )}

        {/* 3. LIST VIEW */}
        {viewMode === 'list' && (
          <div className="p-2">
            <ListView
              tasks={filteredViewTasks}
              onTaskClick={(t) => setSelectedTaskId(t.id)}
            />
          </div>
        )}

        {/* 4. TABLE VIEW */}
        {viewMode === 'table' && (
          <div className="p-2">
            <TableView
              tasks={filteredViewTasks}
              onTaskClick={(t) => setSelectedTaskId(t.id)}
            />
          </div>
        )}

        {/* 5. CALENDAR VIEW */}
        {viewMode === 'calendar' && (
          <div className="p-2">
            <CalendarView
              tasks={filteredViewTasks}
              onTaskClick={(t) => setSelectedTaskId(t.id)}
            />
          </div>
        )}

        {/* 6. TIMELINE / GANTT VIEW */}
        {viewMode === 'timeline' && (
          <div className="p-2">
            <GanttView
              tasks={filteredViewTasks}
              onTaskClick={(t) => setSelectedTaskId(t.id)}
            />
          </div>
        )}

        {/* 7. CHECKLIST VIEW */}
        {viewMode === 'checklist' && (
          <div className="p-2 max-w-4xl mx-auto">
            <ChecklistWidget
              title="My Personal Work Checklist"
              onTaskClick={(taskId) => setSelectedTaskId(taskId)}
            />
          </div>
        )}
      </div>

      {/* MODALS & DRAWERS */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        isOpen={selectedTaskId !== null}
        onClose={() => {
          setSelectedTaskId(null);
          loadFocusData();
          refetchTasks();
        }}
      />

      <TaskCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => {
          setIsCreateOpen(false);
          loadFocusData();
          refetchTasks();
        }}
      />

      <AIExplainabilityModal
        taskId={explainTaskId}
        isOpen={explainTaskId !== null}
        onClose={() => setExplainTaskId(null)}
      />

      <SOPAssistantModal
        taskId={sopTaskId}
        isOpen={sopTaskId !== null}
        onClose={() => setSopTaskId(null)}
      />

      <ReportBlockerModal
        taskId={blockerTask?.id || null}
        taskCode={blockerTask?.task_code}
        taskTitle={blockerTask?.title}
        isOpen={blockerTask !== null}
        onClose={() => setBlockerTask(null)}
        onSuccess={() => {
          setBlockerTask(null);
          loadFocusData();
          refetchTasks();
        }}
      />
    </div>
  );
};

export default MyWork;
