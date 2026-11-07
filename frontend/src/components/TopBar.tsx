import React, { useState, useEffect } from 'react';
import { useAuth } from '../features/auth/AuthContext';
import { NotificationCenter } from './NotificationCenter';
import { AICommandDrawer } from './AICommandDrawer';
import { Breadcrumb } from './ui/Breadcrumb';
import { CommandPalette } from './CommandPalette';
import { QuickCreateModal } from './QuickCreateModal';
import { Dropdown, DropdownItem } from './ui/Dropdown';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { ActionGuard } from './ActionGuard';
import { PERMISSIONS } from '../features/auth/permissions';
import {
  Search, Plus, Sparkles, LogOut, Menu, Settings, Palette, Activity
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export interface TopBarProps {
  onOpenCreateTask?: () => void;
  onMobileMenuToggle?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenCreateTask, onMobileMenuToggle }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [isAIDrawerOpen, setIsAIDrawerOpen] = useState(false);
  const [currentAura, setCurrentAura] = useState<string>(() => {
    return localStorage.getItem('streamage_aura') || 'violet';
  });

  const auras = [
    { id: 'violet', label: 'Cyber Violet', color: '#A855F7', glow: 'rgba(168,85,247,0.4)' },
    { id: 'cyan', label: 'Hyperion Cyan', color: '#06B6D4', glow: 'rgba(6,182,212,0.4)' },
    { id: 'emerald', label: 'Emerald Matrix', color: '#10B981', glow: 'rgba(16,185,129,0.4)' },
    { id: 'amber', label: 'Solar Sunset', color: '#F59E0B', glow: 'rgba(245,158,11,0.4)' },
  ];

  const cycleAura = () => {
    const currentIndex = auras.findIndex((a) => a.id === currentAura);
    const next = auras[(currentIndex + 1) % auras.length];
    setCurrentAura(next.id);
    localStorage.setItem('streamage_aura', next.id);
    document.documentElement.style.setProperty('--glass-border-purple', next.glow);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const userMenuItems: DropdownItem[] = [
    {
      label: 'COE Command Center',
      icon: <Activity className="w-4 h-4 text-purple-400" />,
      onClick: () => navigate('/app/coe'),
    },
    {
      label: 'My Account Settings',
      icon: <Settings className="w-4 h-4 text-zinc-300" />,
      onClick: () => navigate('/app/settings'),
    },
    {
      label: 'UI Design System Showcase',
      icon: <Palette className="w-4 h-4 text-zinc-300" />,
      onClick: () => navigate('/app/design-system'),
    },
    {
      label: 'Sign Out Session',
      icon: <LogOut className="w-4 h-4 text-rose-400" />,
      onClick: logout,
      variant: 'danger',
      divider: true,
    },
  ];

  return (
    <header className="h-16 bg-[#0e0c1a]/70 backdrop-blur-[32px] border-b border-white/[0.08] shadow-[0_4px_25px_rgba(0,0,0,0.5)] sticky top-0 z-20 px-4 md:px-6 flex items-center justify-between gap-4">
      {/* Left Section: Mobile Menu Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        {onMobileMenuToggle && (
          <button
            onClick={onMobileMenuToggle}
            className="md:hidden p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="hidden sm:block">
          <Breadcrumb />
        </div>
      </div>

      {/* Center Section: Global Search Command Trigger */}
      <div className="flex-1 max-w-md">
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          className="w-full flex items-center justify-between bg-[#121020]/60 hover:bg-[#1a1630]/75 border border-white/14 hover:border-purple-500/40 backdrop-blur-xl rounded-full px-4 py-2 text-xs text-zinc-300 transition-all group shadow-sm cursor-pointer"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-zinc-400 group-hover:text-purple-400 transition-colors shrink-0" />
            <span className="truncate">Search tasks, blockers, projects, SOPs (Ctrl+K)...</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400 bg-white/[0.06] border border-white/10 px-1.5 py-0.5 rounded">
            <span>Ctrl</span>
            <span>K</span>
          </span>
        </button>
      </div>

      {/* Right Controls Section */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Theme Aura Switcher */}
        <button
          onClick={cycleAura}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/14 text-xs text-zinc-300 hover:text-white backdrop-blur-xl transition-all cursor-pointer shadow-sm"
          title="Cycle Theme Glow Aura"
        >
          <Palette className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden xl:inline font-mono text-[11px]">
            {auras.find((a) => a.id === currentAura)?.label}
          </span>
          <span
            className="w-2 h-2 rounded-full shadow-[0_0_8px_currentColor]"
            style={{ backgroundColor: auras.find((a) => a.id === currentAura)?.color }}
          />
        </button>

        {/* AI Command Drawer Button */}
        <button
          onClick={() => setIsAIDrawerOpen(true)}
          className="hidden lg:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-950/60 border border-purple-500/40 text-xs font-mono font-bold text-purple-200 hover:bg-purple-900/60 hover:border-purple-400/60 backdrop-blur-xl transition-all cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.2)]"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
          <span>AI Console</span>
        </button>

        {/* Global Quick Create Action */}
        <ActionGuard permission={PERMISSIONS.TASK_CREATE}>
          <Button
            size="sm"
            onClick={() => setIsQuickCreateOpen(true)}
            icon={<Plus className="w-3.5 h-3.5" />}
            variant="primary"
          >
            Create
          </Button>
        </ActionGuard>

        {/* Notifications Bell Center */}
        <NotificationCenter />

        {/* User Identity Capsule & Profile Dropdown */}
        {user && (
          <Dropdown
            align="right"
            trigger={
              <div className="flex items-center gap-2.5 p-1 px-3 rounded-full bg-[#121020]/80 border border-purple-500/30 hover:border-purple-500/50 backdrop-blur-xl transition-all cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.4),0_0_15px_rgba(168,85,247,0.15)]">
                <Avatar name={user.full_name} size="sm" status="online" />
                <div className="hidden xl:block text-left min-w-0">
                  <div className="text-xs font-semibold text-white leading-tight truncate">{user.full_name}</div>
                  <div className="text-[10px] text-zinc-400 flex items-center gap-1 font-mono">
                    <span className="text-purple-300 font-bold">{user.role}</span>
                    <span>&bull;</span>
                    <span className="text-zinc-500">{user.employee_code}</span>
                  </div>
                </div>
              </div>
            }
            items={userMenuItems}
          />
        )}
      </div>

      {/* Quick Create Modal */}
      <QuickCreateModal
        isOpen={isQuickCreateOpen}
        onClose={() => setIsQuickCreateOpen(false)}
      />

      {/* Global Command Palette Overlay */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />

      {/* AI Assistant Command Drawer */}
      <AICommandDrawer isOpen={isAIDrawerOpen} onClose={() => setIsAIDrawerOpen(false)} />
    </header>
  );
};

export default TopBar;
