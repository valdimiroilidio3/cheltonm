import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { cn } from "@/utils/cn";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/hooks";
import { springs } from "@/lib/motion";

type CursorState = "default" | "view" | "link" | "cta";

const SIZE: Record<CursorState, number> = {
  default: 12,
  link: 30,
  cta: 20,
  view: 92,
};

/**
 * Minimal custom cursor. Desktop only (hover + fine pointer).
 * State is read from the nearest `[data-cursor]` attribute so components
 * don't need to know about it.
 */
export function Cursor() {
  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();
  const location = useLocation();
  const [state, setState] = useState<CursorState>("default");
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const visibleRef = useRef(false);

  /* A navegação troca o conteúdo debaixo do ponteiro sem mover o rato:
     o rótulo "Ver" não pode ficar colado à página seguinte. */
  useEffect(() => {
    setState("default");
  }, [location.pathname]);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const cfg = reduce
    ? { stiffness: 2000, damping: 100, mass: 0.2 }
    : { stiffness: 700, damping: 50, mass: 0.45 };
  const sx = useSpring(x, cfg);
  const sy = useSpring(y, cfg);

  /* Estritamente opt-in: só ativa se for ponteiro fino e movimento ativado */
  const isEnabled =
    fine &&
    !reduce &&
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  useEffect(() => {
    if (!isEnabled) return;
    const root = document.documentElement;
    root.classList.add("has-cursor");

    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      x.set(e.clientX);
      y.set(e.clientY);
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }
      const target = e.target as Element | null;
      const el = target?.closest?.("[data-cursor]") as HTMLElement | null;
      const next = (el?.dataset.cursor as CursorState | undefined) ?? "default";
      setState((prev) => (prev === next ? prev : next));
    };
    const onLeave = () => {
      visibleRef.current = false;
      setVisible(false);
    };
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("mouseleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("blur", onUp);

    return () => {
      root.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      root.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", onUp);
    };
  }, [isEnabled, x, y]);

  if (!isEnabled) return null;

  const size = SIZE[state];
  const isView = state === "view";

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[999999] transform-gpu"
      style={{ x: sx, y: sy }}
    >
      <motion.div
        className={cn(
          "flex items-center justify-center rounded-full transition-colors duration-150",
          isView
            ? "bg-fg text-bg shadow-2xl ring-2 ring-white/40 font-semibold"
            : state === "cta"
            ? "bg-accent text-white shadow-lg ring-2 ring-accent/35 font-semibold"
            : state === "link"
            ? "bg-accent/85 backdrop-blur-md text-white ring-2 ring-white/30 shadow-md"
            : "bg-white mix-blend-difference shadow-sm",
        )}
        style={{ translate: "-50% -50%" }}
        animate={{
          width: size,
          height: size,
          opacity: visible ? 1 : 0,
          scale: pressed ? 0.82 : 1,
        }}
        transition={springs.snappy}
      >
        <motion.span
          className="eyebrow select-none text-[11px] tracking-widest uppercase font-bold"
          animate={{ opacity: isView ? 1 : 0, scale: isView ? 1 : 0.6 }}
          transition={{ duration: 0.2 }}
        >
          Ver
        </motion.span>
      </motion.div>
    </motion.div>
  );
}
