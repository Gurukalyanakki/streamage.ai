import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../features/auth/AuthContext';
import { usePermission } from '../hooks/usePermission';
import { PERMISSIONS } from '../features/auth/permissions';
import { useToast } from './ui/ToastContext';
import { taskApi } from '../services/taskApi';
import { apiClient } from '../services/apiClient';
import { X, CheckSquare, FolderKanban, AlertTriangle, ArrowRight } from 'lucide-react';
import { TaskCreateModal } from '../features/tasks/TaskCreateModal';
import { ReportBlockerModal } from './ReportBlockerModal';

interface QuickCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickCreateModal: React.FC<QuickCreateModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const { hasPermission } = usePermission();
  const { toast } = useToast();

  const [activeSubModal, setActiveSubModal] = useState<'task' | 'project' | 'blocker' | null>(null);

  // New Project Form State
  const [projName, setProjName] = useState('');
  const [projKey, setProjKey] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projDeptId, setProjDeptId] = useState<number>(user?.department_id || 1);
  const [isSubmittingProj, setIsSubmittingProj] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activeSubModal) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSubModal, onClose]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim() || !projKey.trim()) return;
    try {
      setIsSubmittingProj(true);
      await apiClient.post('/projects', {
        name: projName.trim(),
        key: projKey.trim().toUpperCase(),
        description: projDesc.trim(),
        department_id: projDeptId
      });
      toast('Project created successfully', { type: 'success' });
      setActiveSubModal(null);
      onClose();
    } catch (err: any) {
      toast(err.response?.data?.detail || 'Failed to create project', { type: 'error' });
    } finally {
      setIsSubmittingProj(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {!activeSubModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md bg-[#0C0C0F] border border-white/10 rounded-2xl p-6 space-y-6 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h3 className="text-base font-semibold text-white">Quick Create</h3>
              <button onClick={onClose} className="p-1 rounded-lg text-zinc-400 hover:text-white transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Option 1: New Task */}
              <button
                onClick={() => setActiveSubModal('task')}
                className="w-full p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] hover:border-indigo-500/40 hover:bg-white/[0.05] transition-all flex items-center justify-between group text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-indigo-950/50 text-indigo-400 border border-indigo-500/30">
                    <CheckSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-indigo-300">New Task</div>
                    <div className="text-[11px] text-zinc-400">Create a work item, checklist & SLA deadline</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition-colors" />
              </button>

              {/* Option 2: New Project */}
              {hasPermission(PERMISSIONS.PROJECT_CREATE) && (
                <button
                  onClick={() => setActiveSubModal('project')}
                  className="w-full p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] hover:border-indigo-500/40 hover:bg-white/[0.05] transition-all flex items-center justify-between group text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-cyan-950/50 text-cyan-400 border border-cyan-500/30">
                      <FolderKanban className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white group-hover:text-cyan-300">New Project</div>
                      <div className="text-[11px] text-zinc-400">Initiate a strategic initiative & milestone plan</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition-colors" />
                </button>
              )}

              {/* Option 3: New Blocker */}
              <button
                onClick={() => setActiveSubModal('blocker')}
                className="w-full p-4 rounded-xl bg-white/[0.02] border border-white/[0.08] hover:border-rose-500/40 hover:bg-white/[0.05] transition-all flex items-center justify-between group text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-rose-950/50 text-rose-400 border border-rose-500/30">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-rose-300">Report Blocker</div>
                    <div className="text-[11px] text-zinc-400">Escalate an operational bottleneck to leadership</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition-colors" />
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Task Creation Modal */}
      {activeSubModal === 'task' && (
        <TaskCreateModal
          isOpen={true}
          onClose={() => {
            setActiveSubModal(null);
            onClose();
          }}
        />
      )}

      {/* Blocker Modal */}
      {activeSubModal === 'blocker' && (
        <ReportBlockerModal
          taskId={1}
          taskCode="TASK-OPS"
          isOpen={true}
          onClose={() => {
            setActiveSubModal(null);
            onClose();
          }}
          onSuccess={() => {
            setActiveSubModal(null);
            onClose();
          }}
        />
      )}

      {/* New Project Modal */}
      {activeSubModal === 'project' && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg bg-[#0C0C0F] border border-white/10 rounded-2xl p-6 space-y-5 shadow-2xl text-left"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h3 className="text-base font-semibold text-white">Create Strategic Project</h3>
              <button onClick={() => setActiveSubModal(null)} className="p-1 rounded-lg text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1 font-mono uppercase text-[10px]">Project Name *</label>
                <input
                  type="text"
                  required
                  value={projName}
                  onChange={(e) => {
                    setProjName(e.target.value);
                    if (!projKey) {
                      setProjKey(e.target.value.substring(0, 4).toUpperCase());
                    }
                  }}
                  placeholder="e.g. Website Launch 2026"
                  className="w-full bg-[#18181D] border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-mono uppercase text-[10px]">Project Key *</label>
                <input
                  type="text"
                  required
                  value={projKey}
                  onChange={(e) => setProjKey(e.target.value.toUpperCase())}
                  placeholder="e.g. WEBL"
                  className="w-full bg-[#18181D] border border-white/10 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1 font-mono uppercase text-[10px]">Description</label>
                <textarea
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Scope, deliverables, and milestone overview..."
                  rows={3}
                  className="w-full bg-[#18181D] border border-white/10 rounded-xl p-2.5 text-white focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveSubModal(null)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] text-zinc-400 hover:text-white"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingProj}
                  className="px-4 py-2 rounded-xl bg-white text-black font-semibold hover:bg-zinc-200"
                >
                  {isSubmittingProj ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </>
  );
};
