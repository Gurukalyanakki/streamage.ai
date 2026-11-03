import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, LayoutDashboard, CheckSquare, FolderKanban, Building2, Users, AlertTriangle, FileCode2, BarChart3, Download, Bell, Settings, Sparkles, X
} from 'lucide-react';

export interface CommandSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandSearch: React.FC<CommandSearchProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else {
          // Open handled by parent state
        }
      }
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const navItems = [
    { label: 'Executive Dashboard', path: '/', icon: <LayoutDashboard className="w-4 h-4 text-blue-400" />, section: 'Navigation' },
    { label: 'Master Task List', path: '/tasks', icon: <CheckSquare className="w-4 h-4 text-emerald-400" />, section: 'Navigation' },
    { label: 'Projects Overview', path: '/projects', icon: <FolderKanban className="w-4 h-4 text-purple-400" />, section: 'Navigation' },
    { label: 'Department Management', path: '/departments', icon: <Building2 className="w-4 h-4 text-amber-400" />, section: 'Navigation' },
    { label: 'Team & Employee Directory', path: '/employees', icon: <Users className="w-4 h-4 text-cyan-400" />, section: 'Navigation' },
    { label: 'Blocker & Delay Tracking', path: '/blockers', icon: <AlertTriangle className="w-4 h-4 text-rose-400" />, section: 'Navigation' },
    { label: 'Standard Operating Procedures (SOPs)', path: '/sops', icon: <FileCode2 className="w-4 h-4 text-blue-400" />, section: 'Navigation' },
    { label: 'Operational Analytics & KPIs', path: '/analytics', icon: <BarChart3 className="w-4 h-4 text-purple-400" />, section: 'Navigation' },
    { label: 'Export PDF & CSV Reports', path: '/reports', icon: <Download className="w-4 h-4 text-emerald-400" />, section: 'Navigation' },
    { label: 'Design System Showcase', path: '/design-system', icon: <Sparkles className="w-4 h-4 text-cyan-400" />, section: 'Developer' },
  ];

  const filteredItems = navItems.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 md:pt-24 p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.15 }}
            className="relative w-full max-w-xl bg-[#121215] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden z-10"
          >
            {/* Input Bar */}
            <div className="p-4 border-b border-zinc-800 flex items-center gap-3">
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search modules, pages, or commands... (e.g. Master Tasks, Blockers)"
                className="w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
              />
              <button onClick={onClose} className="text-zinc-500 hover:text-white text-xs px-2 py-1 rounded bg-zinc-900 border border-zinc-800">
                ESC
              </button>
            </div>

            {/* Results List */}
            <div className="max-h-80 overflow-y-auto p-2">
              {filteredItems.length === 0 ? (
                <div className="p-8 text-center text-xs text-zinc-500">
                  No matching module found for "{query}".
                </div>
              ) : (
                filteredItems.map((item) => (
                  <button
                    key={item.path}
                    onClick={() => handleSelect(item.path)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-zinc-800/60 transition-colors text-left group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 group-hover:border-zinc-700">
                        {item.icon}
                      </div>
                      <span className="text-xs font-semibold text-zinc-200 group-hover:text-white">
                        {item.label}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                      {item.section}
                    </span>
                  </button>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-3 bg-zinc-900/80 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-400">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>Streamage Command Engine</span>
              </div>
              <span className="font-mono text-zinc-400">Press Esc to close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
