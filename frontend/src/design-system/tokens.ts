import type { Transition, Variants } from 'framer-motion';

export const ATELIER_COLORS = {
  porcelain: '#FFF9F3',
  warmIvory: '#F5EBDD',
  champagne: '#D9BC91',
  deepBurgundy: '#672D3D',
  cherry: '#A64150',
  forest: '#304B3D',
  graphite: '#302B2A',
  muted: '#9B8C83',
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
  stiffness: 260,
  damping: 26,
  mass: 0.9,
};

export const atelierSmooth: Transition = {
  duration: 0.42,
  ease: ATELIER_EASE,
};

export const atelierPageVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: ATELIER_EASE },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.22, ease: ATELIER_EASE },
  },
};

export const atelierStaggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const atelierItemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.36, ease: ATELIER_EASE },
  },
};
