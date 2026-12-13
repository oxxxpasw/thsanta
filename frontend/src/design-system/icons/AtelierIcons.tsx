import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
  strokeWidth?: number;
}

const defaults = { size: 20, strokeWidth: 1.5 };

export const IconAtelierHome: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 10.5L12 4L20 10.5V19.5C20 20.05 19.55 20.5 19 20.5H5C4.45 20.5 4 20.05 4 19.5V10.5Z"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path d="M9.5 20.5V14.5H14.5V20.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
  </svg>
);

export const IconAtelierStocking: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="3.5" width="9" height="4" rx="1.5" stroke="currentColor" strokeWidth={strokeWidth} />
    <path
      d="M8.5 7.5V14.5C8.5 16.2 9.4 17.8 11 18.6L14.4 20.3C16.1 21.1 18.2 20.3 18.8 18.5C19.3 17 18.5 15.3 17 14.6L15 13.7V7.5"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IconAtelierGift: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="9" width="16" height="3.5" rx="1" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M5.5 12.5V19.5C5.5 20.05 5.95 20.5 6.5 20.5H17.5C18.05 20.5 18.5 20.05 18.5 19.5V12.5" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M12 9V20.5" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M12 9C12 6.8 9.8 5 8 5.8C6.6 6.4 7.2 8.8 9.4 9H12Z" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
    <path d="M12 9C12 6.8 14.2 5 16 5.8C17.4 6.4 16.8 8.8 14.6 9H12Z" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
  </svg>
);

export const IconAtelierCard: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="3.5" width="16" height="17" rx="2.5" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M8 8.5H16M8 12H13" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    <circle cx="15" cy="16" r="1.5" stroke="currentColor" strokeWidth={strokeWidth} />
  </svg>
);

export const IconAtelierUser: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="8.2" r="3.5" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M5.2 19.5C6.2 16 8.8 14.2 12 14.2C15.2 14.2 17.8 16 18.8 19.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

export const IconAtelierWaxSeal: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.2L14.4 4.6L17.1 4.4L18.3 6.9L20.6 8.3L19.9 10.9L20.8 13.5L18.7 15.2L17.9 17.8L15.2 18.2L13.1 20L10.6 19.1L8 19.8L6.5 17.5L4 16.4L4.4 13.7L3.2 11.3L4.9 9.2L4.9 6.5L7.5 5.6L9.2 3.4L12 3.2Z"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <circle cx="12" cy="11.6" r="3.5" stroke="currentColor" strokeWidth={strokeWidth} />
  </svg>
);

export const IconAtelierShare: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 15V4.5M12 4.5L8 8.5M12 4.5L16 8.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 13.5V18.5C5 19.3 5.7 20 6.5 20H17.5C18.3 20 19 19.3 19 18.5V13.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

export const IconAtelierLock: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M8.5 10.5V7.8C8.5 5.8 10.1 4.2 12 4.2C13.9 4.2 15.5 5.8 15.5 7.8V10.5" stroke="currentColor" strokeWidth={strokeWidth} />
    <circle cx="12" cy="15.2" r="1.2" fill="currentColor" />
  </svg>
);

export const IconAtelierBack: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M15 5.5L8.5 12L15 18.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconAtelierArrowRight: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5 12H19M19 12L13.5 6.5M19 12L13.5 17.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconAtelierSpark: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.5L13.9 9.1L19.5 11L13.9 12.9L12 18.5L10.1 12.9L4.5 11L10.1 9.1L12 3.5Z"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </svg>
);

export const IconAtelierCheck: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5.5 12.5L9.8 16.8L18.5 7.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconAtelierClose: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

export const IconAtelierSearch: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M16 16L20 20" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

export const IconAtelierCopy: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="8.5" y="8.5" width="11" height="11" rx="2" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M15.5 8.5V6.5C15.5 5.4 14.6 4.5 13.5 4.5H6.5C5.4 4.5 4.5 5.4 4.5 6.5V13.5C4.5 14.6 5.4 15.5 6.5 15.5H8.5" stroke="currentColor" strokeWidth={strokeWidth} />
  </svg>
);

export const IconAtelierSettings: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M4.5 7.5H19.5M4.5 16.5H19.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    <circle cx="9" cy="7.5" r="2.2" fill="#FFFCF6" stroke="currentColor" strokeWidth={strokeWidth} />
    <circle cx="15" cy="16.5" r="2.2" fill="#FFFCF6" stroke="currentColor" strokeWidth={strokeWidth} />
  </svg>
);

export const IconAtelierShield: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.5L19 6.2V11.6C19 16 15.9 19.6 12 20.8C8.1 19.6 5 16 5 11.6V6.2L12 3.5Z"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path d="M9.5 12L11.3 13.8L14.8 10" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconAtelierFlag: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M6 20V4.5M6 5H17.5L15.2 8.8L17.5 12.5H6" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconAtelierRefresh: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M19 8.5C17.6 5.9 15 4.2 12 4.2C7.7 4.2 4.2 7.7 4.2 12C4.2 16.3 7.7 19.8 12 19.8C15.5 19.8 18.5 17.5 19.5 14.3" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    <path d="M19.5 4.5V8.8H15.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconAtelierTrash: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M4.5 7H19.5M9.5 4.5H14.5M7 7L7.8 18.6C7.9 19.4 8.5 20 9.3 20H14.7C15.5 20 16.1 19.4 16.2 18.6L17 7" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconAtelierAt: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M15.5 8.5V13C15.5 14.4 16.6 15.5 18 15.5C19.4 15.5 20.2 14.1 20.2 12C20.2 7.5 16.5 4 12 4C7.5 4 4 7.5 4 12C4 16.5 7.5 20 12 20C14 20 15.8 19.3 17.2 18.1" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

export const IconAtelierDownload: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 4.5V15.5M12 15.5L8 11.5M12 15.5L16 11.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 17.5V19C5 19.6 5.4 20 6 20H18C18.6 20 19 19.6 19 19V17.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

export const IconAtelierEyeOff: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M3.5 12C5.4 8.3 8.5 6.5 12 6.5C15.5 6.5 18.6 8.3 20.5 12C18.6 15.7 15.5 17.5 12 17.5C8.5 17.5 5.4 15.7 3.5 12Z" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M5 5L19 19" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

export const IconAtelierSend: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M20.5 4.5L3.8 11.2L10.3 13.7L12.8 20.2L20.5 4.5Z" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
    <path d="M10.3 13.7L20.5 4.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

export const IconAtelierUpload: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M12 15.5V4.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    <path d="M7.5 9L12 4.5L16.5 9" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.5 16.5V19C4.5 19.83 5.17 20.5 6 20.5H18C18.83 20.5 19.5 19.83 19.5 19V16.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);

export const IconAtelierFeed: React.FC<IconProps> = ({
  className = '',
  size = defaults.size,
  strokeWidth = defaults.strokeWidth,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4.5" width="16" height="6" rx="2" stroke="currentColor" strokeWidth={strokeWidth} />
    <rect x="4" y="13.5" width="16" height="6" rx="2" stroke="currentColor" strokeWidth={strokeWidth} />
    <path d="M7.5 7.5H12.5M7.5 16.5H14.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
  </svg>
);
