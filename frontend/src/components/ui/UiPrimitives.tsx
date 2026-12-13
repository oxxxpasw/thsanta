import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const CozyCard: React.FC<CardProps> = ({ children, className = '' }) => (
  <div className={`atelier-surface rounded-[22px] p-5 ${className}`}>{children}</div>
);

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  fullWidth?: boolean;
  loading?: boolean;
}

export const FestiveButton: React.FC<ButtonProps> = ({
  variant = 'primary',
  fullWidth = false,
  loading = false,
  className = '',
  children,
  disabled,
  ...props
}) => {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'atelier-velvet-cta hover:brightness-105 active:scale-[0.985]',
    secondary: 'atelier-champagne-cta hover:brightness-[0.98] active:scale-[0.985]',
    outline:
      'bg-[#FFFCF6] text-[#392B2A] border-[1.5px] border-[#D8B498] hover:bg-[#FFF4E4] active:scale-[0.985]',
    ghost: 'bg-transparent text-[#642B36] hover:bg-[#FFF4E4]/80 active:scale-[0.985]',
    danger:
      'bg-gradient-to-b from-[#D93D45] to-[#8F1E27] text-[#FFFCF6] border-[1.5px] border-[#7E1922] hover:brightness-105 active:scale-[0.985] shadow-sm',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-3.5 min-h-[48px] font-ui font-bold text-sm tracking-[0.01em] transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        variants[variant]
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <span
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </button>
  );
};

export const AtelierDivider: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex items-center gap-3 my-1">
    <span className="h-px flex-1 bg-[#D8B498]/70" />
    {label ? (
      <span className="text-[11px] font-extrabold tracking-wide text-[#7C625D]">
        {label}
      </span>
    ) : (
      <span className="h-1.5 w-1.5 rounded-full bg-[#F5BD58]" />
    )}
    <span className="h-px flex-1 bg-[#D8B498]/70" />
  </div>
);

export const AtelierSkeleton: React.FC<{ className?: string }> = ({ className = 'h-24 w-full' }) => (
  <div
    className={`animate-pulse rounded-[22px] bg-gradient-to-r from-[#FFF4E4] via-[#FFFCF6] to-[#FFF4E4] border border-[#D8B498]/60 ${className}`}
    aria-hidden="true"
  />
);

export const ToastBanner: React.FC<{
  message: string | null;
  tone?: 'success' | 'error' | 'info';
}> = ({ message, tone = 'success' }) => {
  if (!message) return null;
  const tones = {
    success: 'bg-[#244A38] text-[#FFFCF6] border border-[#36704B]',
    error: 'bg-[#B82E36] text-[#FFFCF6] border border-[#7E1922]',
    info: 'bg-[#642B36] text-[#FFFCF6] border border-[#8A4552]',
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      role="status"
      aria-live="polite"
      className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full shadow-xl font-ui font-bold text-xs tracking-wide max-w-[90vw] text-center ${tones[tone]}`}
    >
      {message}
    </motion.div>
  );
};
