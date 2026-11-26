import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ShieldAlert,
  Users,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Layers,
  ArrowRight,
  Sparkles,
  Zap,
  Clock,
  AlertOctagon,
  FileCheck,
  RefreshCw
} from 'lucide-react';
import { coeApi } from '../../services/coeApi';
import { COEExecutiveOverviewResponse } from '../../types';

export const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<COEExecutiveOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await coeApi.getOverview();
      setData(res);
    } catch (err) {
      console.error("Failed to load COE overview:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-zinc-400 font-mono">Loading COE Command Center Telemetry...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-24 text-center text-zinc-400">
        Failed to load COE Command Center data.
      </div>
    );
  }

  const { health } = data;
  const isHealthy = health.overall_health_score >= 80;
  const isModerate = health.overall_health_score >= 65 && health.overall_health_score < 80;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner / Hero */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-indigo-950/40 via-zinc-900/60 to-zinc-900/60 border border-indigo-500/20 shadow-2xl backdrop-blur-md">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-100">COE Command Center</h1>
              <p className="text-xs text-zinc-400 font-mono">High-Altitude Operational Health & Governance Intelligence</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
            title="Refresh Telemetry"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('/app/workload')}
            className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-colors flex items-center gap-2"
          >
            <Users className="w-4 h-4" />
            <span>Workforce Capacity</span>
          </button>
          <button
            onClick={() => navigate('/app/executive')}
            className="px-4 py-2.5 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold border border-zinc-700/50 transition-colors flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>Executive Brief</span>
          </button>
        </div>
      </div>

      {/* Operational Health Composite Score Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Composite Meter Card */}
        <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Composite Operational Health</span>
            <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full font-bold border ${
              isHealthy ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : isModerate ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}>
              {health.status_label}
            </span>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="text-5xl font-black font-mono text-zinc-100 tracking-tight">
              {health.overall_health_score}
            </span>
            <span className="text-zinc-500 font-mono text-sm">/ 100</span>
            <div className={`flex items-center gap-1 text-xs font-mono font-semibold ml-auto ${
              health.trend === 'IMPROVING' ? 'text-emerald-400' : 'text-zinc-400'
            }`}>
              {health.trend === 'IMPROVING' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{health.trend}</span>
            </div>
          </div>

          {/* Breakdown bars */}
          <div className="space-y-3 pt-2 border-t border-zinc-800/60 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between text-zinc-400">
                <span>SLA Compliance Rate</span>
                <span className="font-mono font-semibold text-zinc-200">{health.sla_performance_pct}%</span>
              </div>
              <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${health.sla_performance_pct}%` }} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-zinc-400">
                <span>Dependency Network Health</span>
                <span className="font-mono font-semibold text-zinc-200">{health.dependency_health_pct}%</span>
              </div>
              <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${health.dependency_health_pct}%` }} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-zinc-400">
                <span>Workload Balance Index</span>
                <span className="font-mono font-semibold text-zinc-200">{health.workload_balance_pct}%</span>
              </div>
              <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${health.workload_balance_pct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Explainable Positive Contributors */}
        <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4" />
            <span>Positive Health Drivers</span>
          </div>
          <div className="space-y-2.5">
            {health.positive_contributors?.map((pos, idx) => (
              <div key={idx} className="p-3 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-300">{pos.category}</span>
                  <span className="font-mono text-emerald-400 font-bold">+{pos.score_delta} pts</span>
                </div>
                <p className="text-xs text-zinc-300">{pos.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Explainable Negative Contributors & Risks */}
        <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4" />
            <span>Negative Drag & SLA Risks</span>
          </div>
          <div className="space-y-2.5">
            {health.negative_contributors?.map((neg, idx) => (
              <div key={idx} className="p-3 rounded-2xl bg-rose-950/20 border border-rose-500/20 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-rose-300">{neg.category}</span>
                  <span className="font-mono text-rose-400 font-bold">{neg.score_delta} pts</span>
                </div>
                <p className="text-xs text-zinc-300">{neg.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Telemetry Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-zinc-400 font-mono">Active Tasks</div>
          <div className="text-2xl font-bold font-mono text-zinc-100">{data.active_tasks}</div>
          <div className="text-[11px] text-zinc-500">{data.critical_tasks} Critical priority</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-amber-400 font-mono">SLA At Risk (&lt;24h)</div>
          <div className="text-2xl font-bold font-mono text-amber-300">{data.sla_at_risk}</div>
          <div className="text-[11px] text-zinc-500">Approaching breach</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-rose-400 font-mono">SLA Breached</div>
          <div className="text-2xl font-bold font-mono text-rose-400">{data.sla_breached}</div>
          <div className="text-[11px] text-zinc-500">Requires fast-track</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-rose-400 font-mono">Active Blockers</div>
          <div className="text-2xl font-bold font-mono text-rose-300">{data.active_blockers}</div>
          <div className="text-[11px] text-zinc-500">{data.critical_blockers} Critical severity</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-indigo-400 font-mono">Cross-Dept Deps</div>
          <div className="text-2xl font-bold font-mono text-indigo-300">{data.cross_department_dependencies}</div>
          <div className="text-[11px] text-zinc-500">DAG mapped edges</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-blue-400 font-mono">Workload Overload</div>
          <div className="text-2xl font-bold font-mono text-blue-300">{data.workload_imbalance_count}</div>
          <div className="text-[11px] text-zinc-500">&gt;100% capacity users</div>
        </div>
      </div>

      {/* Departments Health Summary */}
      <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-base text-zinc-100">Departmental Health & Operations</h3>
            <p className="text-xs text-zinc-400">Cross-department comparison and bottleneck index</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.departments_summary?.map((dept) => (
            <div
              key={dept.department_id}
              className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 hover:border-zinc-700 transition-colors space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-sm text-zinc-100">{dept.name}</h4>
                  <span className="text-[11px] font-mono text-zinc-500">{dept.code} • {dept.employee_count} members</span>
                </div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700/50">
                  {dept.health_score} / 100
                </span>
              </div>

              <div className="flex items-center justify-between text-xs font-mono text-zinc-400 pt-2 border-t border-zinc-800/60">
                <span>{dept.active_tasks} active tasks</span>
                <span className={dept.open_blockers > 0 ? 'text-rose-400' : 'text-zinc-500'}>
                  {dept.open_blockers} open blocker(s)
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
