import React from 'react';
import { Sparkles } from 'lucide-react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'zinc' | 'blue' | 'indigo' | 'purple' | 'fuchsia' | 'emerald' | 'mint' | 'amber' | 'rose' | 'cyan' | 'ai';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'zinc',
  size = 'md',
  icon,
  className = '',
}) => {
  const variantClasses = {
    zinc: 'bg-white/[0.08] text-zinc-300 border-white/14 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] backdrop-blur-md',
    blue: 'bg-blue-950/50 text-blue-300 border-blue-800/40 shadow-[0_0_12px_rgba(59,130,246,0.15)] backdrop-blur-md',
    indigo: 'bg-indigo-950/60 text-indigo-300 border-indigo-800/40 shadow-[0_0_15px_rgba(99,102,241,0.2)] backdrop-blur-md',
    purple: 'bg-purple-950/60 text-purple-300 border-purple-800/40 shadow-[0_0_15px_rgba(168,85,247,0.2)] backdrop-blur-md',
    fuchsia: 'bg-fuchsia-950/50 text-fuchsia-400 border-fuchsia-800/40 shadow-[0_0_15px_rgba(232,121,249,0.2)] backdrop-blur-md',
    emerald: 'bg-emerald-950/50 text-emerald-400 border-emerald-800/40 shadow-[0_0_15px_rgba(52,211,153,0.2)] backdrop-blur-md',
    mint: 'bg-teal-950/50 text-teal-300 border-teal-800/40 shadow-[0_0_15px_rgba(45,212,191,0.2)] backdrop-blur-md',
    amber: 'bg-amber-950/50 text-amber-300 border-amber-800/40 shadow-[0_0_15px_rgba(251,191,36,0.2)] backdrop-blur-md',
    rose: 'bg-rose-950/50 text-rose-300 border-rose-800/40 shadow-[0_0_15px_rgba(244,63,94,0.2)] backdrop-blur-md',
    cyan: 'bg-cyan-950/50 text-cyan-300 border-cyan-800/40 shadow-[0_0_15px_rgba(6,182,212,0.2)] backdrop-blur-md',
    ai: 'bg-gradient-to-r from-purple-950/60 via-indigo-950/60 to-fuchsia-950/60 text-purple-200 border-purple-700/50 shadow-[0_0_20px_rgba(168,85,247,0.3)] backdrop-blur-md',
  };

  const sizeClasses = {
    sm: 'text-[10px] px-2.5 py-0.5 gap-1 font-mono font-bold',
    md: 'text-xs px-3 py-1 gap-1.5 font-mono font-bold',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border tracking-wider uppercase ${
        variantClasses[variant as keyof typeof variantClasses] || variantClasses.zinc
      } ${sizeClasses[size]} ${className}`}
    >
      {variant === 'ai' && !icon ? <Sparkles className="w-3 h-3 text-purple-300 shrink-0" /> : icon}
      <span>{children}</span>
    </span>
  );
};

export default Badge;
