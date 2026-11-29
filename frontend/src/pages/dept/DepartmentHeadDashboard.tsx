import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Users,
  AlertOctagon,
  TrendingUp,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { coeApi } from '../../services/coeApi';
import { Task, Blocker, Department } from '../../types';

export const DepartmentHeadDashboard: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [blockers, setBlockers] = useState<Blocker[]>([]);
  const [healthScore, setHealthScore] = useState<number>(88);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const [tRes, bRes, hRes] = await Promise.all([
        apiClient.get<Task[]>('/tasks'),
        apiClient.get<Blocker[]>('/blockers'),
        coeApi.getOperationalHealth()
      ]);
      setTasks(tRes.data || []);
      setBlockers(bRes.data || []);
      if (hRes) {
        setHealthScore(hRes.overall_health_score);
      }
    } catch (err) {
      console.error("Failed to load Department Head telemetry:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const activeTasks = tasks.filter((t) => t.status !== 'Completed');
  const criticalTasks = activeTasks.filter((t) => t.priority === 'Critical' || t.priority === 'High');
  const openBlockers = blockers.filter((b) => b.status === 'OPEN' || b.status === 'IN_PROGRESS');

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-cyan-950/40 via-zinc-900/60 to-zinc-900/60 border border-cyan-500/20 shadow-2xl backdrop-blur-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-100">Department Command & Control</h1>
              <p className="text-xs text-zinc-400 font-mono">Team capacity, project delivery pacing & blocker resolution</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('/app/workload')}
            className="px-4 py-2.5 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/20 transition-colors flex items-center gap-2"
          >
            <Users className="w-4 h-4" />
            <span>Team Capacity</span>
          </button>
          <button
            onClick={() => navigate('/app/blockers')}
            className="px-4 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700/50 transition-colors flex items-center gap-2"
          >
            <AlertOctagon className="w-4 h-4 text-rose-400" />
            <span>Blocker Triage ({openBlockers.length})</span>
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-zinc-400 font-mono">Active Deliverables</div>
          <div className="text-3xl font-bold font-mono text-zinc-100">{activeTasks.length}</div>
          <div className="text-[11px] text-zinc-500">{criticalTasks.length} high priority</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-rose-400 font-mono">Open Blockers</div>
          <div className="text-3xl font-bold font-mono text-rose-400">{openBlockers.length}</div>
          <div className="text-[11px] text-zinc-500">Requires triage & unblocking</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-emerald-400 font-mono">Health Score</div>
          <div className="text-3xl font-bold font-mono text-emerald-400">{healthScore} / 100</div>
          <div className="text-[11px] text-zinc-500">Department index</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-indigo-400 font-mono">Completion Rate</div>
          <div className="text-3xl font-bold font-mono text-indigo-300">
            {tasks.length ? Math.round(((tasks.length - activeTasks.length) / tasks.length) * 100) : 0}%
          </div>
          <div className="text-[11px] text-zinc-500">Current cycle</div>
        </div>
      </div>

      {/* Active High Priority Tasks */}
      <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base text-zinc-100">Critical & High Priority Workflows</h3>
          <button
            onClick={() => navigate('/app/tasks')}
            className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium"
          >
            <span>View all tasks</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-3">
          {criticalTasks.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 hover:border-zinc-700 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-950/50 px-2 py-0.5 rounded border border-cyan-800/40">
                    {t.task_code}
                  </span>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    t.priority === 'Critical' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {t.priority}
                  </span>
                  <span className="text-xs text-zinc-400 font-mono">
                    Assignee: {t.assignee?.full_name || 'Unassigned'}
                  </span>
                </div>
                <h4 className="font-semibold text-sm text-zinc-100">{t.title}</h4>
              </div>

              <div className="flex items-center gap-3 text-xs font-mono text-zinc-400 shrink-0">
                <span>{t.estimated_hours}h est</span>
                <span className={`px-2 py-0.5 rounded ${t.status === 'Blocked' ? 'bg-rose-950 text-rose-400 font-bold' : 'bg-zinc-800 text-zinc-300'}`}>
                  {t.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
