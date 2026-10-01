import { useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import { usePrefersReducedMotion } from "./hooks";

/**
 * Skew driven by scroll velocity — the page feels like it has inertia.
 * Returns a MotionValue in degrees, clamped, springy, zero under
 * reduced motion.
 */
export function useScrollSkew(max = 3.2) {
  const reduce = usePrefersReducedMotion();
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { stiffness: 260, damping: 42, mass: 0.9 });
  return useTransform(smooth, [-2600, 0, 2600], reduce ? [0, 0, 0] : [-max, 0, max]);
}
