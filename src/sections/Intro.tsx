import { Asterisk } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Reveal } from "@/components/Reveal";
import { ScrollWords } from "@/components/ScrollWords";
import { VelocityMarquee } from "@/components/VelocityMarquee";
import { useSite } from "@/admin/store";
import { usePrefersReducedMotion } from "@/lib/hooks";

/** Rotating stamp — spins with scroll, pauses without it. */
function Stamp() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const rotate = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 240]);

  return (
    <div ref={ref} className="relative h-28 w-28 md:h-36 md:w-36">
      <motion.svg viewBox="0 0 140 140" className="h-full w-full" style={{ rotate }} aria-hidden>
        <defs>
          <path id="stamp-path" d="M70,70 m-52,0 a52,52 0 1,1 104,0 a52,52 0 1,1 -104,0" fill="none" />
        </defs>
        <text className="fill-fg font-mono" style={{ fontSize: 11.5, letterSpacing: "2.4px" }}>
          <textPath href="#stamp-path">UI/UX DESIGNER · MOÇAMBIQUE → PORTUGAL · 2026 · </textPath>
        </text>
      </motion.svg>
      <span className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-fg text-bg md:h-12 md:w-12">
          <Asterisk size={18} strokeWidth={1.75} />
        </span>
      </span>
    </div>
  );
}

export function Intro() {
  const site = useSite();
  return (
    <>
      <section aria-label="Declaração" className="gutter pb-16 pt-28 md:pb-24 md:pt-48">
        <div className="mx-auto grid max-w-[1400px] gap-8 md:grid-cols-12">
          <div className="flex items-start justify-between md:col-span-2 md:flex-col md:gap-10">
            <Reveal>
              <span className="eyebrow text-muted">{site.ui.intro}</span>
            </Reveal>
            <Reveal delay={0.1}>
              <Stamp />
            </Reveal>
          </div>
          <ScrollWords
            text={site.intro.statement}
            className="headline text-big md:col-span-10 lg:col-span-9"
          />
        </div>
      </section>

      {/* Cinematic band — inherits scroll velocity */}
      <div className="border-y hairline py-5 md:py-7">
        <VelocityMarquee baseVelocity={2.2}>
          {site.marquee.craft.map((item, i) => (
            <span key={item} className="flex items-center">
              <span className="display-md px-5 text-[clamp(28px,4vw,56px)] uppercase leading-none md:px-8">
                {item}
              </span>
              <Asterisk
                className={
                  i % 2 === 0
                    ? "h-[clamp(18px,2.4vw,32px)] w-[clamp(18px,2.4vw,32px)] text-accent"
                    : "h-[clamp(18px,2.4vw,32px)] w-[clamp(18px,2.4vw,32px)] text-fg/40"
                }
                strokeWidth={1.5}
              />
            </span>
          ))}
        </VelocityMarquee>
      </div>
    </>
  );
}
