import { motion, useScroll, useSpring } from "motion/react";

/** One-pixel reading indicator along the top edge. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.6 });

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-px origin-left bg-fg/70 mix-blend-difference"
      style={{ scaleX, backgroundColor: "#fff" }}
    />
  );
}
