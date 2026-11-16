import React from 'react';
import { Layers, AlertTriangle, ArrowRight, ShieldAlert, CheckCircle2, GitCommit } from 'lucide-react';
import { DependencyGraphResponse } from '../types';

interface DependencyGraphViewProps {
  graph: DependencyGraphResponse;
}

export const DependencyGraphView: React.FC<DependencyGraphViewProps> = ({ graph }) => {
  return (
    <div className="space-y-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-zinc-400 font-mono">Total Graph Nodes</div>
          <div className="text-2xl font-bold text-zinc-100 font-mono">{graph.nodes.length}</div>
          <div className="text-xs text-zinc-500">Active dependencies mapped across projects</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-rose-400 font-mono">Blocked Dependency Chains</div>
          <div className="text-2xl font-bold text-rose-400 font-mono">{graph.blocked_chains_count}</div>
          <div className="text-xs text-zinc-500">Downstream tasks halted by upstream blockers</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-1">
          <div className="text-xs text-indigo-400 font-mono">Critical Path Tasks</div>
          <div className="text-2xl font-bold text-indigo-400 font-mono">{graph.critical_path_tasks.length}</div>
          <div className="text-xs text-zinc-500">Zero-slack tasks directly gating release targets</div>
        </div>
      </div>

      {/* Cross-Department Bottlenecks */}
      {graph.cross_department_bottlenecks?.length > 0 && (
        <div className="p-5 rounded-2xl bg-rose-950/20 border border-rose-500/20 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-300 uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span>Cross-Department Bottlenecks Detected</span>
          </div>
          <div className="space-y-2">
            {graph.cross_department_bottlenecks.map((b, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 flex items-center justify-between text-xs text-zinc-300">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-rose-400">{b.upstream_task} ({b.upstream_dept})</span>
                  <ArrowRight className="w-4 h-4 text-zinc-500" />
                  <span className="font-mono text-zinc-300">{b.downstream_task} ({b.downstream_dept})</span>
                </div>
                <span className="text-zinc-500">{b.risk_impact}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visual Dependency Chain Cards */}
      <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-semibold text-sm text-zinc-100">Live Dependency Graph Topology</h4>
            <p className="text-xs text-zinc-400">Node status & critical path flow</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 text-rose-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>Blocked / Breached</span>
            </span>
            <span className="flex items-center gap-1.5 text-indigo-400">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              <span>Critical Path</span>
            </span>
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Healthy / In Progress</span>
            </span>
          </div>
        </div>

        {/* Nodes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {graph.nodes.map((node) => {
            const isBlocked = node.status === 'Blocked' || node.sla_status === 'BREACHED';
            const isCritPath = graph.critical_path_tasks.some((cp) => node.label.includes(cp));

            return (
              <div
                key={node.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  isBlocked
                    ? 'bg-rose-950/20 border-rose-500/30'
                    : isCritPath
                    ? 'bg-indigo-950/20 border-indigo-500/30'
                    : 'bg-zinc-950/60 border-zinc-800/80'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-mono font-bold text-zinc-300">
                    {node.label.split(':')[0]}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      isBlocked
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {node.status}
                  </span>
                </div>
                <div className="text-xs text-zinc-300 font-medium truncate mb-2">{node.label}</div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono">
                  <span>{node.owner_name}</span>
                  <span>{node.department_name}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Edges List */}
        {graph.edges.length > 0 && (
          <div className="pt-4 border-t border-zinc-800 space-y-2">
            <h5 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Dependency Connections</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {graph.edges.map((edge, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-zinc-950/40 border border-zinc-800/60 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 font-mono text-zinc-300">
                    <span className="text-indigo-400">{edge.source.replace('task-', 'TSK-')}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-500" />
                    <span>{edge.target.replace('task-', 'TSK-')}</span>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${
                    edge.is_critical_path ? 'bg-indigo-950 text-indigo-300 border border-indigo-800/40' : 'text-zinc-500'
                  }`}>
                    {edge.type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
