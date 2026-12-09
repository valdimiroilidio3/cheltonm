import { Download } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Reveal } from "@/components/Reveal";
import { RouteMap } from "@/components/RouteMap";
import { ScrollWords } from "@/components/ScrollWords";
import { Chars } from "@/components/SplitText";
import { SectionLabel } from "@/components/ui";
import { useSite } from "@/admin/store";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { safeHref, safeImageSrc } from "@/lib/safe-url";

export function About() {
  const site = useSite();
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const driftX = useTransform(scrollYProgress, [0, 1], ["4%", reduce ? "4%" : "-14%"]);
  const mapY = useTransform(scrollYProgress, [0, 1], [40, reduce ? 40 : -40]);

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="relative scroll-mt-16 overflow-hidden pb-28 md:pb-44"
      ref={ref}
    >
      <motion.span
        aria-hidden
        style={{ x: driftX }}
        className="pointer-events-none absolute -top-4 left-0 z-0 whitespace-nowrap text-[26vw] font-medium leading-none tracking-[-0.05em] text-fg/[0.035] md:-top-10"
      >
        SOBRE MIM
      </motion.span>

      <div className="gutter relative z-10">
        <div className="mx-auto max-w-[1400px]">
          <SectionLabel right="(Sobre)">{site.name}</SectionLabel>

          <h2 id="about-title" className="mt-14 md:mt-24">
            <Chars as="span" text={site.about.headline[0]} stagger={0.02} className="display-md block text-huge" lift />
            <Chars
              as="span"
              text={site.about.headline[1]}
              stagger={0.02}
              delay={0.25}
              className="display-md block text-huge text-muted"
            />
          </h2>

          <div className="mt-16 grid gap-12 md:mt-28 md:grid-cols-12">
            <div className="md:col-span-4">
              <Reveal>
                {(site.photo || site.hero.image) && (
                  <div className="mb-8 overflow-hidden rounded-2xl border border-fg/10 bg-fg/5 shadow-xl">
                    <img
                      src={safeImageSrc(site.photo || site.hero.image)}
                      alt={site.name}
                      className="aspect-[4/5] w-full object-cover object-center transition-transform duration-700 hover:scale-105"
                    />
                  </div>
                )}
                <p className="text-[15px] font-medium tracking-[-0.01em]">{site.name}</p>
                <p className="text-[15px] text-muted">{site.role}</p>
                <p className="text-[15px] text-muted">
                  {site.nationality} · Em {site.base}
                </p>
              </Reveal>
              <Reveal delay={0.1} className="mt-10">
                <motion.div style={{ y: mapY }}>
                  <RouteMap className="w-full max-w-[420px]" />
                </motion.div>
              </Reveal>
            </div>

            <div className="md:col-span-7 md:col-start-6">
              <ScrollWords
                text={site.about.statement}
                className="headline text-[clamp(22px,2.2vw,34px)] leading-[1.3] tracking-[-0.018em]"
              />
              <Reveal delay={0.12}>
                <p className="mt-8 max-w-[62ch] text-[15px] leading-relaxed text-muted md:text-[16px]">
                  {site.about.note}
                </p>
              </Reveal>

              {site.cvUrl && (
                <Reveal delay={0.16}>
                  <div className="mt-8">
                    <a
                      href={safeHref(site.cvUrl)}
                      download={site.cvFileName || "Chelton_Mahoze_CV.pdf"}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2.5 rounded-full bg-fg px-6 py-3.5 text-[14px] font-medium text-bg transition-transform hover:scale-105 active:scale-95 shadow-md"
                    >
                      <Download size={16} /> {site.cvFileName ? `Descarregar ${site.cvFileName}` : "Descarregar CV (PDF)"}
                    </a>
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
