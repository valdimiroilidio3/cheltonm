import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from "motion/react";
import { useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { cn } from "@/utils/cn";

interface MarqueeProps {
  items: string[];
  /** Base speed in px/s */
  speed?: number;
  className?: string;
  separator?: string;
}

/**
 * Constant linear marquee (per the animate skill: linear easing for constant
 * motion). Scroll velocity nudges speed and direction — a small input that
 * makes the band feel alive without hijacking anything. Reduced-motion users
 * get a static, non-scrolling row.
 */
export function Marquee({ items, speed = 40, className, separator = "✦" }: MarqueeProps) {
  const reduce = usePrefersReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 400,
  });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 4], {
    clamp: false,
  });

  const directionRef = useRef(1);
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let moveBy = directionRef.current * speed * (delta / 1000);
    const vf = velocityFactor.get();
    if (vf < 0) directionRef.current = -1;
    else if (vf > 0) directionRef.current = 1;
    moveBy += directionRef.current * moveBy * Math.abs(vf);
    baseX.set(baseX.get() + (moveBy / window.innerWidth) * 100);
  });

  const row = (
    <span className="flex shrink-0 items-center" aria-hidden>
      {items.map((item) => (
        <span key={item} className="flex items-center">
          <span className="whitespace-nowrap">{item}</span>
          <span className="mx-6 text-muted md:mx-10">{separator}</span>
        </span>
      ))}
    </span>
  );

  return (
    <div className={cn("relative flex w-full overflow-hidden", className)}>
      {reduce ? (
        <div className="flex">{row}</div>
      ) : (
        <motion.div className="flex flex-nowrap" style={{ x }}>
          {row}
          {row}
          {row}
          {row}
        </motion.div>
      )}
    </div>
  );
}
