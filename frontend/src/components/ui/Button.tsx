import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'glass' | 'ai' | 'outline' | 'white' | 'metallic';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  children?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon,
  iconPosition = 'left',
  children,
  className = '',
  disabled,
  ...props
}) => {
  const baseClasses =
    'inline-flex items-center justify-center font-semibold rounded-full transition-all duration-200 focus:outline-none select-none disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none font-sans cursor-pointer';

  const variantClasses = {
    primary:
      'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white border border-white/20 shadow-[0_0_25px_rgba(168,85,247,0.4),inset_0_1px_1px_0_rgba(255,255,255,0.35)] hover:shadow-[0_0_35px_rgba(168,85,247,0.65),inset_0_1px_1px_0_rgba(255,255,255,0.45)]',
    metallic:
      'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white border border-white/20 shadow-[0_0_25px_rgba(168,85,247,0.4),inset_0_1px_1px_0_rgba(255,255,255,0.35)] hover:shadow-[0_0_35px_rgba(168,85,247,0.65)]',
    secondary:
      'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 hover:text-white border border-white/[0.14] hover:border-purple-500/40 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]',
    outline:
      'bg-transparent border border-white/18 hover:border-purple-500/40 hover:bg-white/[0.08] text-zinc-200 hover:text-white backdrop-blur-md',
    ghost:
      'bg-transparent hover:bg-white/[0.08] text-zinc-300 hover:text-white',
    danger:
      'bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-500/35 backdrop-blur-md shadow-[0_0_20px_rgba(244,63,94,0.3)]',
    glass:
      'bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 hover:text-white border border-white/[0.14] hover:border-purple-500/40 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.12)]',
    ai:
      'bg-gradient-to-r from-purple-900/40 via-indigo-900/40 to-fuchsia-900/40 hover:from-purple-900/60 hover:via-indigo-900/60 hover:to-fuchsia-900/60 text-purple-200 border border-purple-500/40 backdrop-blur-md shadow-[0_0_25px_rgba(168,85,247,0.35),inset_0_1px_1px_0_rgba(255,255,255,0.2)]',
    white:
      'bg-white text-zinc-900 hover:bg-zinc-100 border border-white shadow-[0_4px_20px_rgba(255,255,255,0.3)]',
  };

  const sizeClasses = {
    sm: 'text-xs px-4 py-1.5 gap-1.5 h-8',
    md: 'text-xs md:text-sm px-5 py-2.5 gap-2 h-10',
    lg: 'text-sm sm:text-base px-7 py-3 gap-2.5 h-12',
  };

  return (
    <motion.button
      whileHover={{ scale: disabled || isLoading ? 1 : 1.02 }}
      whileTap={{ scale: disabled || isLoading ? 1 : 0.98 }}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0 text-current" />
      ) : (
        icon && iconPosition === 'left' && <span className="shrink-0">{icon}</span>
      )}
      {children && <span>{children}</span>}
      {!isLoading && icon && iconPosition === 'right' && <span className="shrink-0">{icon}</span>}
    </motion.button>
  );
};

export default Button;
