import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  CheckSquare,
  FolderKanban,
  Building2,
  AlertTriangle,
  Sparkles,
  BarChart3,
  Download,
  Bell,
  Settings,
  Activity,
  Layers,
  ArrowRight,
  Plus,
  Command,
  X
} from 'lucide-react';
import { searchApi } from '../services/searchApi';
import { GlobalSearchResultItem } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GlobalSearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const commandActions = [
    { title: "Create New Task", category: "COMMANDS", action: () => { window.dispatchEvent(new CustomEvent('open_create_task')); }, icon: Plus, badge: "Shortcut C" },
    { title: "Go to Overview Dashboard", category: "COMMANDS", action: () => navigate('/app/dashboard'), icon: Activity, badge: "G D" },
    { title: "Go to Master Tasks", category: "COMMANDS", action: () => navigate('/app/tasks'), icon: CheckSquare, badge: "G T" },
    { title: "Go to My Workspace", category: "COMMANDS", action: () => navigate('/app/my-workspace'), icon: CheckSquare, badge: "G M" },
    { title: "Go to Strategic Projects", category: "COMMANDS", action: () => navigate('/app/projects'), icon: FolderKanban, badge: "G P" },
    { title: "Go to Blocker Command Center", category: "COMMANDS", action: () => navigate('/app/blockers'), icon: AlertTriangle, badge: "Blockers" },
    { title: "Go to Streamage AI Center", category: "COMMANDS", action: () => navigate('/app/ai'), icon: Sparkles, badge: "AI" },
    { title: "Go to Analytics & KPIs", category: "COMMANDS", action: () => navigate('/app/analytics'), icon: BarChart3, badge: "Metrics" },
    { title: "Go to Notification Center", category: "COMMANDS", action: () => navigate('/app/notifications'), icon: Bell, badge: "Alerts" },
    { title: "Go to Settings & Preferences", category: "COMMANDS", action: () => navigate('/app/settings'), icon: Settings, badge: "Config" },
  ];

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setSearchResults([]);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await searchApi.search(query.trim());
        setSearchResults(res.results || []);
        setSelectedIndex(0);
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  // Combined list for keyboard navigation
  const combinedItems = query.trim()
    ? searchResults
    : commandActions;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (combinedItems.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + (combinedItems.length || 1)) % (combinedItems.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (query.trim() && searchResults[selectedIndex]) {
        navigate(searchResults[selectedIndex].url);
        onClose();
      } else if (!query.trim() && commandActions[selectedIndex]) {
        commandActions[selectedIndex].action();
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 bg-black/80 backdrop-blur-md animate-fade-in p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-[#0C0C0F] border border-white/10 rounded-2xl shadow-2xl overflow-hidden text-left"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center px-4 py-3.5 border-b border-white/[0.08] gap-3 bg-white/[0.02]">
          <Search className="w-4 h-4 text-indigo-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent border-none outline-none text-white placeholder-zinc-500 text-xs sm:text-sm"
            placeholder="Search work, projects, blockers, SOPs, or type a command..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          {loading && <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin shrink-0" />}
          <div className="flex items-center gap-1 text-[10px] font-mono text-zinc-500 bg-white/[0.05] px-1.5 py-0.5 rounded border border-white/10">
            <span>ESC</span>
          </div>
        </div>

        {/* Content Section: Results vs Commands */}
        <div className="max-h-[380px] overflow-y-auto p-2">
          {query.trim() ? (
            searchResults.length > 0 ? (
              <div className="space-y-1">
                <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold">
                  Search Results ({searchResults.length})
                </div>
                {searchResults.map((item, idx) => (
                  <div
                    key={`${item.type}-${item.id}`}
                    onClick={() => {
                      navigate(item.url);
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-all ${selectedIndex === idx
                        ? 'bg-indigo-600/20 text-white border border-indigo-500/30'
                        : 'hover:bg-white/[0.04] text-zinc-300'
                      }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="text-[10px] px-2 py-0.5 rounded font-mono uppercase bg-white/[0.05] text-indigo-300 border border-white/10">
                        {item.badge || item.type}
                      </span>
                      <div className="truncate">
                        <div className="text-xs font-semibold text-white truncate">{item.title}</div>
                        {item.subtitle && <div className="text-[11px] text-zinc-400 truncate">{item.subtitle}</div>}
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0 ml-2" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-zinc-500 text-xs">
                No matching records found for "{query}".
              </div>
            )
          ) : (
            <div className="space-y-1">
              <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-bold flex items-center justify-between">
                <span>Commands & Navigation</span>
                <span className="text-[10px] text-zinc-500 font-mono">↑↓ Navigate • ↵ Execute</span>
              </div>
              {commandActions.map((cmd, idx) => {
                const Icon = cmd.icon;
                return (
                  <div
                    key={cmd.title}
                    onClick={() => {
                      cmd.action();
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-all ${selectedIndex === idx
                        ? 'bg-indigo-600/20 text-white border border-indigo-500/30'
                        : 'hover:bg-white/[0.04] text-zinc-300'
                      }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-white/[0.04] text-indigo-400 border border-white/[0.06]">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-medium text-zinc-200">{cmd.title}</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded font-mono text-zinc-400 bg-white/[0.04] border border-white/[0.06]">
                      {cmd.badge}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 bg-white/[0.02] border-t border-white/[0.08] flex items-center justify-between text-[11px] text-zinc-500 font-mono">
          <div className="flex items-center gap-1.5">
            <Command className="w-3 h-3 text-indigo-400" />
            <span>Command & Search Palette</span>
          </div>
          <span>Streamage.ai v2.4</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
