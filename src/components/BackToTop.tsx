import { ArrowUp } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "motion/react";
import { useState } from "react";
import { useApp } from "@/lib/app-context";
import { springs } from "@/lib/motion";

const R = 20;
const CIRC = 2 * Math.PI * R;

/** Floating back-to-top with a linear scroll-progress ring. */
export function BackToTop() {
  const { scrollTo } = useApp();
  const [show, setShow] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  const ring = useTransform(scrollYProgress, [0, 1], [CIRC, 0]);

  useMotionValueEvent(scrollY, "change", (v) => setShow(v > window.innerHeight * 0.9));

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          type="button"
          onClick={() => scrollTo(0)}
          aria-label="Voltar ao topo"
          data-cursor="link"
          className="glass fixed bottom-[92px] right-5 z-[80] flex h-[52px] w-[52px] items-center justify-center rounded-full text-fg md:bottom-[104px] md:right-8"
          initial={{ opacity: 0, scale: 0.9, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 12 }}
          transition={springs.snappy}
          whileTap={{ scale: 0.92 }}
        >
          <svg aria-hidden viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="24" cy="24" r={R} fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.5" />
            <motion.circle
              cx="24"
              cy="24"
              r={R}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              style={{ strokeDashoffset: ring }}
            />
          </svg>
          <ArrowUp size={17} strokeWidth={1.75} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
