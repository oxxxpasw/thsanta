import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const CozyCard: React.FC<CardProps> = ({ children, className = '' }) => (
  <div className={`ss-paper rounded-[24px] p-5 ${className}`}>{children}</div>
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
    primary: 'ss-cta-primary hover:brightness-105 active:scale-[0.985]',
    secondary: 'ss-cta-secondary hover:brightness-[0.98] active:scale-[0.985]',
    outline:
      'bg-[#FFFFFF] text-[#261A1A] border border-[#DFBE9D] hover:bg-[#FFF6EC] active:scale-[0.985]',
    ghost: 'bg-transparent text-[#642B36] hover:bg-[#FFFFFF]/70 active:scale-[0.985]',
    danger:
      'bg-gradient-to-b from-[#CC353E] to-[#962028] text-white border border-[#841921] hover:brightness-105 active:scale-[0.985] shadow-sm',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 min-h-[48px] font-ui font-bold text-sm tracking-[0.005em] transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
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
    <span className="h-px flex-1 bg-[#EAD6C3]" />
    {label ? (
      <span className="text-[11px] font-bold tracking-wide text-[#7A635E]">
        {label}
      </span>
    ) : (
      <span className="h-1.5 w-1.5 rounded-full bg-[#F5BD58]" />
    )}
    <span className="h-px flex-1 bg-[#EAD6C3]" />
  </div>
);

export const AtelierSkeleton: React.FC<{ className?: string }> = ({ className = 'h-24 w-full' }) => (
  <div
    className={`animate-pulse rounded-[24px] bg-gradient-to-r from-[#F7E8D7] via-[#FFFFFF] to-[#F7E8D7] border border-[#EAD6C3] ${className}`}
    aria-hidden="true"
  />
);

export const ToastBanner: React.FC<{
  message: string | null;
  tone?: 'success' | 'error' | 'info';
}> = ({ message, tone = 'success' }) => {
  if (!message) return null;
  const tones = {
    success: 'bg-[#244A38] text-white border border-[#36704B]',
    error: 'bg-[#B82E36] text-white border border-[#841921]',
    info: 'bg-[#131E33] text-[#FFF6EC] border border-[#2D3E5E]',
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
