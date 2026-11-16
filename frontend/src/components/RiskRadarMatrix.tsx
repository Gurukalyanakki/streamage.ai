import React, { useState } from 'react';
import { AlertOctagon, ShieldAlert, AlertTriangle, Info, ArrowUpRight } from 'lucide-react';
import { RiskRadarMatrixResponse, RiskItem } from '../types';

interface RiskRadarMatrixProps {
  data: RiskRadarMatrixResponse;
}

export const RiskRadarMatrix: React.FC<RiskRadarMatrixProps> = ({ data }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const categories = ['ALL', ...Object.keys(data.risks_by_category || {})];

  const filteredItems = selectedCategory === 'ALL'
    ? data.items
    : data.items.filter((i) => i.category === selectedCategory);

  return (
    <div className="space-y-6">
      {/* Top Level Risk Breakdown Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/20 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-rose-400 font-semibold uppercase">
            <AlertOctagon className="w-4 h-4" />
            <span>Critical</span>
          </div>
          <div className="text-3xl font-bold font-mono text-rose-300">{data.critical_count}</div>
          <div className="text-[11px] text-zinc-400">Immediate board-level risk</div>
        </div>

        <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/20 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold uppercase">
            <AlertTriangle className="w-4 h-4" />
            <span>High Risk</span>
          </div>
          <div className="text-3xl font-bold font-mono text-amber-300">{data.high_count}</div>
          <div className="text-[11px] text-zinc-400">Urgent operational mitigation</div>
        </div>

        <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/20 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-blue-400 font-semibold uppercase">
            <Info className="w-4 h-4" />
            <span>Medium Risk</span>
          </div>
          <div className="text-3xl font-bold font-mono text-blue-300">{data.medium_count}</div>
          <div className="text-[11px] text-zinc-400">Tracked in weekly reviews</div>
        </div>

        <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-semibold uppercase">
            <Info className="w-4 h-4" />
            <span>Low / Stable</span>
          </div>
          <div className="text-3xl font-bold font-mono text-zinc-300">{data.low_count}</div>
          <div className="text-[11px] text-zinc-500">Routine delivery parameters</div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors shrink-0 ${selectedCategory === cat
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
          >
            {cat} {cat !== 'ALL' && `(${data.risks_by_category[cat]?.length || 0})`}
          </button>
        ))}
      </div>

      {/* Risk Items Feed */}
      <div className="space-y-3">
        {filteredItems.map((item) => {
          const isCrit = item.level === 'CRITICAL';
          const isHigh = item.level === 'HIGH';
          const borderColor = isCrit ? 'border-rose-500/30' : isHigh ? 'border-amber-500/30' : 'border-zinc-800';
          const badgeBg = isCrit ? 'bg-rose-500/20 text-rose-300' : isHigh ? 'bg-amber-500/20 text-amber-300' : 'bg-zinc-800 text-zinc-400';

          return (
            <div
              key={item.id}
              className={`p-4 rounded-2xl bg-zinc-900/60 border ${borderColor} space-y-3 hover:border-zinc-700 transition-all shadow-md`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full ${badgeBg}`}>
                    {item.level}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono">
                    {item.category}
                  </span>
                </div>
                <span className="text-xs font-mono text-zinc-500">
                  Impact Score: {item.impact_score}/100
                </span>
              </div>

              <div>
                <h4 className="font-semibold text-sm text-zinc-100">{item.title}</h4>
                <p className="text-xs text-zinc-400 mt-0.5">{item.description}</p>
                <div className="mt-1.5 text-[11px] font-mono text-zinc-500">{item.evidence}</div>
              </div>

              <div className="p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80 flex items-center justify-between text-xs text-zinc-300">
                <div className="space-x-1">
                  <span className="font-semibold text-indigo-400">Recommended Executive Action: </span>
                  <span>{item.recommended_action}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
