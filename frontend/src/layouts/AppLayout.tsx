import React, { useState, useEffect } from 'react';
import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../features/auth/AuthContext';
import { Sidebar } from '../components/Sidebar';
import { TopBar } from '../components/TopBar';
import { MobileNav } from '../components/MobileNav';
import { Drawer } from '../components/ui/Drawer';
import { TaskCreateModal } from '../features/tasks/TaskCreateModal';

export const AppLayout: React.FC = () => {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('streamage_sidebar_collapsed') === 'true';
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('streamage_sidebar_collapsed', String(next));
      return next;
    });
  };

  // Global Keyboard Shortcuts (Rule 43)
  useEffect(() => {
    let lastKey = '';
    let lastKeyTime = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger single-letter shortcuts when typing in inputs
      const target = e.target as HTMLElement;
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;

      if (e.key === 'Escape') {
        setIsCreateTaskOpen(false);
        setIsMobileMenuOpen(false);
        return;
      }

      if (isInput) return;

      // 'c' or 'C' -> Quick Create Task
      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setIsCreateTaskOpen(true);
        return;
      }

      const now = Date.now();
      if (lastKey === 'g' && now - lastKeyTime < 1000) {
        if (e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          navigate('/app/dashboard');
        } else if (e.key === 't' || e.key === 'T') {
          e.preventDefault();
          navigate('/app/tasks');
        } else if (e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          navigate('/app/projects');
        } else if (e.key === 'm' || e.key === 'M' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          navigate('/app/my-work');
        }
        lastKey = '';
        return;
      }

      if (e.key === 'g' || e.key === 'G') {
        lastKey = 'g';
        lastKeyTime = now;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center relative overflow-hidden studio-mesh-bg">
        <div className="flex flex-col items-center gap-4 relative z-10">
          <div className="w-12 h-12 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin shadow-[0_0_20px_rgba(99,102,241,0.5)]" />
          <p className="text-xs text-zinc-400 font-medium tracking-wide">Initializing Streamage.ai Session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const sidebarWidth = isSidebarCollapsed ? 76 : 260;

  return (
    <div className="min-h-screen bg-transparent text-zinc-100 flex overflow-x-hidden relative select-none z-10">
      {/* Desktop Persistent Glassmorphic Sidebar */}
      <div className="hidden md:block z-30">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={toggleSidebar}
        />
      </div>

      {/* Mobile Drawer Overlay */}
      <Drawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        position="left"
        size="sm"
      >
        <Sidebar onToggleCollapse={() => setIsMobileMenuOpen(false)} />
      </Drawer>

      {/* Main Container */}
      <div
        className="flex-1 flex flex-col min-h-screen transition-all duration-200 relative z-10 pb-16 md:pb-0"
        style={{ paddingLeft: typeof window !== 'undefined' && window.innerWidth >= 768 ? sidebarWidth : 0 }}
      >
        <TopBar
          onOpenCreateTask={() => setIsCreateTaskOpen(true)}
          onMobileMenuToggle={() => setIsMobileMenuOpen(true)}
        />

        {/* Dynamic Page Router */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileNav />

      {/* Global Task Creation Modal */}
      <TaskCreateModal
        isOpen={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        onSuccess={() => {
          setIsCreateTaskOpen(false);
          window.dispatchEvent(new CustomEvent('task_created'));
        }}
      />
    </div>
  );
};

export default AppLayout;
