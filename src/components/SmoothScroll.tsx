import Lenis from "lenis";
import { useEffect } from "react";
import { useApp } from "@/lib/app-context";
import { usePrefersReducedMotion } from "@/lib/hooks";

/**
 * Lenis smooth scrolling. Disabled for users who prefer reduced motion —
 * native scrolling is used instead and everything else keeps working.
 */
export function SmoothScroll() {
  const { lenisRef } = useApp();
  const reduce = usePrefersReducedMotion();

  useEffect(() => {
    if (reduce) return;
    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 0.9,
    });
    lenisRef.current = lenis;

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reduce, lenisRef]);

  return null;
}
