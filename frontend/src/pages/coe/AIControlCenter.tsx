import React, { useEffect, useState } from 'react';
import { Cpu, Sparkles, CheckCircle2, XCircle, ShieldCheck, Zap, RefreshCw } from 'lucide-react';
import { coeApi } from '../../services/coeApi';
import { AIConfiguration, AIRecommendationRecord } from '../../types';

export const AIControlCenter: React.FC = () => {
  const [config, setConfig] = useState<AIConfiguration | null>(null);
  const [recs, setRecs] = useState<AIRecommendationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAIData = async () => {
    try {
      setLoading(true);
      const [cfgRes, recsRes] = await Promise.all([
        coeApi.getAIConfig(),
        coeApi.getAIRecommendations()
      ]);
      setConfig(cfgRes);
      setRecs(recsRes);
    } catch (err) {
      console.error("Failed to load AI operations data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAIData();
  }, []);

  const handleAction = async (id: number, action: 'accept' | 'reject') => {
    try {
      await coeApi.reviewAIRecommendation(id, action, "Reviewed via AI Control Center");
      loadAIData();
    } catch (err) {
      console.error("Failed to review recommendation:", err);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-zinc-400 font-mono">Loading AI Operations & Explainability Engine...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-indigo-950/40 via-zinc-900/60 to-zinc-900/60 border border-indigo-500/20 shadow-2xl backdrop-blur-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-zinc-100">AI Operations & Explainability Center</h1>
              <p className="text-xs text-zinc-400 font-mono">Model telemetry, confidence gates, heuristic fallbacks & auditability</p>
            </div>
          </div>
        </div>

        <button
          onClick={loadAIData}
          className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Refresh AI Data"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* AI Engine Status & Configuration */}
      {config && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-2 shadow-xl">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-mono">Primary Model</span>
              <span className="text-emerald-400 flex items-center gap-1 font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Active
              </span>
            </div>
            <div className="text-xl font-bold font-mono text-zinc-100">{config.model_name}</div>
            <p className="text-[11px] text-zinc-500">Autonomous reasoning & operational NLP pipeline</p>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-2 shadow-xl">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-mono">Confidence Threshold Gate</span>
              <span className="text-indigo-400 font-mono font-bold">{config.confidence_threshold}%</span>
            </div>
            <div className="text-xl font-bold font-mono text-zinc-100">Human-in-the-Loop</div>
            <p className="text-[11px] text-zinc-500">Actions below threshold require manual COE confirmation</p>
          </div>

          <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 space-y-2 shadow-xl">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-mono">Resilience Fallback</span>
              <span className="text-blue-400 font-mono">Deterministic</span>
            </div>
            <div className="text-xl font-bold font-mono text-zinc-100">{config.fallback_engine}</div>
            <p className="text-[11px] text-zinc-500">Instant failover during upstream latency or network loss</p>
          </div>
        </div>
      )}

      {/* AI Recommendation Audit Feed */}
      <div className="p-6 rounded-3xl bg-zinc-900/60 border border-zinc-800/80 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-base text-zinc-100">Auditable AI Operational Recommendations</h3>
            <p className="text-xs text-zinc-400">Complete factor transparency, confidence score & review history</p>
          </div>
        </div>

        <div className="space-y-3">
          {recs.map((rec) => {
            const isPending = rec.status === 'PENDING';
            const isAccepted = rec.status === 'ACCEPTED';

            return (
              <div
                key={rec.id}
                className="p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800/80 hover:border-zinc-700 transition-all space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-indigo-400 bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-800/50">
                      {rec.recommendation_id}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded font-mono bg-zinc-800 text-zinc-300 border border-zinc-700/50">
                      {rec.type}
                    </span>
                    <span className={`text-[11px] font-mono px-2 py-0.5 rounded font-bold ${
                      isAccepted ? 'bg-emerald-500/10 text-emerald-400' : isPending ? 'bg-amber-500/10 text-amber-400' : 'bg-rose-500/10 text-rose-400'
                    }`}>
                      {rec.status}
                    </span>
                  </div>

                  <div className="text-xs font-mono text-zinc-400">
                    Confidence: <span className="font-bold text-indigo-300">{rec.confidence}%</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-sm text-zinc-100">{rec.title}</h4>
                  <p className="text-xs text-zinc-400 mt-0.5">{rec.recommendation}</p>
                </div>

                {/* Factors */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {rec.factors?.map((f, idx) => (
                    <span key={idx} className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center gap-1.5">
                      <Zap className="w-3 h-3 text-indigo-400" />
                      <span>{f}</span>
                    </span>
                  ))}
                </div>

                {/* Actions */}
                {isPending && (
                  <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800/60">
                    <button
                      onClick={() => handleAction(rec.id, 'reject')}
                      className="px-3.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium transition-colors"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => handleAction(rec.id, 'accept')}
                      className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-colors flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Accept & Apply</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
