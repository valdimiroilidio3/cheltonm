import { ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useProjects } from "@/admin/store";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/hooks";
import { imageUrl, srcSet } from "@/lib/media";
import { easeExpo, springs, viewportOnce } from "@/lib/motion";
import { cn } from "@/utils/cn";

/**
 * Compact index of all projects. On desktop a floating preview of the cover
 * follows the pointer with a lagging spring and crossfades between rows.
 * The preview is `position: fixed` + transform only, so it never triggers
 * layout; rows use CSS sweeps for the fill.
 */
export function WorkIndex() {
  const projects = useProjects();
  const [active, setActive] = useState<number | null>(null);
  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();

  const mx = useMotionValue(-400);
  const my = useMotionValue(-400);
  const px = useSpring(mx, { stiffness: 210, damping: 26, mass: 0.7 });
  const py = useSpring(my, { stiffness: 210, damping: 26, mass: 0.7 });
  const rot = useSpring(useMotionValue(0), { stiffness: 140, damping: 20 });

  useEffect(() => {
    if (!fine || reduce) return;
    let lastX = 0;
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX);
      my.set(e.clientY);
      // Tilt the card with horizontal velocity — feels like it has weight.
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      rot.set(Math.max(-8, Math.min(8, dx * 0.35)));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [fine, reduce, mx, my, rot]);

  const showPreview = fine && !reduce;

  return (
    <div className="relative mx-auto max-w-[1400px]" onPointerLeave={() => setActive(null)}>
      <motion.ol
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
        className="border-t hairline"
      >
        {projects.map((p, i) => {
          const isActive = active === i;
          return (
            <motion.li
              key={p.slug}
              variants={{
                hidden: { opacity: 0, y: 24 },
                show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: easeExpo } },
              }}
              className="sweep-row group border-b hairline"
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              <Link
                to={`/work/${p.slug}`}
                data-cursor="view"
                className="grid grid-cols-[3ch_1fr_auto] items-center gap-4 py-6 md:grid-cols-12 md:gap-8 md:py-9"
              >
                <span className="eyebrow text-muted transition-colors duration-300 group-hover:text-bg/70 md:col-span-1">
                  {p.index}
                </span>
                <motion.span
                  className="display-md text-[clamp(30px,5vw,80px)] uppercase transition-colors duration-300 group-hover:text-bg md:col-span-6"
                  animate={{ x: isActive && showPreview ? 16 : 0 }}
                  transition={springs.soft}
                >
                  {p.title}
                </motion.span>
                <span className="hidden text-[14px] text-muted transition-colors duration-300 group-hover:text-bg/70 md:col-span-3 md:block">
                  {p.category}
                </span>
                <span className="flex items-center justify-end gap-4 md:col-span-2">
                  <span className="eyebrow text-muted transition-colors duration-300 group-hover:text-bg/70">
                    {p.year}
                  </span>
                  <span
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full border hairline transition-[transform,background-color,color,border-color] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]",
                      "group-hover:rotate-45 group-hover:border-bg group-hover:bg-bg group-hover:text-fg",
                    )}
                  >
                    <ArrowUpRight size={16} strokeWidth={1.75} />
                  </span>
                </span>
              </Link>
            </motion.li>
          );
        })}
      </motion.ol>

      {/* Floating preview */}
      {showPreview && (
        <motion.div
          aria-hidden
          className="pointer-events-none fixed left-0 top-0 z-[70] hidden md:block"
          style={{ x: px, y: py, rotate: rot }}
        >
          <div className="relative -translate-x-1/2 -translate-y-1/2">
            <AnimatePresence mode="popLayout">
              {active !== null && (
                <motion.div
                  key={projects[active].slug}
                  className="h-[210px] w-[320px] overflow-hidden rounded-[8px] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.45)] ring-1 ring-black/10 lg:h-[260px] lg:w-[400px]"
                  initial={{ opacity: 0, scale: 0.86, filter: "blur(8px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.92, filter: "blur(6px)" }}
                  transition={{ duration: 0.45, ease: easeExpo }}
                >
                  <img
                    src={imageUrl(projects[active].cover.src, 640)}
                    srcSet={srcSet(projects[active].cover.src, [320, 480, 640])}
                    sizes="(min-width: 1024px) 400px, 80vw"
                    alt=""
                    width={projects[active].cover.w}
                    height={projects[active].cover.h}
                    className="h-full w-full object-cover object-top"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="eyebrow glass-dark absolute bottom-3 left-3 rounded-full px-3 py-1.5 text-white">
                    {projects[active].index} — {projects[active].year}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </div>
  );
}
