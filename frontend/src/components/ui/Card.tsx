import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'default' | 'glass' | 'interactive' | 'ai' | 'glow';
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  className = '',
  ...props
}) => {
  const variantClasses = {
    default:
      'bg-[#121020]/50 backdrop-blur-[28px] border border-white/[0.14] rounded-3xl p-5 sm:p-6 shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_1px_0_rgba(255,255,255,0.15)] hover:border-purple-500/40 hover:bg-[#1a1630]/60 hover:shadow-[0_12px_40px_rgba(0,0,0,0.5),0_0_25px_rgba(168,85,247,0.2),inset_0_1px_1px_0_rgba(255,255,255,0.25)] hover:-translate-y-0.5 transition-all duration-300',
    glass:
      'bg-[#121020]/60 backdrop-blur-[32px] border border-white/[0.18] rounded-3xl p-5 sm:p-6 shadow-[0_12px_40px_rgba(0,0,0,0.45),inset_0_1px_1px_0_rgba(255,255,255,0.2)] hover:border-purple-400/50 hover:shadow-[0_16px_48px_rgba(0,0,0,0.55),0_0_30px_rgba(168,85,247,0.25)] transition-all duration-300',
    interactive:
      'bg-[#121020]/50 hover:bg-[#1a1630]/65 backdrop-blur-[28px] border border-white/[0.14] hover:border-purple-500/50 rounded-3xl transition-all duration-300 cursor-pointer p-5 sm:p-6 hover:-translate-y-1 shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_1px_0_rgba(255,255,255,0.15)] hover:shadow-[0_20px_50px_rgba(0,0,0,0.55),0_0_35px_rgba(168,85,247,0.25),inset_0_1px_1px_0_rgba(255,255,255,0.25)]',
    ai:
      'bg-gradient-to-b from-purple-950/40 to-[#100e1c]/70 backdrop-blur-[32px] border border-purple-500/35 hover:border-purple-400/60 rounded-3xl p-5 sm:p-6 shadow-[0_16px_48px_rgba(0,0,0,0.45),0_0_35px_rgba(168,85,247,0.22),inset_0_1px_1px_0_rgba(255,255,255,0.2)] transition-all duration-300',
    glow:
      'bg-gradient-to-b from-[#201a38]/60 to-[#100e1e]/70 backdrop-blur-[32px] border border-purple-500/40 hover:border-purple-500/60 rounded-3xl p-5 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.55),0_0_40px_rgba(168,85,247,0.28),inset_0_1px_1px_0_rgba(255,255,255,0.2)] hover:shadow-[0_25px_70px_rgba(0,0,0,0.65),0_0_50px_rgba(168,85,247,0.4)] transition-all duration-300',
  };

  return (
    <div
      className={`${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <div className={`pb-3.5 mb-3.5 border-b border-white/[0.1] ${className}`}>{children}</div>;

export const CardTitle: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <h3 className={`text-base sm:text-lg font-bold text-white tracking-tight ${className}`}>{children}</h3>;

export const CardDescription: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <p className={`text-xs text-slate-300 mt-1 leading-relaxed ${className}`}>{children}</p>;

export default Card;
