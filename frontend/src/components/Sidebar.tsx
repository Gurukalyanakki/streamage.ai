import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../features/auth/AuthContext';
import { Avatar } from './ui/Avatar';
import {
  LayoutDashboard,
  CheckSquare,
  ListChecks,
  FolderKanban,
  Building2,
  Users,
  AlertTriangle,
  Sparkles,
  BarChart3,
  Download,
  Bell,
  Settings,
  Activity,
  Shield,
  Layers,
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  LogOut
} from 'lucide-react';

export interface SidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: any;
  badge?: string;
  roles: string[];
}

interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
  roles?: string[];
}

export const Sidebar: React.FC<SidebarProps> = ({ isCollapsed = false, onToggleCollapse }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const userRole = user?.role || 'Team Member';

  // Group folding state stored in localStorage
  const [foldedGroups, setFoldedGroups] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('streamage_sidebar_folded');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const toggleGroup = (groupId: string) => {
    setFoldedGroups((prev) => {
      const next = { ...prev, [groupId]: !prev[groupId] };
      localStorage.setItem('streamage_sidebar_folded', JSON.stringify(next));
      return next;
    });
  };

  // Structured Streamage Navigation
  const navGroups: NavGroup[] = [
    {
      id: 'main',
      title: 'CORE WORKSPACE',
      items: [
        { name: 'Home', path: '/app/dashboard', icon: LayoutDashboard, roles: ['Admin / COE', 'Department Head', 'Team Member', 'Viewer / Leadership'] },
        { name: 'My Work', path: '/app/my-work', icon: CheckSquare, badge: 'Focus', roles: ['Admin / COE', 'Department Head', 'Team Member', 'Viewer / Leadership'] },
        { name: 'My Checklist', path: '/app/my-work?view=checklist', icon: ListChecks, roles: ['Admin / COE', 'Department Head', 'Team Member', 'Viewer / Leadership'] },
        { name: 'Projects', path: '/app/projects', icon: FolderKanban, roles: ['Admin / COE', 'Department Head', 'Team Member', 'Viewer / Leadership'] },
        { name: 'Team', path: '/app/team', icon: Users, roles: ['Admin / COE', 'Department Head', 'Viewer / Leadership'] },
        { name: 'Departments', path: '/app/departments', icon: Building2, roles: ['Admin / COE', 'Department Head'] },
        { name: 'Blockers', path: '/app/blockers', icon: AlertTriangle, roles: ['Admin / COE', 'Department Head', 'Team Member', 'Viewer / Leadership'] },
      ]
    },
    {
      id: 'intelligence',
      title: 'INTELLIGENCE & INSIGHTS',
      items: [
        { name: 'AI', path: '/app/ai', icon: Sparkles, badge: 'AI', roles: ['Admin / COE', 'Department Head', 'Team Member', 'Viewer / Leadership'] },
        { name: 'Analytics', path: '/app/analytics', icon: BarChart3, roles: ['Admin / COE', 'Department Head', 'Viewer / Leadership'] },
      ]
    },
    {
      id: 'coe',
      title: 'COE GOVERNANCE',
      roles: ['Admin / COE'],
      items: [
        { name: 'Command Center', path: '/app/coe', icon: Activity, badge: 'COE', roles: ['Admin / COE'] },
        { name: 'Workforce Capacity', path: '/app/workload', icon: Users, badge: 'AI', roles: ['Admin / COE'] },
        { name: 'SLA Engine', path: '/app/sla', icon: Shield, roles: ['Admin / COE'] },
        { name: 'Dependencies', path: '/app/dependencies', icon: Layers, roles: ['Admin / COE'] },
        { name: 'Autonomous Rules', path: '/app/ai-control', icon: Sparkles, roles: ['Admin / COE'] },
        { name: 'SOPs & Playbooks', path: '/app/sops', icon: FileText, roles: ['Admin / COE'] },
        { name: 'Audit & Hierarchy', path: '/app/organization', icon: Building2, roles: ['Admin / COE'] },
      ]
    },
    {
      id: 'system',
      title: 'PREFERENCES',
      items: [
        { name: 'Notifications', path: '/app/notifications', icon: Bell, roles: ['Admin / COE', 'Department Head', 'Team Member', 'Viewer / Leadership'] },
        { name: 'Settings', path: '/app/settings', icon: Settings, roles: ['Admin / COE', 'Department Head', 'Team Member', 'Viewer / Leadership'] },
      ]
    }
  ];

  return (
    <motion.aside
      initial={false}
      animate={{ width: isCollapsed ? 76 : 260 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="bg-[#0e0c1a]/70 backdrop-blur-[32px] border-r border-white/12 shadow-[0_20px_60px_rgba(0,0,0,0.7)] flex flex-col h-screen fixed left-0 top-0 z-30 select-none overflow-hidden text-left"
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.08] shrink-0">
        <NavLink to="/app/dashboard" className="flex items-center gap-3 group">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-fuchsia-600 p-px shadow-lg shadow-purple-500/30 flex items-center justify-center transition-transform group-hover:scale-105 shrink-0">
            <div className="w-full h-full bg-[#0d0d16] rounded-[11px] flex items-center justify-center">
              <div className="w-3 h-3 rounded-sm bg-gradient-to-tr from-fuchsia-400 to-purple-400 shadow-sm" />
            </div>
          </div>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="truncate"
            >
              <div className="flex items-baseline gap-1">
                <span className="font-bold text-base tracking-tight text-white group-hover:text-purple-200 transition-colors">
                  Streamage
                </span>
                <span className="text-[9px] font-mono tracking-widest text-purple-400 font-bold uppercase">
                  COE.AI
                </span>
              </div>
              <p className="text-[9px] text-zinc-500 uppercase tracking-widest font-mono">Operations OS</p>
            </motion.div>
          )}
        </NavLink>

        {onToggleCollapse && !isCollapsed && (
          <button
            onClick={onToggleCollapse}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
            title="Collapse Sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* User Capsule */}
      {user && !isCollapsed && (
        <div className="mx-3 my-2.5 p-2.5 bg-[#121020]/80 border border-purple-500/30 backdrop-blur-xl rounded-2xl flex items-center gap-2.5 shadow-[0_4px_20px_rgba(0,0,0,0.4),0_0_15px_rgba(168,85,247,0.15)] shrink-0">
          <Avatar name={user.full_name} size="xs" status="online" />
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-white truncate">{user.full_name}</div>
            <div className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
              <span className="text-purple-300 font-bold">{user.role}</span>
              <span>&bull;</span>
              <span className="text-zinc-500">{user.employee_code}</span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4 scrollbar-thin">
        {navGroups
          .filter((group) => !group.roles || group.roles.includes(userRole))
          .map((group) => {
            const visibleItems = group.items.filter((i) => i.roles.includes(userRole));
            if (visibleItems.length === 0) return null;
            const isFolded = !!foldedGroups[group.id];

            return (
              <div key={group.id} className="space-y-1">
                {/* Group Header */}
                {!isCollapsed ? (
                  <button
                    onClick={() => toggleGroup(group.id)}
                    className="w-full px-2.5 py-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400 hover:text-zinc-200 transition-colors group cursor-pointer font-bold"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={`w-3 h-3 text-zinc-500 group-hover:text-white transition-transform ${
                        isFolded ? '-rotate-90' : ''
                      }`}
                    />
                  </button>
                ) : (
                  <div className="h-px bg-white/[0.06] my-2 mx-1" />
                )}

                {/* Items */}
                {(!isFolded || isCollapsed) && (
                  <nav className="space-y-1">
                    {visibleItems.map((item) => {
                      const currentFullPath = location.pathname + location.search;
                      const isActive = item.path.includes('?')
                        ? currentFullPath === item.path
                        : location.pathname === item.path && !location.search.includes('view=checklist') ||
                          (item.path !== '/app/dashboard' && location.pathname.startsWith(item.path) && !location.search);
                      const Icon = item.icon;

                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          title={isCollapsed ? item.name : undefined}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all group ${
                            isActive
                              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold shadow-[0_0_20px_rgba(168,85,247,0.4)] border border-white/20'
                              : 'text-zinc-300 hover:text-white hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 shrink-0">
                            <Icon
                              className={`w-4 h-4 ${
                                isActive ? 'text-white' : 'text-zinc-400 group-hover:text-purple-300'
                              }`}
                            />
                            {!isCollapsed && <span>{item.name}</span>}
                          </div>
                          {!isCollapsed && item.badge && (
                            <span
                              className={`px-1.5 py-0.2 text-[9px] font-mono rounded ${
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-purple-950/60 border border-purple-800/40 text-purple-300'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </NavLink>
                      );
                    })}
                  </nav>
                )}
              </div>
            );
          })}
      </div>

      {/* Footer / Expand Trigger */}
      <div className="p-3 border-t border-white/[0.08] shrink-0 flex items-center justify-between">
        {isCollapsed ? (
          <button
            onClick={onToggleCollapse}
            className="w-full p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.1] transition-colors flex justify-center cursor-pointer"
            title="Expand Sidebar"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <div className="w-full flex items-center justify-between text-xs text-zinc-400">
            <span className="font-mono text-[10px]">v2.4.0 • SOC-2</span>
            <button
              onClick={logout}
              className="p-1 rounded text-zinc-400 hover:text-rose-400 transition-colors flex items-center gap-1 cursor-pointer"
              title="Log out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </motion.aside>
  );
};

export default Sidebar;
