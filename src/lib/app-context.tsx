import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from "react";
import type Lenis from "lenis";

type ScrollTarget = number | string | HTMLElement;

interface AppState {
  /** Intro finished — hero and nav may start their entrance */
  ready: boolean;
  setReady: (v: boolean) => void;
  /** Nav sits over a dark surface (hero video) */
  navOnDark: boolean;
  setNavOnDark: (v: boolean) => void;
  lenisRef: MutableRefObject<Lenis | null>;
  scrollTo: (target: ScrollTarget, opts?: { offset?: number; immediate?: boolean }) => void;
  lockScroll: (locked: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [navOnDark, setNavOnDark] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);

  const scrollTo = useCallback<AppState["scrollTo"]>((target, opts) => {
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(target, {
        offset: opts?.offset ?? 0,
        immediate: opts?.immediate ?? false,
        duration: 1.4,
        force: true,
      });
      return;
    }
    // Fallback: native scrolling
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = opts?.immediate || reduce ? "auto" : "smooth";
    if (typeof target === "number") {
      window.scrollTo({ top: target, behavior });
      return;
    }
    const el =
      typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY + (opts?.offset ?? 0);
    window.scrollTo({ top, behavior });
  }, []);

  const lockScroll = useCallback((locked: boolean) => {
    const lenis = lenisRef.current;
    if (locked) {
      lenis?.stop();
      document.documentElement.style.overflow = "hidden";
    } else {
      lenis?.start();
      document.documentElement.style.overflow = "";
    }
  }, []);

  const value = useMemo<AppState>(
    () => ({ ready, setReady, navOnDark, setNavOnDark, lenisRef, scrollTo, lockScroll }),
    [ready, navOnDark, scrollTo, lockScroll],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
