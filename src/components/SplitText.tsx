import { motion } from "motion/react";
import type { ElementType } from "react";
import { easeExpo, viewportOnce } from "@/lib/motion";
import { cn } from "@/utils/cn";

interface CharsProps {
  text: string;
  className?: string;
  as?: ElementType;
  /** Controlled mode — when defined drives the animation instead of viewport */
  show?: boolean;
  delay?: number;
  stagger?: number;
  duration?: number;
  /** Letters lift on hover (fine pointers only) */
  lift?: boolean;
  /** Add a subtle rotation to the rise */
  tilt?: boolean;
}

/**
 * Per-character reveal. Each letter rises out of a per-word clipping mask
 * with a small blur, staggered. Full text is kept for assistive tech.
 * transform + opacity + filter only; the DOM count is proportional to the
 * headline length, so keep it for display type.
 */
export function Chars({
  text,
  className,
  as = "span",
  show,
  delay = 0,
  stagger = 0.028,
  duration = 1.05,
  lift = false,
  tilt = true,
}: CharsProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Comp = (motion as any)[as as string] ?? motion.span;
  const words = text.split(" ");
  let i = 0;

  return (
    <Comp
      className={cn(lift && "lift-chars", className)}
      initial="hidden"
      {...(show === undefined
        ? { whileInView: "show", viewport: viewportOnce }
        : { animate: show ? "show" : "hidden" })}
    >
      <span className="sr-only">{text}</span>
      {words.map((word, w) => (
        <span
          key={`${word}-${w}`}
          aria-hidden
          className="inline-block whitespace-nowrap"
          style={w < words.length - 1 ? { marginRight: "0.28em" } : undefined}
        >
          <span className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] pr-[0.06em] -mr-[0.06em] pl-[0.03em] -ml-[0.03em] align-bottom">
            {word.split("").map((ch, c) => {
              const idx = i++;
              return (
                <motion.span
                  key={`${ch}-${c}`}
                  className="char"
                  variants={{
                    hidden: {
                      y: "115%",
                      opacity: 0,
                      rotate: tilt ? 8 : 0,
                      filter: "blur(6px)",
                    },
                    show: {
                      y: "0%",
                      opacity: 1,
                      rotate: 0,
                      filter: "blur(0px)",
                      transition: {
                        duration,
                        ease: easeExpo,
                        delay: delay + idx * stagger,
                      },
                    },
                  }}
                  style={{ transformOrigin: "0% 100%" }}
                >
                  {ch}
                </motion.span>
              );
            })}
          </span>
        </span>
      ))}
    </Comp>
  );
}
