import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { usePrefersReducedMotion } from "@/lib/hooks";

/**
 * Maputo → Lisboa. A curved route draws itself with scroll; both cities
 * breathe. SVG stroke-dashoffset (via pathLength) + CSS transforms only.
 */
export function RouteMap({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.45"] });
  const pathLength = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const offsetDistance = useTransform(scrollYProgress, (v) => `${v * 100}%`);

  return (
    <div ref={ref} className={className}>
    <svg
      viewBox="0 0 600 340"
      className="h-auto w-full"
      role="img"
      aria-label="Rota de Maputo, Moçambique, para Lisboa, Portugal"
    >
      {/* Dotted grid */}
      <defs>
        <pattern id="grid-dots" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" className="fill-fg/15" />
        </pattern>
      </defs>
      <rect width="600" height="340" fill="url(#grid-dots)" />

      {/* Route (ghost) */}
      <path
        d="M470 250 C 420 60, 200 40, 110 92"
        className="stroke-fg/12"
        strokeWidth="1"
        strokeDasharray="3 5"
        fill="none"
      />
      {/* Route (drawn) */}
      <motion.path
        d="M470 250 C 420 60, 200 40, 110 92"
        className="stroke-fg"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        style={{ pathLength: reduce ? 1 : pathLength }}
      />
      {/* Traveller */}
      {!reduce && (
        <motion.circle
          r="4"
          className="fill-accent"
          style={{
            offsetPath: "path('M470 250 C 420 60, 200 40, 110 92')",
            offsetDistance,
          }}
        />
      )}

      {/* Maputo */}
      <g transform="translate(470 250)">
        <circle r="18" className="breathe fill-none stroke-fg/40" strokeWidth="1" />
        <circle r="26" className="spin-slow fill-none stroke-fg/25" strokeWidth="1" strokeDasharray="2 6" />
        <circle r="4" className="fill-fg" />
        <text x="14" y="26" className="fill-fg font-mono text-[11px] tracking-[0.12em]">
          MAPUTO
        </text>
        <text x="14" y="40" className="fill-muted font-mono text-[9px] tracking-[0.1em]">
          25.96° S 32.57° E
        </text>
      </g>

      {/* Coimbra */}
      <g transform="translate(110 92)">
        <circle r="18" className="breathe fill-none stroke-fg/40" strokeWidth="1" style={{ animationDelay: "1.3s" }} />
        <circle r="26" className="spin-rev fill-none stroke-fg/25" strokeWidth="1" strokeDasharray="2 6" />
        <circle r="4" className="fill-fg" />
        <text x="-8" y="-30" className="fill-fg font-mono text-[11px] tracking-[0.12em]">
          COIMBRA
        </text>
        <text x="-8" y="-16" className="fill-muted font-mono text-[9px] tracking-[0.1em]">
          40.21° N 8.42° W
        </text>
      </g>
    </svg>
    </div>
  );
}
