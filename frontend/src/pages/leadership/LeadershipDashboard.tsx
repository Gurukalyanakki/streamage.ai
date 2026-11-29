import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Activity,
  ArrowRight,
  TrendingUp,
  Cpu,
  RefreshCw,
  Zap,
  Target
} from 'lucide-react';
import { executiveApi } from '../../services/executiveApi';
import { coeApi } from '../../services/coeApi';
import { AIExecutiveBriefResponse, RiskRadarMatrixResponse, OperationalHealthResponse } from '../../types';
import { RiskRadarMatrix } from '../../components/RiskRadarMatrix';

export const LeadershipDashboard: React.FC = () => {
  const [brief, setBrief] = useState<AIExecutiveBriefResponse | null>(null);
  const [riskRadar, setRiskRadar] = useState<RiskRadarMatrixResponse | null>(null);
  const [health, setHealth] = useState<OperationalHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [bRes, rRes, hRes] = await Promise.all([
        executiveApi.getBrief(),
        executiveApi.getRiskRadar(),
        coeApi.getOperationalHealth()
      ]);
      setBrief(bRes);
      setRiskRadar(rRes);
      setHealth(hRes);
    } catch (err) {
      console.error("Failed to load Executive Intelligence data:", err);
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
        <p className="text-sm text-zinc-400 font-mono">Synthesizing Executive Operational Intelligence...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-6xl">
      {/* Executive Hero Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-8 rounded-3xl bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-zinc-900/60 border border-indigo-500/20 shadow-2xl backdrop-blur-md">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-zinc-100">Executive Intelligence Center</h1>
              <p className="text-xs text-zinc-400 font-mono">Strategic operational posture, synthesized briefings & board-level risk</p>
            </div>
          </div>
        </div>

        <button
          onClick={loadData}
          className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Refresh Executive Telemetry"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* AI Executive Brief Card */}
      {brief && (
        <div className="p-6 md:p-8 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 uppercase tracking-wider">
              <Zap className="w-4 h-4" />
              <span>Streamage AI Executive Briefing</span>
            </div>
            <span className="text-xs font-mono text-zinc-400">
              Generated: {new Date(brief.generated_at).toLocaleString()}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/20 text-sm text-zinc-200 leading-relaxed font-medium">
            {brief.summary}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* What is going well */}
            <div className="p-5 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>What Is Going Well</span>
              </div>
              <ul className="space-y-2 text-xs text-zinc-300">
                {brief.what_is_going_well?.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* What needs attention */}
            <div className="p-5 rounded-2xl bg-rose-950/20 border border-rose-500/20 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4" />
                <span>What Needs Executive Attention</span>
              </div>
              <ul className="space-y-2 text-xs text-zinc-300">
                {brief.what_needs_attention?.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-rose-400 font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommended Executive Actions */}
          <div className="p-5 rounded-2xl bg-zinc-950/60 border border-zinc-800 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300 uppercase tracking-wider">
              <Target className="w-4 h-4 text-indigo-400" />
              <span>Recommended Strategic Interventions</span>
            </div>
            <div className="space-y-2">
              {brief.recommended_executive_actions?.map((act, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-zinc-900 border border-zinc-800/80 text-xs text-zinc-200">
                  <span className="w-5 h-5 rounded-full bg-indigo-950 text-indigo-400 flex items-center justify-center font-mono font-bold shrink-0">
                    {idx + 1}
                  </span>
                  <span>{act}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Enterprise Risk Matrix Section */}
      {riskRadar && (
        <div className="p-6 md:p-8 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 shadow-2xl space-y-6">
          <div>
            <h3 className="font-semibold text-base text-zinc-100">Enterprise Risk Radar Matrix</h3>
            <p className="text-xs text-zinc-400">Board-level cross-functional threat matrix & mitigation tracking</p>
          </div>

          <RiskRadarMatrix data={riskRadar} />
        </div>
      )}
    </div>
  );
};
