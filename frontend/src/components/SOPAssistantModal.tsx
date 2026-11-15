import React, { useEffect, useState } from 'react';
import { BookOpen, CheckSquare, AlertTriangle, ArrowRight, X, ShieldAlert, ArrowUpRight } from 'lucide-react';
import { teamMemberApi } from '../services/teamMemberApi';

interface SOPAssistantModalProps {
  taskId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SOPAssistantModal: React.FC<SOPAssistantModalProps> = ({ taskId, isOpen, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (isOpen && taskId) {
      setLoading(true);
      teamMemberApi.getTaskSOPGuidance(taskId)
        .then((res) => setData(res))
        .catch((err) => console.error("SOP guidance error:", err))
        .finally(() => setLoading(false));
    }
  }, [isOpen, taskId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
      <div
        className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-gradient-to-r from-emerald-950/40 via-zinc-900 to-zinc-900">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-zinc-100">How Should I Do This?</h3>
              <p className="text-xs text-zinc-400 font-mono">Standard Operating Procedure & Execution Playbook</p>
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
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-zinc-400">Loading approved procedure steps & guardrails...</p>
            </div>
          ) : data ? (
            <>
              {/* Playbook Header */}
              <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80 flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-zinc-200 text-sm">{data.sop_title}</h4>
                  <p className="text-xs text-zinc-400">Category: {data.category} • Version: {data.version}</p>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Approved Standard
                </span>
              </div>

              {/* Step by Step Execution Procedure */}
              <div className="space-y-3">
                <h5 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Step-by-Step Procedure</h5>
                <div className="space-y-3">
                  {data.procedure_steps?.map((step: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-3.5 p-3.5 rounded-xl bg-zinc-800/40 border border-zinc-800">
                      <div className="w-6 h-6 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-700/50 flex items-center justify-center text-xs font-mono font-bold shrink-0 mt-0.5">
                        {step.step || idx + 1}
                      </div>
                      <div className="space-y-1">
                        <div className="font-medium text-sm text-zinc-200">{step.title}</div>
                        <div className="text-xs text-zinc-400 leading-relaxed">{step.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Required Inputs & Expected Outputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-zinc-950/50 border border-zinc-800/80 space-y-2">
                  <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Required Inputs</div>
                  <ul className="space-y-1.5 text-xs text-zinc-300">
                    {data.required_inputs?.map((item: string, i: number) => (
                      <li key={i} className="flex items-center gap-2">
                        <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-zinc-950/50 border border-zinc-800/80 space-y-2">
                  <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Expected Outputs</div>
                  <ul className="space-y-1.5 text-xs text-zinc-300">
                    {data.expected_outputs?.map((item: string, i: number) => (
                      <li key={i} className="flex items-center gap-2">
                        <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Common Mistakes to Avoid */}
              {data.common_mistakes?.length > 0 && (
                <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/20 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 uppercase tracking-wider">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Common Mistakes to Avoid</span>
                  </div>
                  <ul className="space-y-1 text-xs text-zinc-300">
                    {data.common_mistakes.map((m: string, idx: number) => (
                      <li key={idx} className="flex items-center gap-2">
                        <span className="text-amber-400">•</span>
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Escalation Instructions */}
              <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/20 flex items-start gap-3">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs text-zinc-300">
                  <span className="font-semibold text-rose-300">Escalation Guideline: </span>
                  {data.escalation_instructions}
                </div>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-zinc-500 text-sm">Failed to retrieve SOP guidelines.</div>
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
