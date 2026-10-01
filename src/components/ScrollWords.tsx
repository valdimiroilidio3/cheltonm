import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { cn } from "@/utils/cn";

function Word({
  word,
  progress,
  range,
}: {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const y = useTransform(progress, range, [6, 0]);
  return (
    <motion.span style={{ opacity, y }} className="inline-block will-change-transform">
      {word}
    </motion.span>
  );
}

/**
 * Statement that lights up word by word as you scroll — 1:1 with the
 * gesture, opacity + tiny translate only. Plain text under reduced motion.
 */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.88", "end 0.42"] });
  const words = text.split(" ");

  if (reduce) {
    return (
      <p ref={ref} className={cn(className)}>
        {text}
      </p>
    );
  }

  return (
    <p ref={ref} className={cn(className)}>
      <span className="sr-only">{text}</span>
      {words.map((word, i) => {
        const start = i / words.length;
        const end = Math.min(1, start + 2.2 / words.length);
        return (
          <span key={`${word}-${i}`} aria-hidden>
            <Word word={word} progress={scrollYProgress} range={[start, end]} />
            {i < words.length - 1 ? " " : ""}
          </span>
        );
      })}
    </p>
  );
}
