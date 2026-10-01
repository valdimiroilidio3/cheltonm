import { useEffect, useRef, useState } from "react";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/hooks";
import { cn } from "@/utils/cn";

/**
 * Mouse-repel field.
 *
 * A sparse field of typographic glyphs floats over the hero. Each glyph is
 * pushed away from the pointer inside a radius and springs back to its home
 * position when the pointer moves on — so the motion always starts from the
 * current on-screen value and can be interrupted at any instant.
 *
 * Implementation notes:
 * - One single requestAnimationFrame loop drives every glyph and writes
 *   `transform` directly to the node. No React state per frame, no spring
 *   instances, so the cost stays flat regardless of glyph count.
 * - transform + opacity only (compositor friendly).
 * - Desktop (fine pointer) only for repulsion; touch devices get the ambient
 *   drift so the field is still alive.
 * - `prefers-reduced-motion`: static field, no listeners, no loop.
 */

type Particle = {
  /** Home position as a fraction of the container */
  fx: number;
  fy: number;
  glyph: string;
  size: number;
  baseOpacity: number;
  /** Current offset from home, px */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Per-particle mass → varied response */
  mass: number;
  driftPhase: number;
  driftSpeed: number;
  driftAmp: number;
};

const GLYPHS = ["✦", "◦", "+", "→", "×", "C", "M", "※", "/", "•", "UI", "UX"];

/** Deterministic pseudo-random so the layout is stable between renders. */
function rand(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function buildField(count: number): Particle[] {
  const out: Particle[] = [];
  // Poisson-ish jittered grid keeps glyphs from clumping.
  const cols = Math.ceil(Math.sqrt(count * 1.6));
  const rows = Math.ceil(count / cols);
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (i >= count) break;
      const jx = (rand(i + 1) - 0.5) * (1 / cols) * 0.9;
      const jy = (rand(i + 51) - 0.5) * (1 / rows) * 0.9;
      const fx = (c + 0.5) / cols + jx;
      const fy = (r + 0.5) / rows + jy;
      out.push({
        fx: Math.min(0.98, Math.max(0.02, fx)),
        fy: Math.min(0.96, Math.max(0.04, fy)),
        glyph: GLYPHS[Math.floor(rand(i + 101) * GLYPHS.length)],
        size: 10 + rand(i + 201) * 12,
        baseOpacity: 0.14 + rand(i + 301) * 0.3,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        mass: 0.75 + rand(i + 401) * 0.6,
        driftPhase: rand(i + 501) * Math.PI * 2,
        driftSpeed: 0.12 + rand(i + 601) * 0.22,
        driftAmp: 6 + rand(i + 701) * 10,
      });
      i++;
    }
  }
  return out;
}

export function RepelField({
  count = 26,
  radius = 155,
  className,
}: {
  count?: number;
  radius?: number;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const nodesRef = useRef<(HTMLSpanElement | null)[]>([]);
  const partsRef = useRef<Particle[]>([]);
  const pointer = useRef({ x: -9999, y: -9999, down: false });
  const inView = useRef(false);
  const [built, setBuilt] = useState(false);

  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();
  const enabled = !reduce;

  /* Build once */
  useEffect(() => {
    partsRef.current = buildField(count);
    setBuilt(true);
  }, [count]);

  useEffect(() => {
    if (!enabled) return;
    const wrap = wrapRef.current;
    if (!wrap) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let running = false;
    let last = performance.now();
    /** Cached box — refreshed once per frame instead of on every pointermove. */
    let box = { left: 0, top: 0, right: 0, bottom: 0 };

    const measure = () => {
      const r = wrap.getBoundingClientRect();
      w = r.width;
      h = r.height;
      box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    };

    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    measure();

    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
        if (inView.current && !running) {
          running = true;
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }
      },
      { threshold: 0 },
    );
    io.observe(wrap);

    const onMove = (e: PointerEvent) => {
      pointer.current.x = e.clientX;
      pointer.current.y = e.clientY;
    };
    const onDown = (e: PointerEvent) => {
      pointer.current.down = true;
      pointer.current.x = e.clientX;
      pointer.current.y = e.clientY;
    };
    const onUp = () => {
      pointer.current.down = false;
    };
    const onLeave = () => {
      pointer.current.x = -9999;
      pointer.current.y = -9999;
    };
    const onVisibility = () => {
      // `active` already reads document.hidden each frame.
      pointer.current.down = false;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("blur", onLeave);
    document.addEventListener("visibilitychange", onVisibility);

    const tick = (now: number) => {
      // Clamp dt so a background tab doesn't produce a huge jump.
      const dt = Math.min(32, now - last) / 16.6667;
      last = now;

      const parts = partsRef.current;
      const nodes = nodesRef.current;
      // Refresh the cached box once per frame (transform writes never
      // invalidate layout, so this read is cheap).
      const rect = wrap.getBoundingClientRect();
      box = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
      const p = pointer.current;
      // The pointer is tracked in viewport space; convert to local space once.
      const px = p.x - box.left;
      const py = p.y - box.top;
      // Is the cursor anywhere near the field? (60px of slack)
      const pad = 60;
      const active =
        !document.hidden &&
        p.x > box.left - pad &&
        p.x < box.right + pad &&
        p.y > box.top - pad &&
        p.y < box.bottom + pad;
      const R = radius * (p.down ? 1.45 : 1);

      for (let i = 0; i < parts.length; i++) {
        const pt = parts[i];
        const node = nodes[i];
        if (!node) continue;

        const hx = pt.fx * w;
        const hy = pt.fy * h;

        if (active) {
          // Ambient drift keeps the field breathing even without the cursor.
          const t = now / 1000;
          const dx = (hx + pt.x) - px;
          const dy = (hy + pt.y + Math.sin(t * pt.driftSpeed + pt.driftPhase) * pt.driftAmp) - py;
          const dist = Math.hypot(dx, dy) || 0.0001;
          const force = Math.max(0, 1 - dist / R);
          // Cubic falloff: near glyphs flee hard, far ones barely move.
          const f = force * force * force * (28 / pt.mass);
          if (force > 0) {
            pt.vx += (dx / dist) * f * dt;
            pt.vy += (dy / dist) * f * dt;
          }
        }

        // Spring back home (critically damped feel) + velocity damping.
        pt.vx += -pt.x * 0.045 * dt;
        pt.vy += -pt.y * 0.045 * dt;
        pt.vx *= Math.pow(0.9, dt);
        pt.vy *= Math.pow(0.9, dt);
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;

        // Velocity → opacity lift, so energy is visible.
        const speed = Math.hypot(pt.vx, pt.vy);
        const energy = Math.min(1, speed / 14);
        const opacity = pt.baseOpacity + energy * 0.55;

        node.style.transform = `translate(-50%, -50%) translate3d(${pt.x.toFixed(2)}px, ${pt.y.toFixed(2)}px, 0)`;
        node.style.opacity = opacity.toFixed(3);
      }

      if (inView.current) {
        raf = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    return () => {
      cancelAnimationFrame(raf);
      running = false;
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, fine, radius]);

  const parts = partsRef.current;

  return (
    <div
      ref={wrapRef}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 z-[5] overflow-hidden", className)}
    >
      {built &&
        parts.map((pt, i) => (
          <span
            key={i}
            ref={(el) => {
              nodesRef.current[i] = el;
            }}
            className="absolute select-none font-medium leading-none text-white"
            style={{
              left: `${(pt.fx * 100).toFixed(2)}%`,
              top: `${(pt.fy * 100).toFixed(2)}%`,
              fontSize: `${pt.size}px`,
              opacity: pt.baseOpacity,
              transform: "translate(-50%, -50%)",
            }}
          >
            {pt.glyph}
          </span>
        ))}
    </div>
  );
}
