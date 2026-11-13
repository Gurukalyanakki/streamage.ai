import React, { useEffect, useState } from 'react';
import { Sparkles, ShieldAlert, CheckCircle2, Cpu, X, Zap } from 'lucide-react';
import { teamMemberApi } from '../services/teamMemberApi';

interface AIExplainabilityModalProps {
  taskId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

export const AIExplainabilityModal: React.FC<AIExplainabilityModalProps> = ({ taskId, isOpen, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (isOpen && taskId) {
      setLoading(true);
      teamMemberApi.getTaskExplanation(taskId)
        .then((res) => setData(res))
        .catch((err) => console.error("Explainability error:", err))
        .finally(() => setLoading(false));
    }
  }, [isOpen, taskId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div
        className="w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-gradient-to-r from-indigo-950/40 via-zinc-900 to-zinc-900">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-zinc-100">Why This Task Matters</h3>
              <p className="text-xs text-zinc-400 font-mono">Streamage COE AI Explainability Engine</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-zinc-400">Synthesizing operational context & dependencies...</p>
            </div>
          ) : data ? (
            <>
              {/* Task Header */}
              <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-indigo-400 bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-800/50">
                    {data.task_code}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${data.impact === 'High' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                      {data.impact} Impact
                    </span>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${data.urgency === 'Immediate' || data.urgency === 'High' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}>
                      {data.urgency} Urgency
                    </span>
                  </div>
                </div>
                <h4 className="font-medium text-zinc-200 text-sm">{data.title}</h4>
              </div>

              {/* AI Reasoning Summary */}
              <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300 uppercase tracking-wider">
                  <Zap className="w-4 h-4 text-indigo-400" />
                  <span>Executive Operational Reasoning</span>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {data.reasoning_summary}
                </p>
              </div>

              {/* Decision Factors */}
              <div className="space-y-2.5">
                <h5 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Primary Contributing Factors</h5>
                <div className="space-y-2">
                  {data.factors?.map((f: string, i: number) => (
                    <div key={i} className="flex items-start gap-2.5 p-3 rounded-lg bg-zinc-800/40 border border-zinc-800 text-sm text-zinc-300">
                      <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Confidence & Transparency */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-950/40 border border-zinc-800/80 text-xs text-zinc-400">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-zinc-400" />
                  <span>Model: Streamage-COE-GPT-4o</span>
                </div>
                <span className="font-mono text-indigo-300 bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-800/40">
                  Confidence: {data.confidence}%
                </span>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-zinc-500 text-sm">Failed to retrieve explainability report.</div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-zinc-950/60 border-t border-zinc-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-colors border border-zinc-700/50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
