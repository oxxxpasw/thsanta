import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const CozyCard: React.FC<CardProps> = ({ children, className = '' }) => (
  <div className={`atelier-surface rounded-[26px] p-5 ${className}`}>{children}</div>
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
      'bg-[#FFFDF9] text-[#5B3741] border border-[#F0D4C2] hover:bg-[#FFF0DF]/65 active:scale-[0.985]',
    ghost: 'bg-transparent text-[#5B3741] hover:bg-[#FFF0DF]/70 active:scale-[0.985]',
    danger:
      'bg-[#C94D5B] text-[#FFFDFB] hover:bg-[#b74250] active:scale-[0.985] shadow-sm',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2.5 rounded-2xl px-5 py-3.5 min-h-[48px] font-ui font-semibold text-sm tracking-[0.01em] transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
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
    <span className="h-px flex-1 bg-[#F0D4C2]" />
    {label ? (
      <span className="text-[11px] font-bold tracking-wide text-[#9A8085]">
        {label}
      </span>
    ) : (
      <span className="h-1.5 w-1.5 rounded-full bg-[#F4C668]" />
    )}
    <span className="h-px flex-1 bg-[#F0D4C2]" />
  </div>
);

export const AtelierSkeleton: React.FC<{ className?: string }> = ({ className = 'h-24 w-full' }) => (
  <div
    className={`animate-pulse rounded-[24px] bg-gradient-to-r from-[#FFF0E1] via-[#FFF9F3] to-[#FFF0E1] border border-[#F0D4C2] ${className}`}
    aria-hidden="true"
  />
);

export const ToastBanner: React.FC<{
  message: string | null;
  tone?: 'success' | 'error' | 'info';
}> = ({ message, tone = 'success' }) => {
  if (!message) return null;
  const tones = {
    success: 'bg-[#6BA383] text-[#FFFDFB] border border-[#BFE0CB]',
    error: 'bg-[#D95B69] text-[#FFFDFB] border border-[#F6C8CF]',
    info: 'bg-[#5B3741] text-[#FFFDFB] border border-[#F4D5AD]/50',
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      role="status"
      aria-live="polite"
      className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-xl font-ui font-semibold text-xs tracking-wide max-w-[90vw] text-center ${tones[tone]}`}
    >
      {message}
    </motion.div>
  );
};
