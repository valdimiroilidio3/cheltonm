import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSite } from "@/admin/store";
import { safeHref } from "@/lib/safe-url";
import { useApp } from "@/lib/app-context";
import { CopyEmailButton } from "@/components/Toast";
import { StartProjectDialog } from "@/components/StartProjectDialog";
import { easeExpo, springs } from "@/lib/motion";
import { cn } from "@/utils/cn";

export function Nav() {
  const site = useSite();
  const mailto = () => `mailto:${site.email}`;
  const { ready, navOnDark, scrollTo, lockScroll } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const lastY = useRef(0);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const restoreMenuFocus = useRef(false);

  /* The mobile menu closes when its CTA opens the proposal dialog, taking the
     focused button with it — hand focus back to the hamburger on close. */
  const openProject = (fromMenu = false) => {
    restoreMenuFocus.current = fromMenu;
    setDialog(true);
  };

  const closeProject = () => {
    setDialog(false);
    if (!restoreMenuFocus.current) return;
    restoreMenuFocus.current = false;
    window.setTimeout(() => menuButtonRef.current?.focus({ preventScroll: true }), 0);
  };

  const { scrollY } = useScroll();
  const scale = useSpring(useTransform(scrollY, [0, 320], [1, 0.94]), {
    stiffness: 220,
    damping: 32,
    mass: 0.8,
  });
  /* Hide on scroll down, reveal on scroll up — with hysteresis */
  useMotionValueEvent(scrollY, "change", (v) => {
    const prev = lastY.current;
    lastY.current = v;
    setScrolled(v > 24);
    if (open) {
      setHidden(false);
      return;
    }
    if (v > 200 && v > prev + 4) setHidden(true);
    else if (v < prev - 4 || v <= 200) setHidden(false);
  });

  const isHome = location.pathname === "/";

  const goTo = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    const wasOpen = open;
    if (wasOpen) {
      lockScroll(false);
      setOpen(false);
    }
    if (isHome) {
      // Let the menu start closing before the page moves.
      window.setTimeout(() => scrollTo(`#${id}`, { offset: -8 }), wasOpen ? 120 : 0);
    } else {
      navigate("/", { state: { scrollTo: id } });
    }
  };

  const goHome = (e: MouseEvent) => {
    setOpen(false);
    if (isHome) {
      e.preventDefault();
      scrollTo(0);
    }
  };

  useEffect(() => {
    lockScroll(open);
    return () => lockScroll(false);
  }, [open, lockScroll]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      /* Focus trap: o menu é um dialog em ecrã inteiro */
      if (e.key === "Tab") {
        const menu = document.getElementById("mobile-menu");
        if (!menu) return;
        const focusables = menu.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && (active === first || !menu.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !menu.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /* Which section is on screen → sliding indicator */
  useEffect(() => {
    if (!isHome) {
      setActive(null);
      return;
    }
    const els = site.nav
      .map((n) => document.getElementById(n.id))
      .filter((el): el is HTMLElement => !!el);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.1, 0.25, 0.5] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [isHome, location.pathname]);

  const dark = navOnDark || open;

  return (
    <>
      <motion.header
        className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex justify-center px-4 pt-4 md:px-6 md:pt-5"
        initial={{ opacity: 0, y: -14 }}
        animate={ready ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 1.1, ease: easeExpo, delay: 0.25 }}
      >
        <motion.nav
          aria-label="Principal"
          style={{ scale, transformOrigin: "top center" }}
          animate={{ y: hidden && !open ? "-140%" : "0%" }}
          transition={{ type: "spring", stiffness: 300, damping: 32, mass: 0.9 }}
          className={cn(
            "pointer-events-auto flex w-full max-w-[1240px] items-center justify-between rounded-full py-1.5 pl-5 pr-1.5 transition-[background-color,color,border-color,box-shadow] duration-500",
            dark ? "glass-dark text-bg" : "glass text-fg",
            !scrolled && !open && "shadow-none",
          )}
        >
          <Link
            to="/"
            onClick={goHome}
            className="flex min-h-[44px] items-center gap-3"
            data-cursor="link"
            aria-label="Chelton Mahoze — home"
          >
            <span className="text-[15px] font-medium tracking-[-0.02em]">
              {site.name}
            </span>
            <span className="eyebrow hidden opacity-70 sm:inline">{site.role}</span>
          </Link>

          <ul className="hidden items-center gap-0.5 md:flex">
            {site.nav.map((item, i) => (
              <li key={item.id}>
                <a
                  href={`/#${item.id}`}
                  onClick={goTo(item.id)}
                  data-cursor="link"
                  aria-current={active === item.id ? "location" : undefined}
                  className={cn(
                    "group relative inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 text-[14px] font-medium tracking-[-0.01em] transition-colors duration-300",
                    dark ? "hover:bg-white/10" : "hover:bg-black/[0.06]",
                  )}
                >
                  {active === item.id && (
                    <motion.span
                      layoutId="nav-active"
                      aria-hidden
                      className={cn("absolute inset-0 -z-10 rounded-full", dark ? "bg-white/12" : "bg-black/[0.07]")}
                      transition={{ type: "spring", stiffness: 380, damping: 34, mass: 0.8 }}
                    />
                  )}
                  <span
                    aria-hidden
                    className={cn(
                      "eyebrow text-[9px] tabular-nums transition-opacity duration-300",
                      active === item.id ? "opacity-75" : "opacity-65 group-hover:opacity-85",
                    )}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openProject()}
              data-cursor="cta"
              className="group hidden min-h-[44px] items-center gap-2 rounded-full bg-accent px-5 text-[13.5px] font-medium text-white transition-colors duration-300 hover:bg-[#1630d6] md:inline-flex"
            >
              Iniciar projeto
              <ArrowUpRight
                size={14}
                strokeWidth={2}
                className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </button>

            <button
              ref={menuButtonRef}
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full md:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              onClick={() => setOpen((o) => !o)}
              data-cursor="link"
            >
              <span className="relative block h-3 w-5">
                <motion.span
                  className="absolute left-0 top-0 block h-px w-5 bg-current"
                  animate={open ? { y: 5.5, rotate: 45 } : { y: 0, rotate: 0 }}
                  transition={springs.snappy}
                />
                <motion.span
                  className="absolute bottom-0 left-0 block h-px w-5 bg-current"
                  animate={open ? { y: -5.5, rotate: -45 } : { y: 0, rotate: 0 }}
                  transition={springs.snappy}
                />
              </span>
            </button>
          </div>
        </motion.nav>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-0 z-[85] flex flex-col justify-between bg-fg px-6 pb-8 pt-28 text-bg"
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={springs.panel}
          >
            <nav aria-label="Móvel">
              <ul className="flex flex-col">
                {site.nav.map((item, i) => (
                  <motion.li
                    key={item.id}
                    initial={{ opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ ...springs.soft, delay: 0.08 + i * 0.06 }}
                  >
                    <a
                      href={`/#${item.id}`}
                      onClick={goTo(item.id)}
                      className="group flex min-h-[64px] items-baseline gap-4 border-b border-white/10 py-2"
                    >
                      <span className="eyebrow w-7 shrink-0 text-white/35">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="display text-[13.5vw] leading-none">{item.label}</span>
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>

            <motion.div
              className="flex flex-col gap-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openProject(true);
                }}
                data-cursor="cta"
                className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-full bg-accent px-6 text-[15px] font-medium text-white"
              >
                Iniciar um projeto
                <ArrowUpRight size={18} strokeWidth={1.75} />
              </button>

              <div className="flex flex-wrap gap-x-6 gap-y-3">
                {site.socials.map((s) => (
                  <a
                    key={s.label}
                    href={safeHref(s.href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] py-2 text-[15px] font-medium"
                  >
                    {s.label}
                  </a>
                ))}
                <div className="flex items-center gap-3">
                  <a href={mailto()} className="min-h-[44px] py-2 text-[15px] font-medium">
                    {site.email}
                  </a>
                  <CopyEmailButton email={site.email} label="Copiar" className="border-white/20 text-white/80 hover:bg-white/10" />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="eyebrow opacity-60">{site.route}</span>
                <span className="eyebrow opacity-60">© 2026</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <StartProjectDialog open={dialog} onClose={closeProject} />
    </>
  );
}
