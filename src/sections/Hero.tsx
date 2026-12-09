import { Pause, Play } from "lucide-react";
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import heroDesktopImg from "@/assets/hero-desktop.webp";
import heroMobileImg from "@/assets/hero-mobile.webp";
import { Reveal } from "@/components/Reveal";
import { Chars } from "@/components/SplitText";
import { PillButton } from "@/components/ui";
import { StartProjectDialog } from "@/components/StartProjectDialog";
import { useSite } from "@/admin/store";
import { useApp } from "@/lib/app-context";
import { useFinePointer, useIsMobile, usePrefersReducedMotion } from "@/lib/hooks";
import { safeImageSrc, safeMediaSrc } from "@/lib/safe-url";
import { cn } from "@/utils/cn";

const normalize = (s: string) => s.replace(/^https?:\/\/[^/]+/, "").split("?")[0];

const bundledArtwork = new Set(
  [
    heroDesktopImg,
    heroMobileImg,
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
/* Background — the "No Risk, no story" artwork, or CMS media           */
/* ------------------------------------------------------------------ */
function HeroBackground({
  videoSrc,
  imageSrc,
  imageSrcMobile,
  poster,
  reduce,
  armed,
  videoRef,
  onPlayState,
}: {
  videoSrc: string;
  imageSrc: string;
  imageSrcMobile: string;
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
        className="pointer-events-none h-[130%] w-[130%] -translate-x-[11.5%] -translate-y-[11.5%] object-cover"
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
        className="pointer-events-none h-[130%] w-[130%] -translate-x-[11.5%] -translate-y-[11.5%] object-cover"
      />
    );
  }

  if (!videoSrc || reduce) {
    return (
      <picture className="block h-full w-full">
        <source media="(max-width: 1023px)" srcSet={imageSrcMobile} />
        <img
          src={imageSrc}
          alt=""
          aria-hidden
          className="h-full w-full scale-[1.02] object-cover object-center max-lg:-translate-y-[3.5%] max-lg:scale-[1.05]"
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
      </picture>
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
      className="h-full w-full object-cover object-center"
    />
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */
export function Hero() {
  const site = useSite();
  const { ready, scrollTo } = useApp();
  const [dialog, setDialog] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [videoArmed, setVideoArmed] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const fine = useFinePointer();

  /* Custom video only starts downloading once the curtain is up and the
     entrance is settling, so it never competes with the first paint.
     Data-saver users keep the artwork poster. */
  useEffect(() => {
    if (reduce || !ready) return;
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    if (connection?.saveData) return;
    if (connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g") return;
    const timer = window.setTimeout(() => setVideoArmed(true), 1500);
    return () => window.clearTimeout(timer);
  }, [reduce, ready]);

  const customVideo = site.hero.video?.trim() || "";
  const customVideoMobile = site.hero.videoMobile?.trim() || "";
  const activeVideo = isMobile ? customVideoMobile || customVideo : customVideo;

  /* The artwork is the hero. A CMS image or video may override it, but the
     bundled "No Risk, no story" pieces are the default desktop/mobile art. */
  const customImage = isBundledArtwork(site.hero.image) ? "" : site.hero.image?.trim() || "";
  const customImageMobile = isBundledArtwork(site.hero.imageMobile)
    ? ""
    : site.hero.imageMobile?.trim() || "";

  const imageDesktop = safeImageSrc(customImage || heroDesktopImg, heroDesktopImg);
  const imageMobile = safeImageSrc(customImageMobile || customImage || heroMobileImg, heroMobileImg);
  const poster = isMobile ? imageMobile : imageDesktop;
  const bgVideo = safeMediaSrc(activeVideo, "");

  /* Scroll parallax — the artwork drifts slower than the page, copy lifts away */
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  /* Pause a custom video when it is off screen or the tab is hidden */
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
  }, [reduce, bgVideo, userPaused, videoArmed]);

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
    if (!videoArmed) {
      setVideoArmed(true);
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

  const videoPlaying = videoArmed && playing && !userPaused;
  const embeddedVideo = Boolean(bgVideo && /(?:youtube\.com|youtu\.be|vimeo\.com)/.test(bgVideo));

  return (
    <section
      ref={ref}
      aria-label="Introdução"
      onPointerMove={onMove}
      className="grain relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-[#efe9df] text-fg"
    >
      {/* The artwork, full screen */}
      <motion.div className="absolute inset-0" style={{ scale: imgScale, y: imgY }}>
        <motion.div className="absolute -inset-[2%]" style={{ x: smx, y: smy }}>
          <HeroBackground
            videoSrc={bgVideo}
            imageSrc={imageDesktop}
            imageSrcMobile={imageMobile}
            poster={poster}
            reduce={reduce}
            armed={videoArmed}
            videoRef={videoRef}
            onPlayState={(value) => setPlaying(value)}
          />
        </motion.div>
      </motion.div>

      {/* Legibility wash — strongest where the copy sits, so the artwork stays visible */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(239,233,223,0.98)_0%,rgba(239,233,223,0.92)_28%,rgba(239,233,223,0.6)_48%,rgba(239,233,223,0.18)_66%,transparent_80%)] lg:bg-[radial-gradient(120%_95%_at_0%_100%,rgba(239,233,223,0.98)_0%,rgba(239,233,223,0.9)_26%,rgba(239,233,223,0.5)_46%,rgba(239,233,223,0.1)_64%,transparent_78%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(to_top,var(--color-bg),transparent)]"
      />

      {/* Copy */}
      <motion.div
        style={{ y: copyY, opacity: copyOpacity }}
        className="gutter relative z-10 flex h-full flex-col"
      >
        <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col">
          {/* Top rail */}
          <Reveal show={ready} delay={0.18} className="flex items-center justify-between pt-24 md:pt-28">
            <span className="eyebrow text-muted">Portfólio — {new Date().getFullYear()}</span>
            <span className="eyebrow hidden items-center gap-2.5 text-muted sm:flex">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/70 [animation-duration:2.8s]" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              {site.availability || "Disponível para novos projetos"}
            </span>
          </Reveal>

          {/* Main composition — copy clears the child's face and the painted line */}
          <div className="grid flex-1 content-end gap-10 pb-8 lg:grid-cols-12 lg:items-end lg:pb-10">
            <div className="lg:col-span-5">
              <Reveal show={ready} delay={0.26} blur className="mb-4 md:mb-5">
                <span className="eyebrow text-muted">{site.hero.greeting}</span>
              </Reveal>

              <h1 className="text-huge relative w-fit">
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
                          ? "serif-italic normal-case tracking-[-0.02em] text-accent"
                          : "uppercase text-fg",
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
              </h1>

              <Reveal show={ready} delay={0.62} className="mt-6 md:mt-8">
                <p className="body-lg max-w-[34ch] text-muted">{site.hero.sub}</p>
                <div className="mt-6 flex flex-wrap items-center gap-3 pr-16 sm:pr-0">
                  <PillButton onClick={() => scrollTo("#work", { offset: -8 })}>
                    Ver projetos
                  </PillButton>
                  <PillButton
                    onClick={() => setDialog(true)}
                    className="border border-fg/30 bg-transparent text-fg hover:bg-fg hover:text-bg"
                  >
                    Começar uma conversa
                  </PillButton>
                </div>
              </Reveal>
            </div>

            <Reveal
              show={ready}
              delay={0.72}
              className="hidden lg:col-span-4 lg:col-start-9 lg:block lg:text-right"
            >
              <span className="eyebrow block text-muted">{site.hero.meta}</span>
              <span className="mt-2 block text-[13px] text-muted">{site.route}</span>
            </Reveal>
          </div>

          {/* Bottom rail */}
          <motion.div
            className="hidden items-center justify-between gap-4 border-t border-line py-4 md:py-5 lg:flex"
            initial={{ opacity: 0 }}
            animate={ready ? { opacity: 1 } : undefined}
            transition={{ duration: 1, delay: 1.3 }}
          >
            <div className="flex items-center gap-3 text-muted" aria-hidden>
              <span className="relative block h-8 w-px overflow-hidden bg-fg/20">
                <motion.span
                  className="absolute left-0 top-0 block h-2.5 w-px bg-fg"
                  animate={reduce ? undefined : { y: [-10, 32] }}
                  transition={{ duration: 1.9, ease: "easeInOut", repeat: Infinity, repeatDelay: 0.7 }}
                />
              </span>
              <span className="eyebrow">{site.hero.scrollLabel}</span>
            </div>

            <div className="flex items-center gap-3 pr-16 sm:pr-[220px] md:gap-5">
              <span className="eyebrow hidden text-muted sm:inline">{site.coordinates}</span>
              {bgVideo && !reduce && !embeddedVideo && (
                <button
                  type="button"
                  onClick={togglePlayback}
                  aria-label={videoPlaying ? "Pausar filme de fundo" : "Reproduzir filme de fundo"}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-fg/25 text-fg/70 transition-colors hover:border-fg/60 hover:text-fg focus-visible:outline-fg"
                >
                  {videoPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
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
