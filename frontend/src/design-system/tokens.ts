import type { Transition, Variants } from 'framer-motion';

export const ATELIER_COLORS = {
  porcelain: '#FFF7EF',
  warmIvory: '#FDF1E6',
  champagne: '#F4D5AD',
  deepBurgundy: '#D95B69',
  cherry: '#E57481',
  forest: '#6BA383',
  graphite: '#4D3B3F',
  muted: '#9A8085',
} as const;

export const ATELIER_SPACING = {
  pageX: 'px-5',
  sectionGap: 'space-y-5',
  cardPad: 'p-5',
  compactCardPad: 'p-4',
} as const;

export const ATELIER_RADII = {
  card: 'rounded-[28px]',
  panel: 'rounded-[22px]',
  button: 'rounded-2xl',
  pill: 'rounded-full',
} as const;

export const ATELIER_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const atelierSpring: Transition = {
  type: 'spring',
  stiffness: 280,
  damping: 22,
  mass: 0.85,
};

export const atelierSmooth: Transition = {
  duration: 0.36,
  ease: ATELIER_EASE,
};

export const atelierPageVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: ATELIER_EASE },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.2, ease: ATELIER_EASE },
  },
};

export const atelierStaggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.03,
    },
  },
};

export const atelierItemVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: ATELIER_EASE },
  },
};
