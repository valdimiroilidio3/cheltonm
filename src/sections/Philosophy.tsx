import { motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/Reveal";
import { SectionLabel } from "@/components/ui";
import { useSite } from "@/admin/store";
import type { SiteContent } from "@/admin/types";
import { useMediaQuery, usePrefersReducedMotion } from "@/lib/hooks";
import { easeExpo, viewportOnce } from "@/lib/motion";
import { cn } from "@/utils/cn";

/* ------------------------------------------------------------------ */
/* Tiny living illustrations — pure CSS loops                           */
/* ------------------------------------------------------------------ */
function Figure({ index }: { index: string }) {
  if (index === "01") {
    // Curiosity: orbiting points around a still centre
    return (
      <div className="relative h-28 w-28" aria-hidden>
        <span className="absolute inset-0 rounded-full border border-white/15" />
        <span className="absolute inset-4 rounded-full border border-dashed border-white/20 spin-rev" />
        <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
        <span className="orbit absolute inset-0">
          <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
        </span>
        <span className="orbit absolute inset-4" style={{ animationDuration: "5.5s", animationDirection: "reverse" }}>
          <span className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70" />
        </span>
      </div>
    );
  }
  if (index === "02") {
    // Clarity: lines that reduce to the essential and come back
    return (
      <div className="lines-reduce flex h-28 w-28 flex-col justify-center gap-2.5" aria-hidden>
        <span className="block h-px w-full bg-white/80" />
        <span className="block h-px w-full bg-white/60" />
        <span className="block h-px w-full bg-white/45" />
        <span className="block h-px w-full bg-white/30" />
        <span className="block h-px w-full bg-white/20" />
      </div>
    );
  }
  // Motion: a ball with squash & stretch
  return (
    <div className="relative h-28 w-28" aria-hidden>
      <span className="absolute bottom-3 left-1/2 h-px w-16 -translate-x-1/2 bg-white/25" />
      <span className="bounce-soft absolute left-1/2 top-3 h-6 w-6 -translate-x-1/2 rounded-full bg-accent" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Panel                                                                */
/* ------------------------------------------------------------------ */
function Panel({ p, i }: { p: SiteContent["principles"][number]; i: number }) {
  return (
    <article
      className={cn(
        "grain relative flex h-full flex-col justify-between overflow-hidden rounded-[10px] bg-fg p-7 text-bg md:p-10",
        i === 1 && "bg-[#1a1a1a]",
      )}
    >
      <div className="flex items-start justify-between">
        <span className="eyebrow text-white/50">{p.index} / 03</span>
        <Figure index={p.index} />
      </div>
      <div>
        <span
          aria-hidden
          className="text-outline pointer-events-none absolute -bottom-6 -right-2 select-none text-[clamp(160px,22vw,340px)] font-medium leading-none tracking-[-0.06em] text-white/20"
        >
          {p.index}
        </span>
        <h3 className="display-md relative text-[clamp(44px,6vw,96px)]">{p.title}</h3>
        <p className="headline relative mt-5 max-w-[26ch] text-[clamp(18px,1.6vw,26px)]">{p.text}</p>
        <p className="relative mt-4 max-w-[44ch] text-[15px] leading-relaxed text-white/60 md:text-[16px]">
          {p.detail}
        </p>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Section — pinned horizontal scroll on desktop, stacked on mobile      */
/* ------------------------------------------------------------------ */
export function Philosophy() {
  const site = useSite();
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const desktop = useMediaQuery("(min-width: 1024px)");
  const reduce = usePrefersReducedMotion();
  const pinned = desktop && !reduce;

  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -shift]);
  const progress = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  useEffect(() => {
    if (!pinned) return;
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      setShift(Math.max(0, track.scrollWidth - window.innerWidth));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [pinned]);

  const header = (
    <div className="gutter mx-auto max-w-[1400px]">
      <SectionLabel right={site.ui.principlesLabel}>{site.ui.philosophy}</SectionLabel>
      <h2 id="philosophy-title" className="sr-only">
        {site.ui.philosophy}
      </h2>
    </div>
  );

  if (!pinned) {
    return (
      <section aria-labelledby="philosophy-title" className="pb-28 md:pb-44">
        {header}
        <div className="gutter mx-auto mt-10 flex max-w-[1400px] flex-col gap-4 md:mt-16">
          {site.principles.map((p, i) => (
            <Reveal key={p.index} delay={i * 0.06} className="min-h-[520px]">
              <Panel p={p} i={i} />
            </Reveal>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="philosophy-title" className="pb-28 md:pb-44">
      {header}
      <div ref={wrapRef} className="relative mt-10" style={{ height: `${100 + site.principles.length * 85}vh` }}>
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
          <motion.div
            ref={trackRef}
            style={{ x }}
            className="flex w-max items-stretch gap-6 pl-[clamp(20px,4vw,64px)] pr-[clamp(20px,4vw,64px)] will-change-transform"
          >
            {site.principles.map((p, i) => (
              <motion.div
                key={p.index}
                className="h-[min(68vh,640px)] w-[min(78vw,900px)] shrink-0"
                initial={{ opacity: 0, y: 40, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={viewportOnce}
                transition={{ duration: 1, ease: easeExpo, delay: i * 0.05 }}
              >
                <Panel p={p} i={i} />
              </motion.div>
            ))}
            {/* Closing card */}
            <div className="flex h-[min(68vh,640px)] w-[min(40vw,460px)] shrink-0 items-end rounded-[10px] border hairline p-10">
              <p className="headline text-[clamp(20px,1.8vw,28px)] text-muted">
                Três princípios. <span className="text-fg">Um só cuidado.</span>
              </p>
            </div>
          </motion.div>

          {/* Progress rail */}
          <div className="gutter mx-auto mt-8 flex w-full max-w-[1400px] items-center gap-4" aria-hidden>
            <span className="eyebrow text-muted">Deslizar</span>
            <span className="relative h-px flex-1 bg-fg/10">
              <motion.span className="absolute inset-y-0 left-0 bg-fg" style={{ width: progress }} />
            </span>
            <span className="eyebrow text-muted">03</span>
          </div>
        </div>
      </div>
    </section>
  );
}
