import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  CheckCircle2,
  CheckSquare,
  AlertTriangle,
  Clock,
  Users,
  Kanban,
  List,
  Calendar as CalendarIcon,
  GanttChartSquare,
  Table as TableIcon,
  ArrowLeft,
  RefreshCw,
  Plus,
  BarChart3,
  Layers,
  Activity as ActivityIcon,
  Sparkles,
  TrendingUp,
  ShieldCheck,
  ChevronRight,
  Radio,
  User as UserIcon,
  MessageSquare,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { dependencyApi } from '../services/dependencyApi';
import { Project, Task, DependencyGraphResponse } from '../types';
import { KanbanBoard } from '../features/tasks/KanbanBoard';
import { ListView } from '../features/tasks/ListView';
import { TableView } from '../features/tasks/TableView';
import { CalendarView } from '../features/tasks/CalendarView';
import { GanttView } from '../features/tasks/GanttView';
import { DependencyGraphView } from '../components/DependencyGraphView';
import { TaskDetailDrawer } from '../features/tasks/TaskDetailDrawer';
import { TaskCreateModal } from '../features/tasks/TaskCreateModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useRealtimeProject } from '../hooks/useRealtimeProject';
import { ChecklistWidget } from '../features/checklist/ChecklistWidget';

type MainTab = 'overview' | 'work' | 'timeline' | 'checklist' | 'analytics' | 'activity';
type WorkSubView = 'board' | 'list' | 'table' | 'calendar';

interface ProjectActivityItem {
  id: string;
  type: string;
  title: string;
  description: string;
  actor: string;
  timestamp: string;
  badgeColor: 'purple' | 'emerald' | 'rose' | 'amber' | 'blue';
}

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [depGraph, setDepGraph] = useState<DependencyGraphResponse | null>(null);
  const [mainTab, setMainTab] = useState<MainTab>('work');
  const [workSubView, setWorkSubView] = useState<WorkSubView>('board');
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<ProjectActivityItem[]>([]);

  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [isTaskDrawerOpen, setIsTaskDrawerOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);

  // Helper to add activity item
  const addActivity = useCallback((item: Omit<ProjectActivityItem, 'id' | 'timestamp'>) => {
    setActivities((prev) => [
      {
        ...item,
        id: `act-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      },
      ...prev.slice(0, 49) // Keep last 50 activities
    ]);
  }, []);

  // Centralized Realtime Hook
  const { isLive, isReconnecting, presenceUsers, activeViewerCount } = useRealtimeProject({
    projectId: id,
    onTaskCreated: (newTask, actor) => {
      setTasks((prev) => {
        if (prev.some((t) => t.id === newTask.id)) return prev;
        return [newTask, ...prev];
      });
      addActivity({
        type: 'TASK_CREATED',
        title: `Task Created: [${newTask.task_code || 'TSK'}]`,
        description: newTask.title,
        actor: actor?.name || 'Team Member',
        badgeColor: 'purple'
      });
    },
    onTaskUpdated: (taskId, changes, fullTask, actor) => {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id === taskId) {
            return {
              ...t,
              ...(fullTask || {}),
              ...changes
            };
          }
          return t;
        })
      );
      const actionText = changes.status
        ? `changed status to ${changes.status}`
        : changes.priority
        ? `changed priority to ${changes.priority}`
        : changes.assignee_id
        ? `reassigned task`
        : `updated task`;

      addActivity({
        type: 'TASK_UPDATED',
        title: `Task Updated`,
        description: `Task #${taskId} ${actionText}`,
        actor: actor?.name || 'Team Member',
        badgeColor: changes.status === 'Completed' ? 'emerald' : 'blue'
      });
    },
    onTaskDeleted: (taskId, actor) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      addActivity({
        type: 'TASK_DELETED',
        title: `Task Deleted`,
        description: `Task #${taskId} was removed from the project scope.`,
        actor: actor?.name || 'Team Member',
        badgeColor: 'rose'
      });
    },
    onBlockerCreated: (blocker, taskId, actor) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: 'Blocked' } : t))
      );
      addActivity({
        type: 'BLOCKER_CREATED',
        title: `Blocker Reported: ${blocker.title}`,
        description: `Severity: ${blocker.severity} on Task #${taskId}`,
        actor: actor?.name || 'Reporter',
        badgeColor: 'rose'
      });
    },
    onBlockerResolved: (blockerId, taskId, resolution, actor) => {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId && t.status === 'Blocked' ? { ...t, status: 'In Progress' } : t))
      );
      addActivity({
        type: 'BLOCKER_RESOLVED',
        title: `Blocker Resolved`,
        description: resolution || `Blocker #${blockerId} was marked resolved on Task #${taskId}`,
        actor: actor?.name || 'Assignee',
        badgeColor: 'emerald'
      });
    },
    onCommentAdded: (comment, taskId, actor) => {
      addActivity({
        type: 'COMMENT_ADDED',
        title: `New Comment on Task #${taskId}`,
        description: comment.content?.slice(0, 60) + (comment.content?.length > 60 ? '...' : ''),
        actor: actor?.name || 'Team Member',
        badgeColor: 'purple'
      });
    },
    onProjectUpdated: (updatedProject, changes, actor) => {
      setProject((prev) => (prev ? { ...prev, ...updatedProject, ...changes } : updatedProject));
      addActivity({
        type: 'PROJECT_UPDATED',
        title: `Project Details Updated`,
        description: `Project parameters synchronized live`,
        actor: actor?.name || 'Project Lead',
        badgeColor: 'blue'
      });
    }
  });

  const loadProject = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const [pRes, tRes, gRes] = await Promise.all([
        apiClient.get<Project>(`/projects/${id}`),
        apiClient.get<Task[]>(`/projects/${id}/tasks`),
        dependencyApi.getGraph().catch(() => null)
      ]);
      setProject(pRes.data);
      setTasks(tRes.data || []);
      if (gRes) setDepGraph(gRes);
    } catch (err) {
      console.error("Failed to load project details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [id]);

  const handleTaskClick = (item: Task | number) => {
    const taskId = typeof item === 'number' ? item : item.id;
    setSelectedTaskId(taskId);
    setIsTaskDrawerOpen(true);
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">Loading live project workspace...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-12 text-center text-xs text-zinc-400 space-y-4 saas-card rounded-3xl">
        <p>Project not found or you do not have permission to view it.</p>
        <Button onClick={() => navigate('/app/projects')} variant="secondary" size="sm">
          Back to Projects
        </Button>
      </div>
    );
  }

  const completedCount = tasks.filter((t) => t.status === 'Completed' || t.status === 'DONE').length;
  const inProgressCount = tasks.filter((t) => t.status === 'In Progress' || t.status === 'IN_PROGRESS').length;
  const blockedCount = tasks.filter((t) => t.status === 'Blocked' || t.status === 'BLOCKED').length;
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : (project.progress || 0);

  // Group tasks by assignee for workload analytics
  const assigneeWorkload = tasks.reduce((acc: Record<string, number>, t) => {
    const name = t.assignee?.full_name || 'Unassigned';
    acc[name] = (acc[name] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6 animate-fade-in text-left pb-16">
      {/* Top Breadcrumb & Live Controls */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/app/projects')}
          className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Projects</span>
        </button>

        {/* Real-time Status and Presence Pill */}
        <div className="flex items-center gap-2.5">
          {/* Live indicator badge */}
          {isLive ? (
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono font-medium text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          ) : isReconnecting ? (
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono font-medium text-amber-300">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-spin" />
              Reconnecting...
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-800/60 border border-zinc-700/40 text-[11px] font-mono text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-zinc-500" />
              Offline
            </span>
          )}

          {/* Active Presence Viewers */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-950/30 border border-purple-500/20 text-[11px] font-mono text-purple-300" title={presenceUsers.map(u => u.name).join(', ')}>
            <Users className="w-3.5 h-3.5 text-purple-400" />
            <span>{activeViewerCount} {activeViewerCount === 1 ? 'viewing' : 'viewing'}</span>
          </div>
        </div>
      </div>

      {/* Project Header Banner */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="landing-status-capsule cursor-default">
            <span className="text-xs font-mono font-bold text-purple-300">
              {project.key}
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono text-zinc-400">
              {project.department?.name || 'Operations'}
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono text-emerald-400">
              {project.status || 'Active'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {project.name}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl leading-relaxed">
            {project.description || 'Strategic enterprise milestone initiative.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={loadProject}
            className="p-2.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-zinc-300 hover:text-white transition-all cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Button
            size="sm"
            onClick={() => setIsCreateTaskOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            variant="primary"
          >
            New Task
          </Button>
        </div>
      </div>

      {/* PRIMARY LEVEL TABS: Overview | Work | Timeline | Analytics | Activity */}
      <div className="flex items-center gap-2 border-b border-white/[0.08] pb-2 text-xs overflow-x-auto">
        {[
          { key: 'overview', label: 'Overview', icon: FolderKanban },
          { key: 'work', label: 'Work', icon: Kanban, count: tasks.length },
          { key: 'timeline', label: 'Timeline & Dependencies', icon: GanttChartSquare },
          { key: 'checklist', label: 'Checklist', icon: CheckSquare },
          { key: 'analytics', label: 'Analytics', icon: BarChart3 },
          { key: 'activity', label: 'Activity', icon: ActivityIcon, count: activities.length },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = mainTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setMainTab(tab.key as MainTab)}
              className={`px-4 py-2 rounded-2xl font-semibold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${isActive ? 'bg-white/20 text-white' : 'bg-white/[0.08] text-zinc-400'}`}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {mainTab === 'overview' && (
        <div className="space-y-6 animate-fade-in">
          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl saas-card space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">Progress</span>
              <div className="text-3xl font-bold font-mono text-purple-300">{progressPct}%</div>
              <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden mt-2">
                <div className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <div className="p-5 rounded-3xl saas-card space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">Total Scope</span>
              <div className="text-3xl font-bold font-mono text-white">{tasks.length}</div>
              <span className="text-xs text-emerald-400 font-medium">{completedCount} Completed</span>
            </div>

            <div className="p-5 rounded-3xl saas-card space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">In Flight</span>
              <div className="text-3xl font-bold font-mono text-indigo-300">{inProgressCount}</div>
              <span className="text-xs text-zinc-400">Active execution</span>
            </div>

            <div className="p-5 rounded-3xl saas-card space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">Active Blockers</span>
              <div className={`text-3xl font-bold font-mono ${blockedCount > 0 ? 'text-rose-400' : 'text-zinc-400'}`}>
                {blockedCount}
              </div>
              <span className="text-xs text-zinc-400">{blockedCount > 0 ? 'Requires unblocking' : 'No blockers'}</span>
            </div>
          </div>

          {/* Contextual Project AI Summary */}
          <div className="p-6 rounded-3xl bg-purple-950/20 border border-purple-500/25 space-y-3">
            <div className="flex items-center gap-2 text-purple-300 font-mono text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>Project Delivery Intelligence</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {blockedCount > 0
                ? `${blockedCount} critical task(s) currently face dependency bottlenecks that may impact milestone delivery. Recommended action: Review upstream blockers in the Blockers tab.`
                : `Project execution velocity is on track with ${progressPct}% milestone completion and zero active bottlenecks.`}
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: WORK (With sub-tabs: Board, List, Table, Calendar) */}
      {mainTab === 'work' && (
        <div className="space-y-4 animate-fade-in">
          {/* Sub-view switcher */}
          <div className="flex items-center justify-between gap-4 p-2 bg-[#121020]/60 rounded-2xl border border-white/[0.08]">
            <div className="flex items-center gap-1">
              {[
                { key: 'board', label: 'Board', icon: Kanban },
                { key: 'list', label: 'List', icon: List },
                { key: 'table', label: 'Table', icon: TableIcon },
                { key: 'calendar', label: 'Calendar', icon: CalendarIcon },
              ].map((sub) => {
                const Icon = sub.icon;
                const isSubActive = workSubView === sub.key;
                return (
                  <button
                    key={sub.key}
                    onClick={() => setWorkSubView(sub.key as WorkSubView)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isSubActive
                        ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-mono text-zinc-400 pr-2">
              {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
            </div>
          </div>

          {/* Sub-view content */}
          <div className="min-h-[420px]">
            {workSubView === 'board' && (
              <KanbanBoard tasks={tasks} onTaskClick={handleTaskClick} />
            )}
            {workSubView === 'list' && (
              <ListView tasks={tasks} onTaskClick={handleTaskClick} />
            )}
            {workSubView === 'table' && (
              <TableView tasks={tasks} onTaskClick={handleTaskClick} />
            )}
            {workSubView === 'calendar' && (
              <CalendarView tasks={tasks} onTaskClick={handleTaskClick} />
            )}
          </div>
        </div>
      )}

      {/* TAB 3: TIMELINE & DEPENDENCIES */}
      {mainTab === 'timeline' && (
        <div className="space-y-6 animate-fade-in">
          {/* Gantt Timeline */}
          <div className="space-y-2">
            <h3 className="text-xs font-mono uppercase tracking-wider text-purple-300 font-bold flex items-center gap-2">
              <GanttChartSquare className="w-4 h-4" />
              <span>Project Schedule Timeline</span>
            </h3>
            <div className="p-2 rounded-3xl saas-card">
              <GanttView tasks={tasks} onTaskClick={handleTaskClick} />
            </div>
          </div>

          {/* Dependency Graph */}
          <div className="space-y-2">
            <h3 className="text-xs font-mono uppercase tracking-wider text-indigo-300 font-bold flex items-center gap-2">
              <Layers className="w-4 h-4" />
              <span>Dependency Architecture</span>
            </h3>
            <div className="p-4 rounded-3xl saas-card">
              {depGraph ? (
                <DependencyGraphView graph={depGraph} />
              ) : (
                <div className="p-8 text-center text-xs text-zinc-500 font-mono">
                  Loading dependency topology...
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ANALYTICS */}
      {mainTab === 'analytics' && (
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Velocity & Status Breakdown */}
            <div className="p-6 rounded-3xl saas-card space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-400" />
                <span>Task Distribution</span>
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-300">
                  <span>Completed</span>
                  <span className="font-mono font-bold text-emerald-400">{completedCount}</span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${tasks.length ? (completedCount/tasks.length)*100 : 0}%` }} />
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-300">
                  <span>In Progress</span>
                  <span className="font-mono font-bold text-indigo-400">{inProgressCount}</span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${tasks.length ? (inProgressCount/tasks.length)*100 : 0}%` }} />
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-300">
                  <span>Blocked</span>
                  <span className="font-mono font-bold text-rose-400">{blockedCount}</span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-rose-500 h-full rounded-full" style={{ width: `${tasks.length ? (blockedCount/tasks.length)*100 : 0}%` }} />
                </div>
              </div>
            </div>

            {/* Team Member Workload Allocation */}
            <div className="p-6 rounded-3xl saas-card space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-400" />
                <span>Team Workload Allocation</span>
              </h3>
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {Object.entries(assigneeWorkload).map(([name, count]) => (
                  <div key={name} className="flex items-center justify-between p-2.5 rounded-2xl bg-[#121020]/60 border border-white/[0.04]">
                    <span className="text-xs font-medium text-zinc-200">{name}</span>
                    <span className="text-xs font-mono font-bold text-purple-300 px-2 py-0.5 rounded-full bg-purple-950/60 border border-purple-800/40">
                      {count} {count === 1 ? 'task' : 'tasks'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PROJECT CHECKLIST */}
      {mainTab === 'checklist' && (
        <div className="space-y-4 animate-fade-in max-w-4xl">
          <ChecklistWidget
            projectId={project.id}
            title={`${project.name} Checklist`}
            onTaskClick={handleTaskClick}
          />
        </div>
      )}

      {/* TAB 5: LIVE ACTIVITY FEED */}
      {mainTab === 'activity' && (
        <div className="space-y-4 animate-fade-in">
          <div className="p-4 rounded-3xl saas-card flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ActivityIcon className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">Live Project Activity Stream</span>
            </div>
            <span className="text-[11px] font-mono text-zinc-400">
              {isLive ? '● Realtime feed connected' : '○ Offline feed'}
            </span>
          </div>

          <div className="space-y-2">
            {activities.length === 0 ? (
              <div className="p-12 text-center text-xs text-zinc-500 font-mono saas-card rounded-3xl">
                No real-time activities recorded in this session yet. Actions will stream here automatically.
              </div>
            ) : (
              activities.map((act) => (
                <div
                  key={act.id}
                  className="p-4 rounded-2xl bg-[#121020]/70 border border-white/[0.06] flex items-start justify-between gap-4 hover:border-purple-500/30 transition-all animate-fade-in"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase ${
                        act.badgeColor === 'emerald'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : act.badgeColor === 'rose'
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : act.badgeColor === 'blue'
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                      }`}>
                        {act.title}
                      </span>
                      <span className="text-xs text-zinc-300 font-medium">{act.description}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-mono">
                      <span>by <strong className="text-zinc-400">{act.actor}</strong></span>
                      <span>•</span>
                      <span>{act.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Task Detail Drawer */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        isOpen={isTaskDrawerOpen}
        onClose={() => {
          setIsTaskDrawerOpen(false);
          setSelectedTaskId(null);
          loadProject();
        }}
      />

      {/* Task Create Modal */}
      <TaskCreateModal
        isOpen={isCreateTaskOpen}
        onClose={() => {
          setIsCreateTaskOpen(false);
          loadProject();
        }}
      />
    </div>
  );
};

export default ProjectDetailPage;
