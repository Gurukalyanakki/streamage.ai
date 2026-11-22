import React, { useState, useMemo } from 'react';
import { useBlockers, useBlockerMetrics } from '../hooks/useBlockers';
import { Blocker } from '../types';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { MarkBlockedModal } from '../features/blockers/MarkBlockedModal';
import { BlockerDetailModal } from '../features/blockers/BlockerDetailModal';
import { AIBlockerPredictionWidget } from '../features/blockers/AIBlockerPredictionWidget';
import { TaskDetailDrawer } from '../features/tasks/TaskDetailDrawer';

import {
  AlertTriangle, RefreshCw,
  Search, Plus, Clock, Building2,
  Flame, BarChart3, ChevronRight, CheckCircle2, Zap
} from 'lucide-react';

export const Blockers: React.FC = () => {
  const { data: metrics, isLoading: isMetricsLoading, refetch: refetchMetrics } = useBlockerMetrics();
  const { data: blockers = [], isLoading: isBlockersLoading, refetch: refetchBlockers } = useBlockers();

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');

  // Modals
  const [isMarkBlockedOpen, setIsMarkBlockedOpen] = useState(false);
  const [selectedBlocker, setSelectedBlocker] = useState<Blocker | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const handleRefresh = () => {
    refetchMetrics();
    refetchBlockers();
  };

  // Filtered blockers
  const filteredBlockers = useMemo(() => {
    return blockers.filter((b) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = b.title.toLowerCase().includes(q);
        const matchesDesc = b.description?.toLowerCase().includes(q);
        const matchesCode = b.task?.task_code?.toLowerCase().includes(q);
        const matchesTaskTitle = b.task?.title?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesCode && !matchesTaskTitle) {
          return false;
        }
      }

      // Status
      if (statusFilter !== 'ALL') {
        const bStatus = String(b.status).toUpperCase();
        if (statusFilter === 'OPEN' && !['OPEN', 'ACTIVE', 'INVESTIGATING'].includes(bStatus)) return false;
        if (statusFilter === 'IN_PROGRESS' && !['IN_PROGRESS', 'INVESTIGATING', 'MITIGATED'].includes(bStatus)) return false;
        if (statusFilter === 'RESOLVED' && !['RESOLVED'].includes(bStatus)) return false;
      }

      // Severity
      if (severityFilter !== 'ALL') {
        if (String(b.severity).toUpperCase() !== severityFilter.toUpperCase()) return false;
      }

      // Department
      if (departmentFilter !== 'ALL') {
        if (b.task?.department?.name !== departmentFilter && String(b.task?.department_id) !== departmentFilter) {
          return false;
        }
      }

      return true;
    });
  }, [blockers, searchQuery, statusFilter, severityFilter, departmentFilter]);

  // Unique departments for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    blockers.forEach((b) => {
      if (b.task?.department?.name) set.add(b.task.department.name);
    });
    return Array.from(set);
  }, [blockers]);

  const getSeverityBadge = (severity: string) => {
    const s = String(severity).toUpperCase();
    switch (s) {
      case 'CRITICAL':
        return <Badge variant="rose" size="sm">CRITICAL</Badge>;
      case 'HIGH':
        return <Badge variant="rose" size="sm">HIGH</Badge>;
      case 'MEDIUM':
        return <Badge variant="amber" size="sm">MEDIUM</Badge>;
      case 'LOW':
        return <Badge variant="indigo" size="sm">LOW</Badge>;
      default:
        return <Badge variant="zinc" size="sm">{severity}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    const s = String(status).toUpperCase();
    if (s === 'RESOLVED') {
      return <Badge variant="emerald" size="sm">RESOLVED</Badge>;
    }
    if (s === 'IN_PROGRESS' || s === 'INVESTIGATING' || s === 'MITIGATED') {
      return <Badge variant="amber" size="sm">IN PROGRESS</Badge>;
    }
    return <Badge variant="rose" size="sm">OPEN</Badge>;
  };

  const getAgeString = (dateStr: string) => {
    try {
      const created = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - created.getTime();
      const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffHrs / 24);

      if (diffDays > 0) return `${diffDays}d ago`;
      if (diffHrs > 0) return `${diffHrs}h ago`;
      return `${Math.max(1, Math.floor(diffMs / (1000 * 60)))}m ago`;
    } catch {
      return 'Just now';
    }
  };

  return (
    <div className="space-y-6 pb-16 text-left animate-fade-in">
      {/* Hero Header */}
      <div className="p-6 md:p-8 rounded-3xl saas-card-glow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="landing-status-capsule cursor-default">
            <Zap className="w-3.5 h-3.5 text-purple-400" />
            <span className="text-[11px] font-mono font-bold tracking-wider text-purple-300 uppercase">
              COE GOVERNANCE
            </span>
            <span className="w-1 h-1 rounded-full bg-zinc-600"></span>
            <span className="text-xs font-mono font-semibold text-purple-200">
              Real-Time Bottleneck Radar
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <AlertTriangle className="w-6 h-6 text-rose-400" />
            Blocker Management & Prediction Center
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 max-w-3xl leading-relaxed font-normal">
            Operational bottleneck triage, root-cause resolution workflows, and statistical AI delay prediction.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleRefresh}
            isLoading={isMetricsLoading || isBlockersLoading}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>

          <Button
            size="sm"
            variant="danger"
            onClick={() => setIsMarkBlockedOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Log Blocker
          </Button>
        </div>
      </div>

      {/* 5 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Blockers */}
        <Card className="border-white/12">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider font-mono">Total Blockers</span>
            <div className="p-2 rounded-2xl bg-purple-950/50 text-purple-300 border border-purple-800/40 shadow-[0_0_12px_rgba(168,85,247,0.2)]">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-white tracking-tight">
              {metrics?.total_blockers ?? blockers.length}
            </span>
            <span className="text-xs text-zinc-400 font-mono">All Time</span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">Logged operational bottlenecks</p>
        </Card>

        {/* Open Blockers */}
        <Card className="border-amber-500/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-200 uppercase tracking-wider font-mono">Open Blockers</span>
            <div className="p-2 rounded-2xl bg-amber-950/50 text-amber-300 border border-amber-800/40 shadow-[0_0_12px_rgba(251,191,36,0.2)]">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-amber-300 tracking-tight">
              {metrics?.open_blockers ?? blockers.filter(b => String(b.status).toUpperCase() !== 'RESOLVED').length}
            </span>
            <span className="text-xs text-amber-300 font-medium font-mono">Active</span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">Active execution stalls</p>
        </Card>

        {/* Critical Blockers */}
        <Card className="border-rose-500/35 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-200 uppercase tracking-wider font-mono">Critical Blockers</span>
            <div className="p-2 rounded-2xl bg-rose-950/50 text-rose-300 border border-rose-800/40 shadow-[0_0_12px_rgba(244,63,94,0.2)]">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-rose-300 tracking-tight">
              {metrics?.critical_blockers ?? blockers.filter(b => String(b.severity).toUpperCase() === 'CRITICAL' && String(b.status).toUpperCase() !== 'RESOLVED').length}
            </span>
            <Badge variant="rose" size="sm">Urgent</Badge>
          </div>
          <p className="text-xs text-zinc-400 mt-1">High SLA impact risk</p>
        </Card>

        {/* Overdue Blockers */}
        <Card className="border-purple-500/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-200 uppercase tracking-wider font-mono">Overdue Blockers</span>
            <div className="p-2 rounded-2xl bg-purple-950/50 text-purple-300 border border-purple-800/40 shadow-[0_0_12px_rgba(168,85,247,0.2)]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-purple-200 tracking-tight">
              {metrics?.overdue_blockers ?? 0}
            </span>
            <span className="text-xs text-purple-300 font-medium font-mono">Elapsed</span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">Resolution SLA exceeded</p>
        </Card>

        {/* Blockers by Department */}
        <Card className="border-fuchsia-500/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-fuchsia-200 uppercase tracking-wider font-mono">By Department</span>
            <div className="p-2 rounded-2xl bg-fuchsia-950/50 text-fuchsia-300 border border-fuchsia-800/40 shadow-[0_0_12px_rgba(232,121,249,0.2)]">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 space-y-1 max-h-16 overflow-y-auto pr-1">
            {metrics?.blockers_by_department && metrics.blockers_by_department.length > 0 ? (
              metrics.blockers_by_department.map((d) => (
                <div key={d.department_id} className="flex items-center justify-between text-xs">
                  <span className="text-zinc-200 truncate max-w-[100px]">{d.department_code || d.department_name}</span>
                  <span className="font-mono font-bold text-fuchsia-300">{d.blocker_count} open</span>
                </div>
              ))
            ) : (
              <span className="text-xs text-zinc-500 italic">No department stalls</span>
            )}
          </div>
        </Card>
      </div>

      {/* AI Blocker Prediction Engine */}
      <AIBlockerPredictionWidget />

      {/* Filter Toolbar */}
      <div className="p-4 rounded-3xl saas-card flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-3 text-zinc-400" />
            <input
              type="text"
              placeholder="Search blocker title, task code, description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#121020]/60 backdrop-blur-xl border border-white/14 rounded-full pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 focus:bg-[#1a1630]/75"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-400 font-semibold uppercase text-[10px] font-mono">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#121020]/60 backdrop-blur-xl border border-white/14 text-white rounded-full px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500"
            >
              <option value="ALL" className="bg-[#121020]">All Statuses</option>
              <option value="OPEN" className="bg-[#121020]">Open & Active</option>
              <option value="IN_PROGRESS" className="bg-[#121020]">In Progress</option>
              <option value="RESOLVED" className="bg-[#121020]">Resolved</option>
            </select>
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-400 font-semibold uppercase text-[10px] font-mono">Severity:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-[#121020]/60 backdrop-blur-xl border border-white/14 text-white rounded-full px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500"
            >
              <option value="ALL" className="bg-[#121020]">All Severities</option>
              <option value="CRITICAL" className="bg-[#121020]">Critical</option>
              <option value="HIGH" className="bg-[#121020]">High</option>
              <option value="MEDIUM" className="bg-[#121020]">Medium</option>
              <option value="LOW" className="bg-[#121020]">Low</option>
            </select>
          </div>

          {/* Department Filter */}
          {departments.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-400 font-semibold uppercase text-[10px] font-mono">Dept:</span>
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="bg-[#121020]/60 backdrop-blur-xl border border-white/14 text-white rounded-full px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500"
              >
                <option value="ALL" className="bg-[#121020]">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d} className="bg-[#121020]">{d}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <span className="text-xs text-zinc-400 font-mono">
          Showing <span className="font-bold text-white">{filteredBlockers.length}</span> of {blockers.length} blockers
        </span>
      </div>

      {/* Blockers Feed List */}
      <div className="space-y-3">
        {filteredBlockers.length === 0 ? (
          <div className="p-12 text-center saas-card">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-white">No active blockers found</h3>
            <p className="text-xs text-zinc-400 mt-1">All work items are currently operating without identified impediments.</p>
          </div>
        ) : (
          filteredBlockers.map((blocker) => (
            <div
              key={blocker.id}
              onClick={() => setSelectedBlocker(blocker)}
              className="p-5 rounded-3xl saas-card cursor-pointer transition-all space-y-3 group"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {getSeverityBadge(blocker.severity)}
                  {getStatusBadge(blocker.status)}
                  <span className="text-xs px-2.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-zinc-300 font-mono">
                    {blocker.category || 'Technical'}
                  </span>
                  {blocker.task?.task_code && (
                    <span className="text-xs font-mono font-bold text-purple-300 bg-purple-950/60 px-2.5 py-0.5 rounded border border-purple-800/40">
                      {blocker.task.task_code}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono">
                  <span>Reported {getAgeString(blocker.created_at || '')}</span>
                  {blocker.expected_delay_hours ? (
                    <span className="text-rose-400 font-semibold font-mono">
                      +{Math.round(blocker.expected_delay_hours / 24)}d SLA Delay
                    </span>
                  ) : null}
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">
                  {blocker.title}
                </h3>
                {blocker.description && (
                  <p className="text-xs text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                    {blocker.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/[0.08] text-xs text-zinc-400">
                <div className="flex items-center gap-3">
                  {blocker.reporter && (
                    <div className="flex items-center gap-1.5">
                      <Avatar name={blocker.reporter.full_name} size="xs" />
                      <span className="text-zinc-300">Reported by: {blocker.reporter.full_name}</span>
                    </div>
                  )}
                </div>

                <span className="text-xs text-purple-300 group-hover:text-purple-200 font-semibold flex items-center gap-1">
                  <span>View Details & Mitigate</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Mark Blocked Modal */}
      <MarkBlockedModal
        isOpen={isMarkBlockedOpen}
        onClose={() => setIsMarkBlockedOpen(false)}
        onSuccess={handleRefresh}
      />

      {/* Blocker Detail Modal */}
      <BlockerDetailModal
        blocker={selectedBlocker}
        isOpen={!!selectedBlocker}
        onClose={() => {
          setSelectedBlocker(null);
          handleRefresh();
        }}
        onSelectTask={(taskId) => setSelectedTaskId(taskId)}
      />

      {/* Task Detail Drawer */}
      <TaskDetailDrawer
        taskId={selectedTaskId}
        isOpen={!!selectedTaskId}
        onClose={() => {
          setSelectedTaskId(null);
          handleRefresh();
        }}
      />
    </div>
  );
};

export default Blockers;
