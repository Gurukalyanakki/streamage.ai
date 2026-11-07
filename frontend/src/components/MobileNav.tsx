import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  Menu,
  X
} from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';

export const MobileNav: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const primaryMobileItems = [
    { name: 'Home', path: '/app/dashboard', icon: LayoutDashboard },
    { name: 'My Work', path: '/app/my-work', icon: CheckSquare },
    { name: 'Projects', path: '/app/projects', icon: FolderKanban },
    { name: 'AI', path: '/app/ai', icon: Sparkles },
  ];

  const secondaryMobileItems = [
    { name: 'My Checklist', path: '/app/my-work?view=checklist', icon: ListChecks },
    { name: 'Team', path: '/app/team', icon: Users },
    { name: 'Departments', path: '/app/departments', icon: Building2 },
    { name: 'Blockers', path: '/app/blockers', icon: AlertTriangle },
    { name: 'Analytics', path: '/app/analytics', icon: BarChart3 },
    { name: 'Notifications', path: '/app/notifications', icon: Bell },
    { name: 'Settings', path: '/app/settings', icon: Settings },
  ];

  return (
    <>
      {/* Fixed Bottom Navigation Bar for Mobile (< 768px) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#050508]/95 backdrop-blur-xl border-t border-white/[0.08] px-2 py-1.5 flex items-center justify-around">
        {primaryMobileItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition-all ${isActive ? 'text-indigo-400 font-semibold' : 'text-zinc-500 hover:text-zinc-300'
                }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] mt-0.5">{item.name}</span>
            </NavLink>
          );
        })}

        {/* More Button */}
        <button
          onClick={() => setIsMoreOpen(true)}
          className="flex flex-col items-center justify-center p-1.5 rounded-xl text-zinc-500 hover:text-zinc-300 transition-all"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">More</span>
        </button>
      </div>

      {/* Full-Height Mobile Drawer for Secondary Modules */}
      <AnimatePresence>
        {isMoreOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md md:hidden flex flex-col justify-end" onClick={() => setIsMoreOpen(false)}>
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#0C0C0F] border-t border-white/10 rounded-t-3xl p-6 space-y-6 max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <h3 className="text-base font-semibold text-white">All Modules</h3>
                <button onClick={() => setIsMoreOpen(false)} className="p-1 rounded-lg text-zinc-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {secondaryMobileItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsMoreOpen(false)}
                      className={`p-3 rounded-2xl border transition-all flex items-center gap-3 ${isActive
                          ? 'bg-indigo-600/20 border-indigo-500/40 text-white font-semibold'
                          : 'bg-white/[0.02] border-white/[0.06] text-zinc-400 hover:text-white'
                        }`}
                    >
                      <div className="p-2 rounded-xl bg-white/[0.04] text-indigo-400">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span>{item.name}</span>
                    </NavLink>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default MobileNav;
