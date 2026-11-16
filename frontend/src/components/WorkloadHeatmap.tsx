import React, { useState } from 'react';
import { Users, AlertTriangle, ArrowRight, CheckCircle2, Sparkles, RefreshCw } from 'lucide-react';
import { WorkloadEmployeeCapacity, WorkloadRebalanceRecommendation } from '../types';
import { workloadApi } from '../services/workloadApi';

interface WorkloadHeatmapProps {
  employees: WorkloadEmployeeCapacity[];
  recommendations: WorkloadRebalanceRecommendation[];
  onRebalanceSuccess?: () => void;
}

export const WorkloadHeatmap: React.FC<WorkloadHeatmapProps> = ({
  employees,
  recommendations,
  onRebalanceSuccess
}) => {
  const [selectedRec, setSelectedRec] = useState<WorkloadRebalanceRecommendation | null>(null);
  const [executing, setExecuting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleExecute = async (rec: WorkloadRebalanceRecommendation) => {
    try {
      setExecuting(true);
      await workloadApi.executeRebalance(rec.task_ids, rec.to_user_id, rec.title);
      setSuccessMsg(`Successfully rebalanced tasks to ${rec.to_user_name}!`);
      setSelectedRec(null);
      if (onRebalanceSuccess) {
        onRebalanceSuccess();
      }
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error("Rebalance failed:", err);
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="space-y-6">
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Workforce Utilization Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {employees.map((emp) => {
          const isOver = emp.status === 'OVERLOADED';
          const isUnder = emp.status === 'UNDERUTILIZED';
          const barColor = isOver ? 'bg-rose-500' : isUnder ? 'bg-amber-500' : 'bg-emerald-500';
          const badgeColor = isOver ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : isUnder ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';

          return (
            <div
              key={emp.user_id}
              className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 hover:border-zinc-700 transition-all space-y-3 shadow-lg"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-sm text-zinc-100">{emp.full_name}</h4>
                  <p className="text-xs text-zinc-400">{emp.department_name} • {emp.role}</p>
                </div>
                <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${badgeColor}`}>
                  {emp.status}
                </span>
              </div>

              {/* Capacity bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-zinc-400">{emp.assigned_hours}h / {emp.capacity_hours}h</span>
                  <span className={`font-semibold ${isOver ? 'text-rose-400' : 'text-zinc-200'}`}>{emp.utilization_pct}%</span>
                </div>
                <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${barColor} transition-all duration-500 rounded-full`}
                    style={{ width: `${Math.min(100, emp.utilization_pct)}%` }}
                  />
                </div>
              </div>

              {/* Stats badges */}
              <div className="flex items-center gap-2 pt-1 text-[11px] font-mono text-zinc-400">
                <span className="bg-zinc-800/80 px-2 py-0.5 rounded border border-zinc-700/40">
                  {emp.active_task_count} active tasks
                </span>
                {emp.overdue_task_count > 0 && (
                  <span className="bg-rose-950/40 text-rose-300 px-2 py-0.5 rounded border border-rose-800/40">
                    {emp.overdue_task_count} overdue
                  </span>
                )}
                {emp.blocker_count > 0 && (
                  <span className="bg-amber-950/40 text-amber-300 px-2 py-0.5 rounded border border-amber-800/40">
                    {emp.blocker_count} blockers
                  </span>
                )}
              </div>

              {/* Skills tags */}
              {emp.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {emp.skills.slice(0, 3).map((s, idx) => (
                    <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-zinc-800/50 text-zinc-400 border border-zinc-700/30">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* AI Workload Rebalance Recommendations */}
      {recommendations.length > 0 && (
        <div className="p-5 rounded-2xl bg-gradient-to-b from-indigo-950/30 to-zinc-900/60 border border-indigo-500/20 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-zinc-100">AI Workload Rebalance Recommendations</h4>
                <p className="text-xs text-zinc-400">Autonomous capacity balancing based on employee skill match & SLA deadlines</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-zinc-100">{rec.title}</span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-950/60 text-indigo-300 border border-indigo-800/40">
                      {rec.confidence}% Confidence
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">{rec.description}</p>
                  <p className="text-xs text-zinc-500 font-mono italic">{rec.reasoning}</p>

                  <div className="flex items-center gap-4 text-xs font-mono pt-1 text-zinc-300">
                    <span className="text-rose-400">
                      {rec.from_user_name}: {rec.from_utilization_before}% → {rec.from_utilization_after}%
                    </span>
                    <span>•</span>
                    <span className="text-emerald-400">
                      {rec.to_user_name}: {rec.to_utilization_before}% → {rec.to_utilization_after}%
                    </span>
                  </div>
                </div>

                <button
                  disabled={executing}
                  onClick={() => handleExecute(rec)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl transition-colors shadow-lg shadow-indigo-600/20 shrink-0 flex items-center gap-2"
                >
                  {executing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Execute Rebalance</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
