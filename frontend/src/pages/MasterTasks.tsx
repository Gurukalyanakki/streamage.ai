import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTasks } from '../hooks/useTasks';
import { authApi } from '../services/authApi';
import { taskApi } from '../services/taskApi';
import { Department, Project, User } from '../types';
import { KanbanBoard } from '../features/tasks/KanbanBoard';
import { ListView } from '../features/tasks/ListView';
import { TableView } from '../features/tasks/TableView';
import { CalendarView } from '../features/tasks/CalendarView';
import { GanttView } from '../features/tasks/GanttView';
import { TaskDetailDrawer } from '../features/tasks/TaskDetailDrawer';
import { TaskCreateModal } from '../features/tasks/TaskCreateModal';
import { ActionGuard } from '../components/ActionGuard';
import { PERMISSIONS } from '../features/auth/permissions';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/ToastContext';
import {
  Kanban,
  List,
  Table,
  Calendar,
  Clock,
  Plus,
  Search,
  RefreshCw,
  Filter,
  Eye,
  Bookmark,
  CheckSquare,
  Sparkles,
  Download,
  CheckCircle2
} from 'lucide-react';

export const MasterTasks: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const initialView = (searchParams.get('view') as any) || 'board';
  const initialStatus = searchParams.get('status') || '';
  const initialPriority = searchParams.get('priority') || '';
  const initialTaskId = searchParams.get('taskId') ? parseInt(searchParams.get('taskId')!) : null;

  const [viewMode, setViewMode] = useState<'board' | 'list' | 'table' | 'calendar' | 'gantt'>(initialView);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(initialTaskId);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createDefaultStatus, setCreateDefaultStatus] = useState<string>('NOT_STARTED');

  // Filter Popover state
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isDisplayOpen, setIsDisplayOpen] = useState(false);
  const [isSavedViewsOpen, setIsSavedViewsOpen] = useState(false);

  // Filters State
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [priorityFilter, setPriorityFilter] = useState<string>(initialPriority);
  const [departmentFilter, setDepartmentFilter] = useState<string>('');
  const [projectFilter, setProjectFilter] = useState<string>('');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('');

  // Display Options
  const [displayFields, setDisplayFields] = useState({
    priority: true,
    assignee: true,
    dueDate: true,
    department: true,
    progress: true,
    blocker: true,
    aiRisk: true
  });

  // Bulk Selection State
  const [selectedTaskIds, setSelectedTaskIds] = useState<number[]>([]);

  // Metadata
  const [departments, setDepartments] = useState<Department[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    authApi.getPublicDepartments().then(setDepartments).catch(console.error);
    taskApi.getEmployeesByDepartment().then(setUsers).catch(console.error);
    taskApi.getProjects().then(setProjects).catch(console.error);
  }, []);

  // Sync state to URL search params
  const updateUrlParams = (newView?: string, newStatus?: string, newPriority?: string) => {
    const params: Record<string, string> = {};
    const v = newView !== undefined ? newView : viewMode;
    const s = newStatus !== undefined ? newStatus : statusFilter;
    const p = newPriority !== undefined ? newPriority : priorityFilter;

    if (v) params.view = v;
    if (s) params.status = s;
    if (p) params.priority = p;
    setSearchParams(params, { replace: true });
  };

  const handleViewChange = (v: 'board' | 'list' | 'table' | 'calendar' | 'gantt') => {
    setViewMode(v);
    updateUrlParams(v, undefined, undefined);
  };

  // Active filter count calculation
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (statusFilter) count++;
    if (priorityFilter) count++;
    if (departmentFilter) count++;
    if (projectFilter) count++;
    if (assigneeFilter) count++;
    return count;
  }, [statusFilter, priorityFilter, departmentFilter, projectFilter, assigneeFilter]);

  // Query tasks
  const {
    data: tasks = [],
    isLoading,
    refetch,
  } = useTasks({
    search: search || undefined,
    status: statusFilter || undefined,
    priority: priorityFilter || undefined,
    department_id: departmentFilter ? parseInt(departmentFilter) : undefined,
    project_id: projectFilter ? parseInt(projectFilter) : undefined,
    assignee_id: assigneeFilter ? parseInt(assigneeFilter) : undefined,
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
  };

  const handleApplySavedView = (viewKey: string) => {
    if (viewKey === 'L1_TASKS') {
      setPriorityFilter('L1');
      setStatusFilter('');
      updateUrlParams(undefined, '', 'L1');
    } else if (viewKey === 'BLOCKED_TASKS') {
      setStatusFilter('Blocked');
      setPriorityFilter('');
      updateUrlParams(undefined, 'Blocked', '');
    } else if (viewKey === 'IN_PROGRESS') {
      setStatusFilter('In Progress');
      setPriorityFilter('');
      updateUrlParams(undefined, 'In Progress', '');
    }
    setIsSavedViewsOpen(false);
    toast(`Applied saved view: ${viewKey}`, { type: 'info' });
  };

  const handleClearFilters = () => {
    setStatusFilter('');
    setPriorityFilter('');
    setDepartmentFilter('');
    setProjectFilter('');
    setAssigneeFilter('');
    setSearch('');
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  const handleExportTasksCSV = () => {
    const headers = ['Task Code', 'Title', 'Status', 'Priority', 'Department', 'Assignee', 'Due Date'];
    const rows = tasks.map((t) => [
      t.task_code || `#${t.id}`,
      `"${t.title.replace(/"/g, '""')}"`,
      t.status,
      t.priority,
      `"${t.department?.name || 'N/A'}"`,
      `"${t.assignee?.full_name || 'Unassigned'}"`,
      t.sla_due_date ? new Date(t.sla_due_date).toLocaleDateString() : 'None'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `streamage_tasks_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast('Tasks CSV Exported', { type: 'success' });
  };

  const handleBulkStatusChange = async (newStatus: string) => {
    if (selectedTaskIds.length === 0) return;
    try {
      await Promise.all(selectedTaskIds.map((id) => taskApi.patchTaskStatus(id, newStatus)));
      toast(`Updated ${selectedTaskIds.length} tasks to ${newStatus}`, { type: 'success' });
      setSelectedTaskIds([]);
      refetch();
    } catch (err) {
      toast('Bulk status update failed', { type: 'error' });
    }
  };

  const handleBulkPriorityChange = async (newPriority: string) => {
    if (selectedTaskIds.length === 0) return;
    try {
      await Promise.all(selectedTaskIds.map((id) => taskApi.patchTaskPriority(id, newPriority)));
      toast(`Updated ${selectedTaskIds.length} tasks to ${newPriority}`, { type: 'success' });
      setSelectedTaskIds([]);
      refetch();
    } catch (err) {
      toast('Bulk priority update failed', { type: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in text-left pb-16">
      {/* Header Bar */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="landing-status-capsule cursor-default">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
              LIFECYCLE ENGINE
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              {tasks.length} {tasks.length === 1 ? 'Work Item' : 'Work Items'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Master Tasks Workspace</h1>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-normal">
            Unified single-source-of-truth task lifecycle and execution management.
          </p>
        </div>

        {/* View Mode Switcher + Create Action */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="p-1.5 bg-white/[0.06] border border-white/14 backdrop-blur-xl rounded-full flex items-center gap-1 shadow-inner">
            {[
              { key: 'board', label: 'Board', icon: Kanban },
              { key: 'list', label: 'List', icon: List },
              { key: 'table', label: 'Table', icon: Table },
              { key: 'calendar', label: 'Calendar', icon: Calendar },
              { key: 'gantt', label: 'Timeline', icon: Clock },
            ].map((v) => {
              const Icon = v.icon;
              const isActive = viewMode === v.key;
              return (
                <button
                  key={v.key}
                  onClick={() => handleViewChange(v.key as any)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(168,85,247,0.4)] border border-white/20'
                      : 'text-zinc-300 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{v.label}</span>
                </button>
              );
            })}
          </div>

          <ActionGuard permission={PERMISSIONS.TASK_CREATE}>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setCreateDefaultStatus('NOT_STARTED');
                setIsCreateOpen(true);
              }}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              Create Task
            </Button>
          </ActionGuard>
        </div>
      </div>

      {/* Filter & Controls Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/[0.08] pb-3 text-xs">
        {/* Left: Search + Filter Popover + Saved Views */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-2.5 text-zinc-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search work items..."
              className="w-48 sm:w-60 bg-[#121020]/60 backdrop-blur-xl border border-white/14 rounded-full pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 focus:bg-[#1a1630]/75"
            />
          </form>

          {/* Filter Popover Button */}
          <div className="relative">
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`px-4 py-1.5 rounded-full border transition-colors flex items-center gap-1.5 cursor-pointer backdrop-blur-md ${
                activeFilterCount > 0
                  ? 'bg-purple-950/80 border-purple-500/50 text-purple-200 font-semibold shadow-[0_0_15px_rgba(168,85,247,0.25)]'
                  : 'bg-white/[0.06] border-white/14 text-zinc-300 hover:text-white hover:bg-white/[0.12]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter {activeFilterCount > 0 ? `· ${activeFilterCount}` : ''}</span>
            </button>

            {/* Filter Popover Dropdown */}
            {isFilterOpen && (
              <div className="absolute left-0 top-full mt-2 w-72 p-4 bg-[#141224]/95 border border-purple-500/30 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_30px_rgba(168,85,247,0.2)] z-40 space-y-3 text-left animate-fade-in backdrop-blur-3xl">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                  <span className="font-bold text-white text-xs">Filters</span>
                  <button onClick={handleClearFilters} className="text-[10px] font-mono text-zinc-400 hover:text-rose-400 cursor-pointer">
                    Reset
                  </button>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-[10px] font-mono text-zinc-300 uppercase mb-1 font-semibold">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      updateUrlParams(undefined, e.target.value, undefined);
                    }}
                    className="w-full bg-[#121020]/80 border border-white/14 rounded-xl p-2 text-xs text-white"
                  >
                    <option value="" className="bg-[#121020]">All Statuses</option>
                    <option value="Backlog" className="bg-[#121020]">Backlog</option>
                    <option value="To Do" className="bg-[#121020]">To Do</option>
                    <option value="In Progress" className="bg-[#121020]">In Progress</option>
                    <option value="In Review" className="bg-[#121020]">In Review</option>
                    <option value="Blocked" className="bg-[#121020]">Blocked</option>
                    <option value="Completed" className="bg-[#121020]">Completed</option>
                  </select>
                </div>

                {/* Priority */}
                <div>
                  <label className="block text-[10px] font-mono text-zinc-300 uppercase mb-1 font-semibold">Priority</label>
                  <select
                    value={priorityFilter}
                    onChange={(e) => {
                      setPriorityFilter(e.target.value);
                      updateUrlParams(undefined, undefined, e.target.value);
                    }}
                    className="w-full bg-[#121020]/80 border border-white/14 rounded-xl p-2 text-xs text-white"
                  >
                    <option value="" className="bg-[#121020]">All Priorities</option>
                    <option value="L1" className="bg-[#121020]">L1 — Critical</option>
                    <option value="L2" className="bg-[#121020]">L2 — High</option>
                    <option value="L3" className="bg-[#121020]">L3 — Standard</option>
                  </select>
                </div>

                {/* Department */}
                <div>
                  <label className="block text-[10px] font-mono text-zinc-300 uppercase mb-1 font-semibold">Department</label>
                  <select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="w-full bg-[#121020]/80 border border-white/14 rounded-xl p-2 text-xs text-white"
                  >
                    <option value="" className="bg-[#121020]">All Departments</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id} className="bg-[#121020]">{d.name}</option>
                    ))}
                  </select>
                </div>

                {/* Project */}
                <div>
                  <label className="block text-[10px] font-mono text-zinc-300 uppercase mb-1 font-semibold">Project</label>
                  <select
                    value={projectFilter}
                    onChange={(e) => setProjectFilter(e.target.value)}
                    className="w-full bg-[#121020]/80 border border-white/14 rounded-xl p-2 text-xs text-white"
                  >
                    <option value="" className="bg-[#121020]">All Projects</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#121020]">{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Saved Views Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsSavedViewsOpen(!isSavedViewsOpen)}
              className="px-4 py-1.5 rounded-full bg-white/[0.06] border border-white/14 text-zinc-300 hover:text-white hover:bg-white/[0.12] transition-colors flex items-center gap-1.5 cursor-pointer backdrop-blur-md"
            >
              <Bookmark className="w-3.5 h-3.5 text-purple-400" />
              <span>Saved Views</span>
            </button>

            {isSavedViewsOpen && (
              <div className="absolute left-0 top-full mt-2 w-56 p-2 bg-[#141224]/95 border border-purple-500/30 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_30px_rgba(168,85,247,0.2)] z-40 space-y-1 text-left animate-fade-in backdrop-blur-3xl">
                <button
                  onClick={() => handleApplySavedView('L1_TASKS')}
                  className="w-full px-3 py-2 rounded-2xl text-xs text-zinc-200 hover:bg-white/[0.1] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>My L1 Critical Tasks</span>
                  <span className="font-mono text-[10px] text-rose-300 font-bold">L1</span>
                </button>
                <button
                  onClick={() => handleApplySavedView('BLOCKED_TASKS')}
                  className="w-full px-3 py-2 rounded-2xl text-xs text-zinc-200 hover:bg-white/[0.1] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>Active Blocked Tasks</span>
                  <span className="font-mono text-[10px] text-amber-300 font-bold">Blocked</span>
                </button>
                <button
                  onClick={() => handleApplySavedView('IN_PROGRESS')}
                  className="w-full px-3 py-2 rounded-2xl text-xs text-zinc-200 hover:bg-white/[0.1] hover:text-white flex items-center justify-between cursor-pointer"
                >
                  <span>In Flight Work</span>
                  <span className="font-mono text-[10px] text-purple-300 font-bold">Active</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Export + Display Options + Refresh */}
        <div className="flex items-center gap-2">
          {/* Export Tasks Button */}
          <button
            onClick={handleExportTasksCSV}
            className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/14 text-zinc-300 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer backdrop-blur-md shadow-sm"
            title="Export Tasks as CSV"
          >
            <Download className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          {/* Display Options Menu */}
          <div className="relative">
            <button
              onClick={() => setIsDisplayOpen(!isDisplayOpen)}
              className="px-4 py-1.5 rounded-full bg-white/[0.06] border border-white/14 text-zinc-300 hover:text-white hover:bg-white/[0.12] transition-colors flex items-center gap-1.5 cursor-pointer backdrop-blur-md"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Display</span>
            </button>

            {isDisplayOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 p-3.5 bg-[#141224]/95 border border-purple-500/30 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_30px_rgba(168,85,247,0.2)] z-40 space-y-2 text-left animate-fade-in backdrop-blur-3xl">
                <span className="text-[10px] font-mono uppercase text-purple-300 font-bold block mb-1">Visible Card Metadata</span>
                {Object.keys(displayFields).map((field) => (
                  <label key={field} className="flex items-center justify-between text-xs text-zinc-200 cursor-pointer py-0.5">
                    <span className="capitalize">{field.replace(/([A-Z])/g, ' $1')}</span>
                    <input
                      type="checkbox"
                      checked={(displayFields as any)[field]}
                      onChange={() =>
                        setDisplayFields((prev) => ({ ...prev, [field]: !(prev as any)[field] }))
                      }
                      className="rounded border-white/20 bg-[#121020] text-purple-500 focus:ring-0"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => refetch()}
            className="p-2.5 rounded-full bg-white/[0.06] border border-white/14 text-zinc-300 hover:text-white hover:bg-white/[0.12] backdrop-blur-md transition-colors cursor-pointer shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-purple-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Contextual Bulk Action Bar */}
      {selectedTaskIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-purple-950/70 border border-purple-500/40 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 text-xs animate-fade-in shadow-[0_0_20px_rgba(168,85,247,0.25)]">
          <div className="flex items-center gap-2 text-purple-200 font-semibold">
            <CheckSquare className="w-4 h-4 text-purple-400" />
            <span>{selectedTaskIds.length} Task(s) Selected</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleBulkStatusChange('In Progress')}
              className="px-3 py-1 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold transition-colors cursor-pointer"
            >
              In Progress
            </button>
            <button
              onClick={() => handleBulkStatusChange('Done')}
              className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
            <button
              onClick={() => handleBulkPriorityChange('L1')}
              className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold transition-colors cursor-pointer"
            >
              Set L1 Critical
            </button>
            <button
              onClick={() => setSelectedTaskIds([])}
              className="px-3 py-1 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-zinc-300 hover:text-white cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* Main Multi-View Workspace */}
      <div className="min-h-[450px]">
        {viewMode === 'board' && (
          <KanbanBoard
            tasks={tasks}
            onTaskClick={(task) => setSelectedTaskId(typeof task === 'number' ? task : task.id)}
          />
        )}
        {viewMode === 'list' && (
          <ListView
            tasks={tasks}
            onTaskClick={(task) => setSelectedTaskId(typeof task === 'number' ? task : task.id)}
          />
        )}
        {viewMode === 'table' && (
          <TableView
            tasks={tasks}
            onTaskClick={(task) => setSelectedTaskId(typeof task === 'number' ? task : task.id)}
          />
        )}
        {viewMode === 'calendar' && (
          <CalendarView
            tasks={tasks}
            onTaskClick={(task) => setSelectedTaskId(typeof task === 'number' ? task : task.id)}
          />
        )}
        {viewMode === 'gantt' && (
          <GanttView
            tasks={tasks}
            onTaskClick={(task) => setSelectedTaskId(typeof task === 'number' ? task : task.id)}
          />
        )}
      </div>

      {/* Task Detail Drawer */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        isOpen={!!selectedTaskId}
        onClose={() => {
          setSelectedTaskId(null);
          refetch();
        }}
      />

      {/* Task Create Modal */}
      <TaskCreateModal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          refetch();
        }}
        defaultStatus={createDefaultStatus}
      />
    </div>
  );
};

export default MasterTasks;
