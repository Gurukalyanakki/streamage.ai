import React from 'react';
import { Link } from 'react-router-dom';

interface MetallicButtonProps {
  children: React.ReactNode;
  to?: string;
  href?: string;
  variant?: 'primary' | 'secondary' | 'pill';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  className?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}

export const MetallicButton: React.FC<MetallicButtonProps> = ({
  children,
  to,
  href,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'right',
  className = '',
  onClick,
  type = 'button',
  disabled = false,
}) => {
  const sizeClasses = {
    sm: 'px-4 py-1.5 text-xs font-medium rounded-md gap-1.5 h-8',
    md: 'px-5 py-2.5 text-sm font-semibold rounded-lg gap-2 h-10',
    lg: 'px-7 py-3.5 text-base font-semibold rounded-xl gap-2.5 h-12',
  }[size];

  const variantClasses = {
    primary: 'btn-metallic-primary',
    secondary: 'btn-dark-glass',
    pill: 'nav-liquid-pill text-xs font-medium rounded-[7px] px-4 py-2 flex items-center justify-center',
  }[variant];

  const baseClasses = `inline-flex items-center justify-center select-none transition-all duration-300 font-sans ${sizeClasses} ${variantClasses} ${
    disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
  } ${className}`;

  const content = (
    <>
      {icon && iconPosition === 'left' && <span className="flex-shrink-0">{icon}</span>}
      <span>{children}</span>
      {icon && iconPosition === 'right' && <span className="flex-shrink-0">{icon}</span>}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={baseClasses} onClick={onClick}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={baseClasses} onClick={onClick}>
        {content}
      </a>
    );
  }

  return (
    <button type={type} className={baseClasses} onClick={onClick} disabled={disabled}>
      {content}
    </button>
  );
};

export default MetallicButton;
