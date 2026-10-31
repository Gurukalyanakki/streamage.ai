import React, { forwardRef } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, icon, startIcon, endIcon, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    const leadingIcon = startIcon || icon;

    return (
      <div className="w-full space-y-1.5 text-left">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-semibold text-slate-200">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leadingIcon && (
            <div className="absolute left-3.5 text-slate-400 pointer-events-none shrink-0">
              {leadingIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={`w-full bg-[#0e1224]/60 backdrop-blur-xl text-white text-xs md:text-sm rounded-xl border px-3.5 py-2.5 transition-all duration-200 placeholder:text-slate-500 focus:outline-none shadow-[inset_0_1px_1px_0_rgba(0,0,0,0.2)] ${
              leadingIcon ? 'pl-10' : ''
            } ${endIcon ? 'pr-10' : ''} ${
              error
                ? 'border-rose-500/80 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                : 'border-white/18 hover:border-white/30 focus:border-indigo-400 focus:bg-[#141936]/75 focus:ring-2 focus:ring-indigo-500/20'
            } ${className}`}
            {...props}
          />
          {endIcon && (
            <div className="absolute right-3.5 text-slate-400 shrink-0">
              {endIcon}
            </div>
          )}
        </div>
        {error && <p className="text-[11px] text-rose-400 font-medium">{error}</p>}
        {!error && helperText && <p className="text-[11px] text-slate-400">{helperText}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
