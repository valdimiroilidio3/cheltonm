import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import heroDesktopImg from "@/assets/hero-desktop.webp";
import heroMobileImg from "@/assets/hero-mobile.webp";
import heroDesktopJpg from "@/assets/hero-desktop.jpg";
import heroMobileJpg from "@/assets/hero-mobile.jpg";
import desktop480 from "@/assets/responsive/hero-desktop-480w.webp";
import desktop768 from "@/assets/responsive/hero-desktop-768w.webp";
import desktop1024 from "@/assets/responsive/hero-desktop-1024w.webp";
import desktop480Avif from "@/assets/responsive/hero-desktop-480w.avif";
import desktop768Avif from "@/assets/responsive/hero-desktop-768w.avif";
import desktop1024Avif from "@/assets/responsive/hero-desktop-1024w.avif";
import mobile480 from "@/assets/responsive/hero-mobile-480w.webp";
import mobile575 from "@/assets/responsive/hero-mobile-575w.webp";
import mobile480Avif from "@/assets/responsive/hero-mobile-480w.avif";
import mobile575Avif from "@/assets/responsive/hero-mobile-575w.avif";
import desktopLqip from "@/assets/responsive/hero-desktop-lqip.webp";
import mobileLqip from "@/assets/responsive/hero-mobile-lqip.webp";
import { Reveal } from "@/components/Reveal";
import { RepelField } from "@/components/RepelField";
import { Chars } from "@/components/SplitText";
import { PillButton } from "@/components/ui";
import { StartProjectDialog } from "@/components/StartProjectDialog";
import { useSite } from "@/admin/store";
import {
  useApp } from "@/lib/app-context";
import {
  useFinePointer, useIsMobile, usePrefersReducedMotion } from "@/lib/hooks";
import {
  easeExpo } from "@/lib/motion";

function renderHeroMedia(
  hero: {
    image?: string;
    imageMobile?: string;
    video?: string;
    videoMobile?: string;
    videoMuted?: boolean;
    grayscale?: boolean;
  },
  isMobile: boolean
) {
  const activeImage = isMobile
    ? hero.imageMobile?.trim() || heroMobileImg || heroDesktopImg
    : hero.image?.trim() || heroDesktopImg;
  let activeVideo = "";
  if (isMobile) {
    if (hero.videoMobile && hero.videoMobile.trim()) {
      activeVideo = hero.videoMobile.trim();
    } else if (!hero.imageMobile || !hero.imageMobile.trim()) {
      activeVideo = hero.video?.trim() || "";
    }
  } else {
    activeVideo = hero.video?.trim() || "";
  }

  const isVideo = Boolean(activeVideo);
  const filterClass = hero.grayscale
    ? "grayscale contrast-[1.08] brightness-[0.85]"
    : "brightness-[0.95] contrast-[1.02]";

  if (!isVideo) {
    /* A imagem guardada no CMS é uma URL em string; o import devolve o URL final.
       Normalizamos ambas (sem origem nem query) para detetar o asset bundled
       mesmo quando o valor persistido no localStorage difere em prefixo. */
    const normalize = (s: string) => s.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
    const bundledDefaults = new Set(
      [
        heroDesktopImg,
        heroMobileImg,
        heroDesktopJpg,
        heroMobileJpg,
        "/src/assets/hero-desktop.webp",
        "/src/assets/hero-mobile.webp",
        "/src/assets/hero-desktop.jpg",
        "/src/assets/hero-mobile.jpg",
      ].map(normalize)
    );
    const isDefault = bundledDefaults.has(normalize(activeImage));
    const webpSrcSet = isMobile
      ? `${mobile480} 480w, ${mobile575} 575w`
      : `${desktop480} 480w, ${desktop768} 768w, ${desktop1024} 1024w`;
    const avifSrcSet = isMobile
      ? `${mobile480Avif} 480w, ${mobile575Avif} 575w`
      : `${desktop480Avif} 480w, ${desktop768Avif} 768w, ${desktop1024Avif} 1024w`;
    return (
      <picture
        className={`block h-full w-full bg-cover bg-center ${filterClass}`}
        style={{ backgroundImage: `url(${isMobile ? mobileLqip : desktopLqip})` }}
      >
        {isDefault && <source type="image/avif" srcSet={avifSrcSet} sizes="100vw" />}
        {isDefault && <source type="image/webp" srcSet={webpSrcSet} sizes="100vw" />}
        <img
          src={isDefault ? (isMobile ? heroMobileJpg : heroDesktopJpg) : activeImage}
          alt=""
          width={isMobile ? 575 : 1024}
          height={isMobile ? 1024 : 575}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-center transition-all duration-500"
        />
      </picture>
    );
  }

  const ytMatch = activeVideo.match(
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/
  );
  if (ytMatch) {
    const embedUrl = `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&mute=1&controls=0&loop=1&playlist=${ytMatch[1]}&playsinline=1&rel=0`;
    return (
      <iframe
        src={embedUrl}
        title="Hero video"
        allow="autoplay; fullscreen; picture-in-picture"
        className={`h-[140%] w-[140%] -translate-x-[15%] -translate-y-[15%] object-cover pointer-events-none ${filterClass} transition-all duration-500`}
      />
    );
  }

  const vimeoMatch = activeVideo.match(/vimeo\.com\/(?:video\/)?([0-9]+)/);
  if (vimeoMatch) {
    const embedUrl = `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&muted=1&loop=1&background=1`;
    return (
      <iframe
        src={embedUrl}
        title="Hero video"
        allow="autoplay; fullscreen; picture-in-picture"
        className={`h-[140%] w-[140%] -translate-x-[15%] -translate-y-[15%] object-cover pointer-events-none ${filterClass} transition-all duration-500`}
      />
    );
  }

  return (
    <video
      src={activeVideo}
      poster={activeImage}
      autoPlay
      loop
      muted={hero.videoMuted !== false}
      playsInline
      className={`h-full w-full object-cover object-center ${filterClass} transition-all duration-500`}
    />
  );
}

export function Hero() {
  const site = useSite();
  const { ready, setNavOnDark, scrollTo } = useApp();
  const [dialog, setDialog] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const reduce = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const fine = useFinePointer();

  /* Scroll parallax — image drifts slower than the page, copy lifts away */
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.14]);
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.65], [1, 0]);

  /* Nav sits on a dark surface while the hero is under it */
  useMotionValueEvent(scrollYProgress, "change", (v) => setNavOnDark(v < 0.9));
  useEffect(() => {
    setNavOnDark(true);
    return () => setNavOnDark(false);
  }, [setNavOnDark]);

  /* Pointer parallax — a few pixels, slow spring */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 40, damping: 20, mass: 1.4 });
  const smy = useSpring(my, { stiffness: 40, damping: 20, mass: 1.4 });
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!fine || reduce) return;
    mx.set((e.clientX / window.innerWidth - 0.5) * 18);
    my.set((e.clientY / window.innerHeight - 0.5) * 12);
  };

  return (
    <section
      ref={ref}
      aria-label="Introdução"
      onPointerMove={onMove}
      className="grain relative h-[100svh] min-h-[600px] w-full overflow-hidden bg-[#0c0c0b] text-bg"
    >
      {/* B&W cinematic image or video with scroll + pointer parallax */}
      <motion.div className="absolute inset-0" style={{ scale: imgScale, y: imgY }}>
        <motion.div className="absolute -inset-[2%]" style={{ x: smx, y: smy }}>
          {renderHeroMedia(site.hero, isMobile)}
        </motion.div>
      </motion.div>

      {/* Film grain overlay */}
      <div aria-hidden className="grain pointer-events-none absolute inset-0 z-[1] mix-blend-overlay opacity-50" />

      {/* Legibility gradient — deliberately light to preserve atmosphere */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.6)_0%,rgba(0,0,0,0.18)_38%,rgba(0,0,0,0.1)_70%,rgba(0,0,0,0.34)_100%)]"
      />

      {/* Mouse-repel glyph field */}
      {!reduce && fine && <RepelField count={isMobile ? 10 : 28} radius={isMobile ? 120 : 165} />}

      {/* Copy */}
      <motion.div
        style={{ y: copyY, opacity: copyOpacity }}
        className="gutter relative z-10 flex h-full flex-col justify-end pb-28 md:pb-24"
      >
        <div className="mx-auto w-full max-w-[1400px]">
          <Reveal show={ready} delay={0.35} blur className="mb-6 md:mb-9">
            <span className="eyebrow text-hero-greeting text-white/75">{site.hero.greeting}</span>
          </Reveal>

          <div className="relative w-fit">
            <h1 className="display text-hero uppercase">
              {site.hero.headline.map((line, i) => (
                <Chars
                  key={line}
                  as="span"
                  text={line}
                  show={ready}
                  delay={0.45 + i * 0.12}
                  stagger={0.045}
                  duration={1.3}
                  lift
                  className="block"
                />
              ))}
            </h1>
            {/* One-time light sweep across the headline once it has settled */}
            {!reduce && (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.55),transparent)] mix-blend-overlay"
                initial={{ left: "-40%", opacity: 0 }}
                animate={ready ? { left: "140%", opacity: [0, 1, 0] } : undefined}
                transition={{ duration: 1.3, ease: easeExpo, delay: 1.35 }}
              />
            )}
          </div>

          <div className="mt-8 grid grid-cols-1 items-end gap-5 md:mt-12 md:grid-cols-12 md:gap-8">
            <Reveal show={ready} delay={0.95} className="md:col-span-5">
              <p className="body-lg text-hero-sub max-w-[34ch] text-white/85">{site.hero.sub}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <PillButton tone="light" onClick={() => scrollTo("#work", { offset: -8 })}>
                  Ver projetos
                </PillButton>
                <PillButton
                  onClick={() => setDialog(true)}
                  className="border border-white/35 bg-transparent text-white hover:bg-white hover:text-fg"
                >
                  Começar uma conversa
                </PillButton>
              </div>
            </Reveal>
            <Reveal show={ready} delay={1.1} className="md:col-span-4 md:col-start-9 md:text-right">
              <span className="eyebrow text-hero-meta text-white/60">{site.hero.meta}</span>
            </Reveal>
          </div>
        </div>
      </motion.div>

      <StartProjectDialog open={dialog} onClose={() => setDialog(false)} />

      {/* Bottom rail: scroll hint */}
      <motion.div
        className="gutter absolute inset-x-0 bottom-0 z-20 flex items-center justify-between pb-6 md:pb-7"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : undefined}
        transition={{ duration: 1, delay: 1.4 }}
      >
        <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between">
          <div className="flex items-center gap-3 text-white/60" aria-hidden>
            <span className="relative block h-9 w-px overflow-hidden bg-white/20">
              <motion.span
                className="absolute left-0 top-0 block h-3 w-px bg-white"
                animate={reduce ? undefined : { y: [-12, 36] }}
                transition={{ duration: 1.8, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.6 }}
              />
            </span>
            <span className="eyebrow text-hero-scroll">{site.hero.scrollLabel}</span>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
