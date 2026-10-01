import { ArrowUpRight } from "lucide-react";
import {
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef, type PointerEvent } from "react";
import type { CmsProject as Project, CmsImage as ProjectImage } from "@/admin/types";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/hooks";
import { imageUrl, srcSet } from "@/lib/media";
import { easeExpo } from "@/lib/motion";
import { cn } from "@/utils/cn";

interface ProjectVisualProps {
  project: Project;
  image?: ProjectImage;
  className?: string;
  ratio?: string;
  sizes?: string;
  hovered?: boolean;
  eager?: boolean;
  parallax?: number;
  /** Show the live-URL chip overlay */
  chip?: boolean;
  chipPosition?: "bl" | "br" | "tl";
  objectPosition?: string;
}

/**
 * Editorial presentation of a real site screenshot: blur-to-sharp reveal,
 * gentle scroll parallax, pointer displacement, a diagonal light sweep on
 * hover, and a floating "live URL" chip that reads as a real preview.
 */
export function ProjectVisual({
  project,
  image = project.cover,
  className,
  ratio = "16 / 9",
  sizes = "90vw",
  hovered = false,
  eager = false,
  parallax = 0.06,
  chip = true,
  chipPosition = "bl",
  objectPosition = "center 35%",
}: ProjectVisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const travel = reduce || !fine ? 0 : parallax * 100;
  const py = useTransform(scrollYProgress, [0, 1], [`${-travel}%`, `${travel}%`]);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const dx = useSpring(mx, { stiffness: 90, damping: 20, mass: 0.8 });
  const dy = useSpring(my, { stiffness: 90, damping: 20, mass: 0.8 });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!fine || reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width - 0.5) * 14);
    my.set(((e.clientY - r.top) / r.height - 0.5) * 14);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const domain = project.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const pos = {
    bl: "bottom-3 left-3 md:bottom-5 md:left-5",
    br: "bottom-3 right-3 md:bottom-5 md:right-5",
    tl: "top-3 left-3 md:top-5 md:left-5",
  }[chipPosition];

  return (
    <div
      ref={ref}
      className={cn(
        "group/vis relative isolate overflow-hidden rounded-[var(--cms-radius)] bg-[#e6e6e2] ring-1 ring-inset ring-black/5",
        className,
      )}
      style={{ aspectRatio: ratio }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <motion.div className="absolute -inset-y-[4%] inset-x-0" style={{ y: py }}>
        <motion.img
          src={imageUrl(image.src, 1600)}
          srcSet={srcSet(image.src)}
          sizes={sizes}
          alt={image.alt}
          width={image.w}
          height={image.h}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={eager ? "high" : "auto"}
          className="h-full w-full object-cover"
          style={{ x: dx, y: dy, objectPosition }}
          initial={false}
          animate={{
            scale: hovered ? 1.04 : 1.01,
            opacity: 1,
            filter: "none",
          }}
          transition={{
            scale: { type: "spring", stiffness: 140, damping: 24, mass: 0.8 },
            opacity: { duration: 0.3 },
          }}
        />
      </motion.div>

      {/* Diagonal light sweep on hover */}
      {!reduce && fine && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10"
          initial={false}
          animate={{ opacity: hovered ? 1 : 0 }}
          transition={{ duration: 0.4 }}
        >
          <motion.div
            className="absolute -inset-y-10 -left-1/3 w-1/3 rotate-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.35),transparent)]"
            initial={false}
            animate={{ left: hovered ? "130%" : "-40%" }}
            transition={{ duration: 0.9, ease: easeExpo }}
          />
        </motion.div>
      )}

      {/* Seat gradient only at the very bottom so screenshots stay bright */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1/3 bg-[linear-gradient(to_top,rgba(0,0,0,0.28),transparent)]"
      />

      {/* Index */}
      <motion.span
        aria-hidden
        className="eyebrow absolute right-4 top-4 z-20 text-white/90 mix-blend-difference md:right-6 md:top-6"
        animate={{ opacity: inView ? 1 : 0 }}
        transition={{ duration: 0.8, delay: 0.35 }}
      >
        {project.index} / {project.year}
      </motion.span>

      {/* Live URL chip — glass materialize (blur + scale) */}
      {chip && (
        <motion.div
          aria-hidden
          className={cn("absolute z-20", pos)}
          initial={false}
          animate={{
            opacity: inView ? 1 : 0,
            y: inView ? (hovered ? -4 : 0) : 16,
            filter: inView ? "blur(0px)" : "blur(8px)",
            scale: inView ? 1 : 0.96,
          }}
          transition={{ type: "spring", stiffness: 200, damping: 26, delay: 0.15 }}
        >
          <div className="glass flex items-center gap-2.5 rounded-full py-2 pl-3 pr-3.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/60 [animation-duration:2.4s]" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </span>
            <span className="text-[12px] font-medium tracking-[-0.01em] text-fg">{domain}</span>
            <motion.span
              className="text-fg/70"
              animate={{ x: hovered ? 3 : 0, y: hovered ? -3 : 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <ArrowUpRight size={13} strokeWidth={2} />
            </motion.span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
