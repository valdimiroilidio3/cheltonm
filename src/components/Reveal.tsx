import { motion, type HTMLMotionProps } from "motion/react";
import type { ElementType, ReactNode } from "react";
import { cn } from "@/utils/cn";
import { easeExpo, viewportOnce } from "@/lib/motion";

/* ------------------------------------------------------------------ */
/* Block reveal — fade / rise / (optional) blur, once in viewport        */
/* ------------------------------------------------------------------ */
interface RevealProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children: ReactNode;
  delay?: number;
  y?: number;
  blur?: boolean;
  duration?: number;
  as?: ElementType;
  /** Controlled mode: when defined, drives the animation instead of viewport */
  show?: boolean;
}

export function Reveal({
  children,
  delay = 0,
  y = 22,
  blur = false,
  duration = 1,
  as = "div",
  show,
  className,
  ...rest
}: RevealProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Comp = (motion as any)[as as string] ?? motion.div;
  // Only touch `filter` when blur is requested — a residual blur(0px) would
  // otherwise create a stacking/backdrop root and soften text rendering.
  const hidden = blur ? { opacity: 0, y, filter: "blur(10px)" } : { opacity: 0, y };
  const visible = blur ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 1, y: 0 };

  return (
    <Comp
      className={cn(className)}
      initial={hidden}
      {...(show === undefined
        ? { whileInView: visible, viewport: viewportOnce }
        : { animate: show ? visible : hidden })}
      transition={{ duration, ease: easeExpo, delay }}
      {...rest}
    >
      {children}
    </Comp>
  );
}

/* ------------------------------------------------------------------ */
/* Word reveal — each word rises out of a clipping mask                  */
/* ------------------------------------------------------------------ */
interface WordsProps {
  text: string;
  className?: string;
  as?: ElementType;
  delay?: number;
  stagger?: number;
  duration?: number;
  show?: boolean;
  lang?: string;
}

export function Words({
  text,
  className,
  as = "p",
  delay = 0,
  stagger = 0.035,
  duration = 0.95,
  show,
  lang,
}: WordsProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Comp = (motion as any)[as as string] ?? motion.p;
  const words = text.split(" ");

  return (
    <Comp
      className={cn(className)}
      lang={lang}
      initial="hidden"
      {...(show === undefined
        ? { whileInView: "show", viewport: viewportOnce }
        : { animate: show ? "show" : "hidden" })}
    >
      <span className="sr-only">{text}</span>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} aria-hidden>
          <span className="inline-block overflow-hidden align-bottom pb-[0.16em] -mb-[0.16em] pr-[0.04em] -mr-[0.04em]">
            <motion.span
              className="inline-block will-change-transform"
              variants={{
                hidden: { y: "110%", opacity: 0 },
                show: {
                  y: "0%",
                  opacity: 1,
                  transition: { duration, ease: easeExpo, delay: delay + i * stagger },
                },
              }}
            >
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Comp>
  );
}
