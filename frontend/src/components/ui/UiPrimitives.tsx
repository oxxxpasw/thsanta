import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const CozyCard: React.FC<CardProps> = ({ children, className = '' }) => (
  <div
    className={`rounded-3xl bg-[#F8EDE5]/95 border border-[#853D50]/10 shadow-[var(--shadow-card)] p-5 ${className}`}
  >
    {children}
  </div>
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
    primary:
      'bg-[#D94B55] text-[#FFF7EF] hover:bg-[#c5414b] active:scale-[0.98] shadow-[0_8px_18px_-6px_rgba(217,75,85,0.45)]',
    secondary:
      'bg-[#FFE7C7] text-[#853D50] hover:bg-[#f7dbae] active:scale-[0.98] border border-[#E9B85F]/40',
    outline:
      'bg-[#FFF7EF] text-[#853D50] border border-[#853D50]/20 hover:bg-[#F8EDE5] active:scale-[0.98]',
    ghost: 'bg-transparent text-[#853D50] hover:bg-[#F8EDE5]',
    danger: 'bg-[#853D50] text-[#FFF7EF] hover:bg-[#6f3142] active:scale-[0.98]',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 font-display font-bold text-sm transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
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

export const ToastBanner: React.FC<{
  message: string | null;
  tone?: 'success' | 'error' | 'info';
}> = ({ message, tone = 'success' }) => {
  if (!message) return null;
  const tones = {
    success: 'bg-[#76A887] text-[#FFF7EF]',
    error: 'bg-[#D94B55] text-[#FFF7EF]',
    info: 'bg-[#853D50] text-[#FFF7EF]',
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      role="status"
      aria-live="polite"
      className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl shadow-lg font-display font-bold text-sm max-w-[90vw] text-center ${tones[tone]}`}
    >
      {message}
    </motion.div>
  );
};
