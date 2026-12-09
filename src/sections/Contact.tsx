import { ArrowUpRight } from "lucide-react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, useState, type PointerEvent } from "react";
import { LiveClock } from "@/components/LiveClock";
import { Magnetic } from "@/components/Magnetic";
import { Reveal } from "@/components/Reveal";
import { Chars } from "@/components/SplitText";
import { VelocityMarquee } from "@/components/VelocityMarquee";
import { PillButton, TextLink } from "@/components/ui";
import { StartProjectDialog } from "@/components/StartProjectDialog";
import { CopyEmailButton } from "@/components/Toast";
import { useSite } from "@/admin/store";
import { safeHref } from "@/lib/safe-url";
import { useFinePointer, usePrefersReducedMotion } from "@/lib/hooks";
import { easeExpo, viewportOnce } from "@/lib/motion";

/** Rotating seal — magnetic, links to email. */
function Seal({ onOpen }: { onOpen: () => void }) {
  return (
    <Magnetic strength={0.3}>
      <button
        type="button"
        onClick={onOpen}
        aria-label="Começar uma conversa"
        data-cursor="link"
        className="relative block h-32 w-32 md:h-40 md:w-40"
      >
        <svg viewBox="0 0 140 140" className="spin-slow h-full w-full" aria-hidden>
          <defs>
            <path id="seal-circle" d="M70,70 m-54,0 a54,54 0 1,1 108,0 a54,54 0 1,1 -108,0" fill="none" />
          </defs>
          <text className="fill-bg font-mono" style={{ fontSize: 12.5, letterSpacing: "2.6px" }}>
            <textPath href="#seal-circle">VAMOS TRABALHAR JUNTOS · DIZ OLÁ · </textPath>
          </text>
        </svg>
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-bg text-fg transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-110 md:h-16 md:w-16">
            <ArrowUpRight size={22} strokeWidth={1.75} />
          </span>
        </span>
      </button>
    </Magnetic>
  );
}

export function Contact() {
  const site = useSite();
  const mailto = () => `mailto:${site.email}`;
  const [dialog, setDialog] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const reduce = usePrefersReducedMotion();
  const fine = useFinePointer();

  /* Dark panel scales in and squares its corners as it takes the viewport */
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.15"] });
  const scale = useTransform(scrollYProgress, [0, 1], [reduce ? 1 : 0.9, 1]);
  const radius = useTransform(scrollYProgress, [0, 1], [reduce ? 0 : 48, 0]);
  const driftX = useTransform(scrollYProgress, [0, 1], ["-4%", "2%"]);

  /* Cursor glow — a blurred disc moved with transform only */
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const sgx = useSpring(gx, { stiffness: 60, damping: 22, mass: 1.1 });
  const sgy = useSpring(gy, { stiffness: 60, damping: 22, mass: 1.1 });
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!fine || reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    gx.set(e.clientX - r.left);
    gy.set(e.clientY - r.top);
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      ref={ref}
      onPointerMove={onMove}
      className="scroll-mt-16 px-2 pb-2 md:px-3 md:pb-3"
    >
      <motion.div
        style={{ scale, borderRadius: radius }}
        className="grain relative overflow-hidden bg-fg text-bg will-change-transform"
      >
        {/* Glow */}
        {fine && !reduce && (
          <motion.span
            aria-hidden
            style={{ x: sgx, y: sgy }}
            className="pointer-events-none absolute left-0 top-0 z-0 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/25 blur-[110px]"
          />
        )}
        {/* Watermark */}
        <motion.span
          aria-hidden
          style={{ x: driftX }}
          className="pointer-events-none absolute bottom-0 right-0 z-0 whitespace-nowrap text-[24vw] font-medium leading-none tracking-[-0.05em] text-white/[0.04]"
        >
          {site.contact.watermark || "VAMOS"}
        </motion.span>

        {/* Top band */}
        <div className="relative z-10 border-b border-white/10">
          <VelocityMarquee baseVelocity={1.6} className="py-4 md:py-5">
            {site.marquee.cta.map((item) => (
              <span key={item} className="eyebrow flex items-center gap-5 px-5 text-white/70 md:gap-8 md:px-8">
                {item}
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
            ))}
          </VelocityMarquee>
        </div>

        <div className="gutter relative z-10 pb-20 pt-16 md:pb-28 md:pt-24">
          <div className="mx-auto max-w-[1400px]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="eyebrow inline-flex items-center gap-2.5 text-white/70">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/60 [animation-duration:2.4s]" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
                </span>
                {site.availability}
              </span>
              <LiveClock className="eyebrow text-white/50" />
            </div>

            <h2 id="contact-title" className="text-hero mt-14 md:mt-24">
              <Chars as="span" text={site.contact.headline[0]} stagger={0.03} className="display block text-white/45" lift />
              <Chars
                as="span"
                text={site.contact.headline[1]}
                stagger={0.022}
                delay={0.3}
                className="display block"
              />
            </h2>

            <div className="mt-12 grid items-end gap-10 md:mt-20 md:grid-cols-12">
              <Reveal className="md:col-span-4">
                <p className="body-lg max-w-[38ch] text-white/60">{site.contact.text}</p>
              </Reveal>

              <div className="flex flex-col gap-10 md:col-span-8 md:flex-row md:items-center md:justify-end md:gap-14">
                <Reveal delay={0.05}>
                  <Seal onOpen={() => setDialog(true)} />
                </Reveal>
                <div className="flex flex-col items-start gap-8">
                  <Reveal delay={0.08}>
                    <PillButton tone="light" onClick={() => setDialog(true)}>
                      {site.contact.cta}
                    </PillButton>
                  </Reveal>
                  <motion.ul
                    className="flex flex-col gap-1"
                    initial="hidden"
                    whileInView="show"
                    viewport={viewportOnce}
                    variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } }}
                  >
                    {site.socials.map((s) => (
                      <motion.li
                        key={s.label}
                        variants={{
                          hidden: { opacity: 0, x: -14 },
                          show: { opacity: 1, x: 0, transition: { duration: 0.7, ease: easeExpo } },
                        }}
                      >
                        <a
                          href={safeHref(s.href)}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-cursor="link"
                          className="group inline-flex min-h-[40px] flex-col justify-center"
                        >
                          <span className="inline-flex items-center gap-1.5 text-[15px] font-medium tracking-[-0.01em]">
                            <span className="u-line">{s.label}</span>
                            <ArrowUpRight
                              size={14}
                              strokeWidth={1.75}
                              className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                            />
                          </span>
                          <span className="eyebrow text-white/45 transition-colors duration-500 group-hover:text-white">
                            {"handle" in s ? s.handle : ""}
                          </span>
                        </a>
                      </motion.li>
                    ))}
                    <motion.li
                      variants={{
                        hidden: { opacity: 0, x: -14 },
                        show: { opacity: 1, x: 0, transition: { duration: 0.7, ease: easeExpo } },
                      }}
                      className="mt-2 flex items-center gap-3"
                    >
                      <TextLink href={mailto()} arrow={false}>
                        {site.email}
                      </TextLink>
                      <CopyEmailButton email={site.email} label="Copiar" className="border-white/20 text-white/80 hover:bg-white/10" />
                    </motion.li>
                  </motion.ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      <StartProjectDialog open={dialog} onClose={() => setDialog(false)} />
    </section>
  );
}
