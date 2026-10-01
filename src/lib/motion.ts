import type { Transition, Variants } from "motion/react";

/**
 * Motion vocabulary. Springs for anything that moves (they start from the
 * current value and can be interrupted), expo easing for reveals/blur.
 */
export const springs = {
  /** UI elements: quick, no overshoot */
  snappy: { type: "spring", stiffness: 420, damping: 36, mass: 0.8 } as Transition,
  /** Default for most positional changes */
  soft: { type: "spring", stiffness: 170, damping: 26, mass: 1 } as Transition,
  /** Large surfaces (menus, panels) */
  panel: { type: "spring", stiffness: 240, damping: 34, mass: 1 } as Transition,
  /** Hover scale on images */
  hover: { type: "spring", stiffness: 150, damping: 22, mass: 1 } as Transition,
  /** Slow, weighty */
  slow: { type: "spring", stiffness: 70, damping: 20, mass: 1.2 } as Transition,
};

export const easeExpo = [0.16, 1, 0.3, 1] as const;
export const easeQuart = [0.76, 0, 0.24, 1] as const;

export const reveal: Transition = { duration: 1.1, ease: easeExpo };

/** Blur-to-sharp reveal used for headlines and images */
export const blurIn: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(10px)" },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 1.1, ease: easeExpo, delay: i * 0.08 },
  }),
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, ease: easeExpo, delay: i * 0.06 },
  }),
};

export const stagger = (staggerChildren = 0.06, delayChildren = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren, delayChildren } },
});

export const viewportOnce = { once: true, margin: "-12% 0px -8% 0px" } as const;
