import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import { site } from "@/data/site";
import { useApp } from "@/lib/app-context";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { easeQuart } from "@/lib/motion";

/**
 * Very short intro: solid surface, name, progress line.
 * Releases `ready` so hero + nav can start their entrance as the curtain lifts.
 */
export function Preloader() {
  const { setReady } = useApp();
  const reduce = usePrefersReducedMotion();
  const [done, setDone] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      if (sessionStorage.getItem("cm_intro_seen") === "1") return true;
    } catch {
      /* private mode */
    }
    /* If the static curtain already covered the wait, don't hold the
       stage a second time — hand straight over to the hero. */
    return performance.now() > 1600;
  });
  const progress = useMotionValue(0);
  const width = useTransform(progress, (v) => `${v}%`);
  const counter = useTransform(progress, (v) => String(Math.round(v)).padStart(3, "0"));

  useEffect(() => {
    /* Returning within the same session: skip the curtain entirely. */
    if (done) {
      setReady(true);
      return;
    }
    const controls = animate(progress, 100, {
      duration: reduce ? 0.3 : 0.85,
      ease: [0.65, 0, 0.35, 1],
      onComplete: () => {
        try {
          sessionStorage.setItem("cm_intro_seen", "1");
        } catch {
          /* private mode — the intro simply plays again */
        }
        setDone(true);
        setReady(true);
      },
    });
    return () => controls.stop();
  }, [progress, reduce, setReady, done]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          key="preloader"
          role="status"
          aria-live="polite"
          aria-label="Loading"
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-fg text-bg"
          exit={reduce ? { opacity: 0 } : { y: "-100%" }}
          transition={reduce ? { duration: 0.3 } : { duration: 0.7, ease: easeQuart }}
        >
          <motion.div
            className="flex flex-col items-center gap-7"
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.35 }}
          >
            <motion.span
              className="eyebrow tracking-[0.32em]"
              initial={{ opacity: 0, filter: "blur(6px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              {site.name}
            </motion.span>
            <div className="h-px w-44 overflow-hidden bg-white/15">
              <motion.div className="h-full bg-bg" style={{ width }} />
            </div>
            <motion.span className="eyebrow tabular-nums opacity-50">{counter}</motion.span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
