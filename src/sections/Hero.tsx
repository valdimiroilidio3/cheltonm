import { Pause, Play } from "lucide-react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import heroDesktopImg from "@/assets/hero-desktop.webp";
import heroMobileImg from "@/assets/hero-mobile.webp";
import heroDesktopJpg from "@/assets/hero-desktop.jpg";
import heroMobileJpg from "@/assets/hero-mobile.jpg";
import heroFilm from "@/assets/hero-film.mp4";
import heroFilmMobile from "@/assets/hero-film-mobile.mp4";
import heroFilmPoster from "@/assets/hero-film-poster.jpg";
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
import { useApp } from "@/lib/app-context";
import { useFinePointer, useIsMobile, usePrefersReducedMotion } from "@/lib/hooks";
import { easeExpo } from "@/lib/motion";
import { cn } from "@/utils/cn";

const normalize = (s: string) => s.replace(/^https?:\/\/[^/]+/, "").split("?")[0];

const bundledArtwork = new Set(
  [
    heroDesktopImg,
    heroMobileImg,
    heroDesktopJpg,
    heroMobileJpg,
    "/src/assets/hero-desktop.webp",
    "/src/assets/hero-mobile.webp",
    "/src/assets/hero-desktop.jpg",
    "/src/assets/hero-mobile.jpg",
  ].map(normalize),
);

function isBundledArtwork(src?: string) {
  if (!src || !src.trim()) return true;
  return bundledArtwork.has(normalize(src));
}

/* ------------------------------------------------------------------ */
/* Background — custom CMS media, or the bundled blue-ink film          */
/* ------------------------------------------------------------------ */
function HeroBackground({
  videoSrc,
  imageSrc,
  poster,
  reduce,
  armed,
  videoRef,
  onPlayState,
}: {
  videoSrc: string;
  imageSrc: string;
  poster: string;
  reduce: boolean;
  armed: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
  onPlayState: (playing: boolean) => void;
}) {
  const youtube = videoSrc.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/,
  );
  if (youtube) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${youtube[1]}?autoplay=1&mute=1&controls=0&loop=1&playlist=${youtube[1]}&playsinline=1&rel=0`}
        title="Filme de fundo"
        allow="autoplay; fullscreen; picture-in-picture"
        className="pointer-events-none h-[130%] w-[130%] -translate-x-[11.5%] -translate-y-[11.5%] object-cover [filter:saturate(0.45)_contrast(1.08)_brightness(0.7)]"
      />
    );
  }

  const vimeo = videoSrc.match(/vimeo\.com\/(?:video\/)?([0-9]+)/);
  if (vimeo) {
    return (
      <iframe
        src={`https://player.vimeo.com/video/${vimeo[1]}?autoplay=1&muted=1&loop=1&background=1`}
        title="Filme de fundo"
        allow="autoplay; fullscreen; picture-in-picture"
        className="pointer-events-none h-[130%] w-[130%] -translate-x-[11.5%] -translate-y-[11.5%] object-cover [filter:saturate(0.45)_contrast(1.08)_brightness(0.7)]"
      />
    );
  }

  if (!videoSrc || reduce) {
    return (
      <img
        src={poster || imageSrc}
        alt=""
        aria-hidden
        className="h-full w-full scale-[1.03] object-cover object-center [filter:saturate(0.5)_contrast(1.08)_brightness(0.72)]"
        loading="eager"
        fetchPriority="high"
        decoding="async"
      />
    );
  }

  return (
    <video
      ref={videoRef}
      src={armed ? videoSrc : undefined}
      autoPlay={armed}
      loop
      muted
      playsInline
      preload={armed ? "auto" : "none"}
      poster={poster}
      aria-hidden
      onPlay={() => onPlayState(true)}
      onPause={() => onPlayState(false)}
      className="h-full w-full object-cover object-center [filter:saturate(0.48)_contrast(1.1)_brightness(0.72)]"
    />
  );
}

/* ------------------------------------------------------------------ */
/* The “No Risk, no story” artwork — kept as the identity object        */
/* ------------------------------------------------------------------ */
function ArtworkCard({ isMobile }: { isMobile: boolean }) {
  return (
    <picture
      className="block h-full w-full bg-cover bg-center"
      style={{ backgroundImage: `url(${isMobile ? mobileLqip : desktopLqip})` }}
    >
      <source type="image/avif" srcSet={isMobile ? `${mobile480Avif} 480w, ${mobile575Avif} 575w` : `${desktop480Avif} 480w, ${desktop768Avif} 768w, ${desktop1024Avif} 1024w`} sizes={isMobile ? "180px" : "440px"} />
      <source type="image/webp" srcSet={isMobile ? `${mobile480} 480w, ${mobile575} 575w` : `${desktop480} 480w, ${desktop768} 768w, ${desktop1024} 1024w`} sizes={isMobile ? "180px" : "440px"} />
      <img
        src={isMobile ? heroMobileJpg : heroDesktopJpg}
        alt="“No Risk, no story” — pintura em relevo com uma colher azul."
        width={isMobile ? 575 : 1024}
        height={isMobile ? 1024 : 575}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="h-full w-full object-cover object-center"
      />
    </picture>
  );
}

export function Hero() {
  const site = useSite();
  const { ready, setNavOnDark, scrollTo } = useApp();
  const [dialog, setDialog] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [filmArmed, setFilmArmed] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const fine = useFinePointer();

  /* The film only starts downloading once the curtain is up and the
     entrance is settling, so it never competes with the first paint.
     Data-saver users keep the graded poster. */
  useEffect(() => {
    if (reduce || !ready) return;
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    if (connection?.saveData) return;
    if (connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g") return;
    const timer = window.setTimeout(() => setFilmArmed(true), 1500);
    return () => window.clearTimeout(timer);
  }, [reduce, ready]);

  const customVideo = site.hero.video?.trim() || "";
  const customVideoMobile = site.hero.videoMobile?.trim() || "";
  const activeVideo = isMobile ? customVideoMobile || customVideo : customVideo;
  const customArtwork = isBundledArtwork(site.hero.image) && isBundledArtwork(site.hero.imageMobile);
  const showFilm = !activeVideo && customArtwork;

  const filmSrc = isMobile ? heroFilmMobile : heroFilm;
  const bgVideo = showFilm ? filmSrc : activeVideo;
  const bgPoster = showFilm ? heroFilmPoster : site.hero.image?.trim() || heroFilmPoster;
  const hasIdentityCard = customArtwork && !activeVideo;

  /* Scroll parallax — the film drifts slower than the page, copy lifts away */
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  useMotionValueEvent(scrollYProgress, "change", (v) => setNavOnDark(v < 0.92));
  useEffect(() => {
    setNavOnDark(true);
    return () => setNavOnDark(false);
  }, [setNavOnDark]);

  /* Pause the film when it is off screen or the tab is hidden */
  useEffect(() => {
    const video = videoRef.current;
    if (!video || reduce) return;

    const sync = () => {
      if (userPaused || document.hidden) video.pause();
      else video.play().catch(() => undefined);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) sync();
        else video.pause();
      },
      { threshold: 0.05 },
    );
    io.observe(video);
    document.addEventListener("visibilitychange", sync);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [reduce, bgVideo, userPaused, filmArmed]);

  /* Pointer parallax — a few pixels, slow spring */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const smx = useSpring(mx, { stiffness: 40, damping: 20, mass: 1.4 });
  const smy = useSpring(my, { stiffness: 40, damping: 20, mass: 1.4 });
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!fine || reduce) return;
    mx.set((e.clientX / window.innerWidth - 0.5) * 16);
    my.set((e.clientY / window.innerHeight - 0.5) * 10);
  };

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!filmArmed) {
      setFilmArmed(true);
      setUserPaused(false);
      return;
    }
    if (video.paused) {
      setUserPaused(false);
      video.play().catch(() => undefined);
    } else {
      setUserPaused(true);
      video.pause();
    }
  };

  const filmPlaying = filmArmed && playing && !userPaused;
  const embeddedFilm = Boolean(bgVideo && /(?:youtube\.com|youtu\.be|vimeo\.com)/.test(bgVideo));

  return (
    <section
      ref={ref}
      aria-label="Introdução"
      onPointerMove={onMove}
      className="grain relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-[#05081a] text-bg"
    >
      {/* Cinematic background */}
      <motion.div className="absolute inset-0" style={{ scale: imgScale, y: imgY }}>
        <motion.div className="absolute -inset-[2%]" style={{ x: smx, y: smy }}>
          <HeroBackground
            videoSrc={bgVideo}
            imageSrc={bgPoster}
            poster={bgPoster}
            reduce={reduce}
            armed={filmArmed}
            videoRef={videoRef}
            onPlayState={(value) => setPlaying(value)}
          />
        </motion.div>
      </motion.div>

      {/* Colour grade: teal footage pulled toward the royal-blue identity */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(108deg,rgba(4,7,26,0.93)_0%,rgba(10,17,62,0.58)_36%,rgba(8,12,40,0.34)_62%,rgba(3,5,18,0.9)_100%)]"
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[#1f3bff] opacity-[0.26] mix-blend-color" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_85%_at_18%_8%,rgba(31,59,255,0.4)_0%,rgba(31,59,255,0.08)_38%,transparent_68%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(2,3,10,0.92)_0%,rgba(2,3,10,0.24)_34%,transparent_62%)]"
      />

      <div aria-hidden className="grain pointer-events-none absolute inset-0 z-[1] opacity-60 mix-blend-overlay" />

      {/* Mouse-repel glyph field, very restrained */}
      {!reduce && fine && <RepelField count={isMobile ? 8 : 18} radius={isMobile ? 110 : 150} />}

      {/* Copy */}
      <motion.div
        style={{ y: copyY, opacity: copyOpacity }}
        className="gutter relative z-10 flex h-full flex-col"
      >
        <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col">
          {/* Top rail */}
          <Reveal show={ready} delay={0.18} className="flex items-center justify-between border-b border-white/15 pb-3 pt-24 md:pt-28">
            <span className="eyebrow text-white/65">Portfólio — {new Date().getFullYear()}</span>
            <span className="eyebrow hidden items-center gap-2.5 text-white/65 sm:flex">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/70 [animation-duration:2.8s]" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              {site.availability || "Disponível para novos projetos"}
            </span>
          </Reveal>

          {/* Main composition */}
          <div className="grid flex-1 content-center gap-10 py-10 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-8">
              <Reveal show={ready} delay={0.26} blur className="mb-5 md:mb-7">
                <span className="eyebrow text-white/70">{site.hero.greeting}</span>
              </Reveal>

              <h1 className="text-hero relative w-fit">
                {site.hero.headline.map((line, i) => (
                  <span key={`${line}-${i}`} className="block">
                    <Chars
                      as="span"
                      text={line}
                      show={ready}
                      delay={0.34 + i * 0.12}
                      stagger={0.045}
                      duration={1.35}
                      lift
                      className={cn(
                        "display block",
                        i === 1
                          ? "serif-italic normal-case tracking-[-0.02em] text-white"
                          : "uppercase text-white",
                        i > 1 && "uppercase",
                      )}
                    />
                    {i === site.hero.headline.length - 1 && (
                      <motion.span
                        aria-hidden
                        initial={{ opacity: 0, scale: 0.4 }}
                        animate={ready ? { opacity: 1, scale: 1 } : undefined}
                        transition={{ delay: 0.9, type: "spring", stiffness: 300, damping: 20 }}
                        className="absolute -right-[0.18em] bottom-[0.06em] h-[0.13em] w-[0.13em] rounded-full bg-accent"
                      />
                    )}
                  </span>
                ))}
                {!reduce && (
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.42),transparent)] mix-blend-overlay"
                    initial={{ left: "-40%", opacity: 0 }}
                    animate={ready ? { left: "140%", opacity: [0, 1, 0] } : undefined}
                    transition={{ duration: 1.5, ease: easeExpo, delay: 1.2 }}
                  />
                )}
              </h1>

              <div className="mt-8 grid gap-7 md:mt-10 md:grid-cols-12 md:items-end">
                <Reveal show={ready} delay={0.62} className="md:col-span-7">
                  <p className="body-lg max-w-[36ch] text-white/80">{site.hero.sub}</p>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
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
                <Reveal show={ready} delay={0.72} className="hidden md:col-span-4 md:col-start-9 md:block md:text-right">
                  <span className="eyebrow block text-white/50">{site.hero.meta}</span>
                  <span className="mt-2 block text-[13px] text-white/40">
                    {site.route}
                  </span>
                </Reveal>
              </div>

              {/* Compact identity strip on small screens */}
              {hasIdentityCard && (
                <Reveal show={ready} delay={0.8} className="mt-8 flex items-center gap-4 lg:hidden">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-[4px] border border-white/20 shadow-lg">
                    <ArtworkCard isMobile />
                  </div>
                  <p className="max-w-[24ch] text-[12.5px] leading-snug text-white/55">
                    “No Risk, no story” — a peça que abre cada projeto.
                  </p>
                </Reveal>
              )}
            </div>

            {/* Framed identity artwork */}
            {hasIdentityCard && (
              <motion.figure
                initial={{ opacity: 0, y: 34, rotate: 1.5 }}
                animate={ready ? { opacity: 1, y: 0, rotate: 0 } : undefined}
                transition={{ duration: 1.4, ease: easeExpo, delay: 0.6 }}
                className="relative hidden lg:col-span-4 lg:col-start-9 lg:block lg:self-center"
              >
                <div className="relative rounded-[10px] border border-white/20 bg-white/[0.06] p-2 shadow-[0_60px_140px_-50px_rgba(0,0,0,0.95)] backdrop-blur-[2px]">
                  <span aria-hidden className="absolute -left-px top-8 h-16 w-px bg-accent" />
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[5px]">
                    <ArtworkCard isMobile={false} />
                  </div>
                  <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-inset ring-white/10" />
                </div>
                <figcaption className="mt-4 flex items-start justify-between gap-4">
                  <span className="eyebrow text-white/60">“No Risk, no story”</span>
                  <span className="eyebrow text-right text-white/35">Pintura · estudo em azul</span>
                </figcaption>
                <span aria-hidden className="mt-4 block h-px w-full bg-white/15" />
              </motion.figure>
            )}
          </div>

          {/* Bottom rail */}
          <motion.div
            className="flex items-center justify-between gap-4 border-t border-white/15 py-4 md:py-5"
            initial={{ opacity: 0 }}
            animate={ready ? { opacity: 1 } : undefined}
            transition={{ duration: 1, delay: 1.3 }}
          >
            <div className="flex items-center gap-3 text-white/60" aria-hidden>
              <span className="relative block h-8 w-px overflow-hidden bg-white/20">
                <motion.span
                  className="absolute left-0 top-0 block h-2.5 w-px bg-white"
                  animate={reduce ? undefined : { y: [-10, 32] }}
                  transition={{ duration: 1.9, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.7 }}
                />
              </span>
              <span className="eyebrow">{site.hero.scrollLabel}</span>
            </div>

            <div className="flex items-center gap-3 pr-16 sm:pr-[220px] md:gap-5">
              <span className="eyebrow hidden text-white/45 sm:inline">
                {site.coordinates}
              </span>
              {bgVideo && !reduce && !embeddedFilm && (
                <button
                  type="button"
                  onClick={togglePlayback}
                  aria-label={filmPlaying ? "Pausar filme de fundo" : "Reproduzir filme de fundo"}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white/75 transition-colors hover:border-white/60 hover:text-white focus-visible:outline-white"
                >
                  {filmPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>

      <StartProjectDialog open={dialog} onClose={() => setDialog(false)} />
    </section>
  );
}
