import type { Transition, Variants } from 'framer-motion';

export const ATELIER_COLORS = {
  porcelain: '#FFF4E4',
  warmIvory: '#FFFCF6',
  champagne: '#F5BD58',
  deepBurgundy: '#642B36',
  cherry: '#B82E36',
  forest: '#244A38',
  pine: '#36704B',
  midnight: '#17243A',
  graphite: '#392B2A',
  muted: '#7C625D',
} as const;

export const ATELIER_SPACING = {
  pageX: 'px-4',
  sectionGap: 'space-y-4',
  cardPad: 'p-5',
  compactCardPad: 'p-4',
} as const;

export const ATELIER_RADII = {
  card: 'rounded-[22px]',
  panel: 'rounded-[18px]',
  button: 'rounded-full',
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
  duration: 0.34,
  ease: ATELIER_EASE,
};

export const atelierPageVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.34, ease: ATELIER_EASE },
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
    transition: { duration: 0.3, ease: ATELIER_EASE },
  },
};
