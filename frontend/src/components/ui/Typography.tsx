import React from 'react';

interface HeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  level?: 1 | 2 | 3 | 4 | 5;
  children: React.ReactNode;
  className?: string;
}

export const Heading: React.FC<HeadingProps> = ({ level = 1, children, className = '', ...props }) => {
  switch (level) {
    case 1:
      return <h1 className={`text-2xl md:text-3xl font-extrabold tracking-tight text-white ${className}`} {...props}>{children}</h1>;
    case 2:
      return <h2 className={`text-xl md:text-2xl font-bold tracking-tight text-white ${className}`} {...props}>{children}</h2>;
    case 3:
      return <h3 className={`text-lg font-semibold tracking-tight text-slate-100 ${className}`} {...props}>{children}</h3>;
    case 4:
      return <h4 className={`text-base font-semibold text-slate-200 ${className}`} {...props}>{children}</h4>;
    case 5:
    default:
      return <h5 className={`text-sm font-medium text-slate-300 ${className}`} {...props}>{children}</h5>;
  }
};

interface TextProps extends React.HTMLAttributes<HTMLParagraphElement> {
  size?: 'xs' | 'sm' | 'base' | 'lg';
  variant?: 'primary' | 'secondary' | 'muted' | 'brand' | 'ai';
  children: React.ReactNode;
  className?: string;
}

export const Text: React.FC<TextProps> = ({
  size = 'sm',
  variant = 'secondary',
  children,
  className = '',
  ...props
}) => {
  const sizeClasses = {
    xs: 'text-[11px] leading-relaxed',
    sm: 'text-xs leading-relaxed',
    base: 'text-sm leading-normal',
    lg: 'text-base leading-normal',
  };

  const variantClasses = {
    primary: 'text-slate-100',
    secondary: 'text-zinc-400',
    muted: 'text-zinc-500',
    brand: 'text-blue-400 font-medium',
    ai: 'text-cyan-400 font-medium',
  };

  return (
    <p className={`${sizeClasses[size]} ${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </p>
  );
};

export const CodeTag: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <span className={`font-mono text-[11px] font-semibold text-zinc-300 bg-zinc-900/90 border border-zinc-800 px-2 py-0.5 rounded ${className}`}>
    {children}
  </span>
);
