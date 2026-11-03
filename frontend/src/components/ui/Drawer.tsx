import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  position?: 'right' | 'left' | 'bottom';
  size?: 'sm' | 'md' | 'lg' | 'full';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  position = 'right',
  size = 'md',
  children,
  footer,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-xl',
    full: 'max-w-full',
  };

  const initialMotion = {
    right: { x: '100%', y: 0 },
    left: { x: '-100%', y: 0 },
    bottom: { x: 0, y: '100%' },
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Frosted Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#05060d]/70 backdrop-blur-2xl"
          />

          {/* Elevated Glass Drawer */}
          <div className={`fixed inset-y-0 ${position === 'left' ? 'left-0' : 'right-0'} flex max-w-full`}>
            <motion.div
              initial={initialMotion[position]}
              animate={{ x: 0, y: 0 }}
              exit={initialMotion[position]}
              transition={{ type: 'spring', damping: 28, stiffness: 240 }}
              className={`w-screen ${sizeClasses[size]} bg-[#10142a]/85 backdrop-blur-[36px] border-${position === 'left' ? 'r' : 'l'} border-white/20 shadow-[0_30px_80px_-15px_rgba(0,0,0,0.8)] flex flex-col justify-between z-10`}
            >
              {/* Header */}
              {(title || subtitle) && (
                <div className="p-5 border-b border-white/10 flex items-center justify-between gap-4 bg-white/[0.03]">
                  <div>
                    {title && <h3 className="text-lg font-bold text-white tracking-tight">{title}</h3>}
                    {subtitle && <p className="text-xs text-slate-300 mt-1">{subtitle}</p>}
                  </div>
                  <button
                    onClick={onClose}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Body */}
              <div className="flex-1 p-5 overflow-y-auto">{children}</div>

              {/* Footer */}
              {footer && (
                <div className="p-4 bg-white/[0.03] border-t border-white/10 flex items-center justify-end gap-3 backdrop-blur-xl">
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default Drawer;
