import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { cn } from "@/utils/cn";

const wrap = (min: number, max: number, v: number) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

interface VelocityMarqueeProps {
  children: ReactNode;
  /** Base speed, % of one copy per second */
  baseVelocity?: number;
  className?: string;
  /** Number of repeated copies (4 is seamless for most widths) */
  copies?: number;
}

/**
 * Marquee that inherits the page's scroll velocity: speeds up as you scroll,
 * and flips direction when you scroll back. One rAF loop, transform only,
 * paused when off-screen. Static under reduced motion.
 */
export function VelocityMarquee({
  children,
  baseVelocity = 3,
  className,
  copies = 4,
}: VelocityMarqueeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "10% 0px" });
  const reduce = usePrefersReducedMotion();

  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 380 });
  const factor = useTransform(smooth, [0, 1400], [0, 4.5], { clamp: false });
  const dir = useRef(1);

  const step = 100 / copies;
  const x = useTransform(baseX, (v) => `${wrap(-step, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (!inView || reduce) return;
    let move = dir.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < -0.05) dir.current = -1;
    else if (f > 0.05) dir.current = 1;
    move += dir.current * Math.abs(move) * Math.abs(f);
    baseX.set(baseX.get() + move);
  });

  return (
    <div ref={ref} className={cn("overflow-hidden whitespace-nowrap", className)}>
      <motion.div className="flex w-max will-change-transform" style={{ x }}>
        {Array.from({ length: copies }).map((_, i) => (
          <div key={i} aria-hidden={i > 0} className="flex shrink-0 items-center">
            {children}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
