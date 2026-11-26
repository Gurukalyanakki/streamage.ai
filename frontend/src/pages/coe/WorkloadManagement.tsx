import React, { useEffect, useState } from 'react';
import { Users, Sparkles, Filter, RefreshCw } from 'lucide-react';
import { workloadApi } from '../../services/workloadApi';
import { CapacityPlanningResponse } from '../../types';
import { WorkloadHeatmap } from '../../components/WorkloadHeatmap';

export const WorkloadManagement: React.FC = () => {
  const [data, setData] = useState<CapacityPlanningResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCapacity = async () => {
    try {
      setLoading(true);
      const res = await workloadApi.getCapacityPlanning();
      setData(res);
    } catch (err) {
      console.error("Failed to load workload capacity:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCapacity();
  }, []);

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-zinc-400 font-mono">Analyzing workforce capacity & utilization...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-24 text-center text-zinc-400">
        Failed to load capacity planning data.
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-blue-950/40 via-zinc-900/60 to-zinc-900/60 border border-blue-500/20 shadow-2xl backdrop-blur-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-100">Workforce Capacity Planner</h1>
              <p className="text-xs text-zinc-400 font-mono">Dynamic workload allocation, burnout prevention & AI rebalancing</p>
            </div>
          </div>
        </div>

        <button
          onClick={loadCapacity}
          className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Refresh Workload"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-zinc-400 font-mono">Total Workforce</div>
          <div className="text-3xl font-bold font-mono text-zinc-100">{data.total_workforce}</div>
          <div className="text-[11px] text-zinc-500">Active personnel tracked</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-rose-400 font-mono">Overloaded Personnel</div>
          <div className="text-3xl font-bold font-mono text-rose-400">{data.overloaded_count}</div>
          <div className="text-[11px] text-zinc-500">&gt;100% capacity assigned</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-amber-400 font-mono">Underutilized Personnel</div>
          <div className="text-3xl font-bold font-mono text-amber-300">{data.underutilized_count}</div>
          <div className="text-[11px] text-zinc-500">&lt;55% capacity utilization</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-indigo-400 font-mono">Avg Utilization</div>
          <div className="text-3xl font-bold font-mono text-indigo-300">{data.average_utilization_pct}%</div>
          <div className="text-[11px] text-zinc-500">Across all departments</div>
        </div>
      </div>

      {/* Heatmap & AI Recommendations */}
      <WorkloadHeatmap
        employees={data.employees}
        recommendations={data.recommendations}
        onRebalanceSuccess={loadCapacity}
      />
    </div>
  );
};
