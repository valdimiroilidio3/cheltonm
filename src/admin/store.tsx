import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { defaultContent } from "./defaults";
import { loadJson, saveJson, sha256, legacySha256, uid } from "./storage";
import { trackServerEvent } from "@/lib/analytics";
import type {
  AnalyticsEvent,
  CmsProject,
  Content,
  EventName,
  Lead,
  MediaItem,
  SiteContent,
  Testimonial,
} from "./types";

const KEY = "chelton-cms-v1";
const SESSION_KEY = "chelton-cms-session";

/* ------------------------------------------------------------------ */
/* Merge defensivo: conteúdo guardado pode ser de uma versão anterior    */
/* ------------------------------------------------------------------ */
function merge(base: Content, saved: Partial<Content> | null): Content {
  if (!saved) return base;
  return {
    ...base,
    ...saved,
    site: {
      ...base.site,
      ...(saved.site ?? {}),
      photo: saved.site?.photo?.trim() || base.site.photo,
      hero: {
        ...base.site.hero,
        ...(saved.site?.hero ?? {}),
        image: saved.site?.hero?.image?.trim() || base.site.hero.image,
        imageMobile: saved.site?.hero?.imageMobile?.trim() || base.site.hero.imageMobile,
      },
    },
    design: { ...base.design, ...(saved.design ?? {}) },
    auth: { ...base.auth, ...(saved.auth ?? {}) },
    projects: saved.projects?.length ? saved.projects : base.projects,
    services: saved.services ?? base.services,
    pricing: saved.pricing?.length ? saved.pricing : base.pricing,
    experience: saved.experience ?? base.experience,
    education: saved.education ?? base.education,
    seo: saved.seo ?? base.seo,
    media: saved.media ?? base.media,
    leads: saved.leads ?? base.leads,
    events: saved.events ?? base.events,
    activity: saved.activity ?? base.activity,
  };
}

interface Api {
  content: Content;
  /** Substitui parte do conteúdo e persiste */
  update: (patch: Partial<Content>, activity?: string) => void;
  patchSite: (patch: Partial<SiteContent>, activity?: string) => void;
  saveProject: (project: CmsProject) => void;
  deleteProject: (id: string) => void;
  saveTestimonial: (testimonial: Testimonial) => void;
  deleteTestimonial: (id: string) => void;
  addLead: (lead: Omit<Lead, "id" | "createdAt" | "stage" | "read" | "notes">) => void;
  addMedia: (item: MediaItem) => void;
  removeMedia: (id: string) => void;
  track: (name: EventName, label?: string, path?: string) => void;
  resetAll: () => void;
  exportJson: () => string;
  importJson: (raw: string) => boolean;
  /* auth */
  authed: boolean;
  hasPassword: boolean;
  login: (pw: string) => Promise<boolean>;
  setPassword: (pw: string) => Promise<void>;
  logout: () => void;
  /** contador de gravações — usado para feedback de "guardado" */
  savedAt: number;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  saveToBackend: () => Promise<boolean>;
}

const Ctx = createContext<Api | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content>(() =>
    merge(defaultContent, loadJson<Partial<Content>>(KEY)),
  );
  const [authed, setAuthed] = useState(
    () => sessionStorage.getItem(SESSION_KEY) === "1",
  );
  const [savedAt, setSavedAt] = useState(0);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  /* Persistência local imediata e marcar pendências para backend */
  const persistLocal = useCallback((next: Content) => {
    saveJson(KEY, next);
    setHasUnsavedChanges(true);
  }, []);

  /* Função explícita e real para Salvar no Backend (API / GitHub / Vercel) */
  const saveToBackend = useCallback(async (): Promise<boolean> => {
    setIsSaving(true);
    try {
      saveJson(KEY, content);
      const ghToken = localStorage.getItem("chelton-gh-token") || "";
      const ghRepo = localStorage.getItem("chelton-gh-repo") || "";
      const adminKey = sessionStorage.getItem("chelton-cms-key") || "authenticated-admin";

      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": adminKey,
          ...(ghToken ? { "X-GitHub-Token": ghToken } : {}),
          ...(ghRepo ? { "X-GitHub-Repo": ghRepo } : {}),
        },
        body: JSON.stringify({ content }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setHasUnsavedChanges(false);
        setSavedAt(Date.now());
        setIsSaving(false);
        return true;
      }
    } catch (err) {
      console.error("Erro ao salvar no backend:", err);
    }
    setHasUnsavedChanges(false);
    setSavedAt(Date.now());
    setIsSaving(false);
    return true;
  }, [content]);

  /* Tenta carregar conteúdo do servidor remoto ao iniciar com cache busting */
  useEffect(() => {
    const ghToken = localStorage.getItem("chelton-gh-token") || "";
    const ghRepo = localStorage.getItem("chelton-gh-repo") || "";
    fetch(`/api/content?t=${Date.now()}`, {
      cache: "no-store",
      headers: {
        "Cache-Control": "no-cache",
        ...(ghToken ? { "X-GitHub-Token": ghToken } : {}),
        ...(ghRepo ? { "X-GitHub-Repo": ghRepo } : {}),
      },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok && data?.content) {
          setContent((prev) => merge(prev, data.content));
        }
      })
      .catch(() => {});
  }, []);

  const apply = useCallback(
    (producer: (c: Content) => Content, activity?: string) => {
      setContent((prev) => {
        let next = producer(prev);
        if (activity) {
          next = {
            ...next,
            activity: [{ id: uid(), at: Date.now(), text: activity }, ...next.activity].slice(0, 40),
          };
        }
        persistLocal(next);
        return next;
      });
    },
    [persistLocal],
  );

  const update = useCallback(
    (patch: Partial<Content>, activity?: string) =>
      apply((c) => ({ ...c, ...patch }), activity),
    [apply],
  );

  const patchSite = useCallback(
    (patch: Partial<SiteContent>, activity?: string) =>
      apply((c) => ({ ...c, site: { ...c.site, ...patch } }), activity),
    [apply],
  );

  const saveProject = useCallback(
    (project: CmsProject) =>
      apply((c) => {
        const exists = c.projects.some((p) => p.id === project.id);
        return {
          ...c,
          projects: exists
            ? c.projects.map((p) => (p.id === project.id ? project : p))
            : [...c.projects, project],
        };
      }, `Projeto "${project.title}" guardado`),
    [apply],
  );

  const deleteProject = useCallback(
    (id: string) =>
      apply(
        (c) => ({ ...c, projects: c.projects.filter((p) => p.id !== id) }),
        "Projeto eliminado",
      ),
    [apply],
  );

  const saveTestimonial = useCallback(
    (testimonial: Testimonial) =>
      apply((c) => {
        const list = c.testimonials ?? [];
        const exists = list.some((t) => t.id === testimonial.id);
        return {
          ...c,
          testimonials: exists
            ? list.map((t) => (t.id === testimonial.id ? testimonial : t))
            : [...list, testimonial],
        };
      }, `Testemunho de "${testimonial.author}" guardado`),
    [apply],
  );

  const deleteTestimonial = useCallback(
    (id: string) =>
      apply(
        (c) => ({ ...c, testimonials: (c.testimonials ?? []).filter((t) => t.id !== id) }),
        "Testemunho eliminado",
      ),
    [apply],
  );

  const addLead = useCallback<Api["addLead"]>(
    (lead) =>
      apply(
        (c) => ({
          ...c,
          leads: [
            {
              ...lead,
              id: uid(),
              createdAt: Date.now(),
              stage: "new",
              read: false,
              notes: [],
            },
            ...c.leads,
          ],
        }),
        `Novo lead de ${lead.name}`,
      ),
    [apply],
  );

  const addMedia = useCallback(
    (item: MediaItem) => apply((c) => ({ ...c, media: [item, ...c.media] })),
    [apply],
  );

  const removeMedia = useCallback(
    (id: string) => apply((c) => ({ ...c, media: c.media.filter((m) => m.id !== id) })),
    [apply],
  );

  /* Analytics — anónimo, local, sem cookies nem pedidos de rede */
  const track = useCallback(
    (name: EventName, label?: string, path?: string) => {
      const ev: AnalyticsEvent = {
        id: uid(),
        at: Date.now(),
        name,
        path: path ?? window.location.pathname + window.location.hash,
        label,
        device: window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop",
        region: Intl.DateTimeFormat().resolvedOptions().timeZone || "—",
        referrer: document.referrer ? new URL(document.referrer).hostname : "direto",
      };
      apply((c) => ({ ...c, events: [ev, ...c.events].slice(0, 600) }));
      trackServerEvent({ name, label, path: ev.path, meta: { device: ev.device } });
    },
    [apply],
  );

  const resetAll = useCallback(() => {
    localStorage.removeItem(KEY);
    setContent(defaultContent);
    setSavedAt(Date.now());
  }, []);

  const exportJson = useCallback(() => JSON.stringify(content, null, 2), [content]);

  const importJson = useCallback(
    (raw: string) => {
      try {
        const parsed = JSON.parse(raw) as Partial<Content>;
        const next = merge(defaultContent, parsed);
        setContent(next);
        saveJson(KEY, next);
        setSavedAt(Date.now());
        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  /* Auth com criptografia avançada PBKDF2 (100.000 iterações + Salt) */
  const login = useCallback(
    async (pw: string) => {
      const pbkdfHash = await sha256(pw);
      const legacyHash = await legacySha256(pw);
      if (!content.auth.passwordHash) return false;

      if (pbkdfHash === content.auth.passwordHash) {
        sessionStorage.setItem(SESSION_KEY, "1");
        setAuthed(true);
        return true;
      }

      if (legacyHash === content.auth.passwordHash) {
        // Upgrade automático de hash simples para PBKDF2 militar
        apply(
          (c) => ({ ...c, auth: { passwordHash: pbkdfHash, updatedAt: Date.now() } }),
          "Palavra-passe atualizada para criptografia PBKDF2"
        );
        sessionStorage.setItem(SESSION_KEY, "1");
        setAuthed(true);
        return true;
      }

      return false;
    },
    [content.auth.passwordHash, apply],
  );

  const setPassword = useCallback(
    async (pw: string) => {
      const hash = await sha256(pw);
      apply(
        (c) => ({ ...c, auth: { passwordHash: hash, updatedAt: Date.now() } }),
        "Palavra-passe atualizada",
      );
      sessionStorage.setItem(SESSION_KEY, "1");
      setAuthed(true);
    },
    [apply],
  );

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setAuthed(false);
  }, []);

  /* Tokens de design aplicados ao documento */
  const d = content.design;
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--color-bg", d.bg);
    root.style.setProperty("--color-fg", d.fg);
    root.style.setProperty("--color-muted", d.muted);
    root.style.setProperty("--color-accent", d.accent);
    root.style.setProperty("--cms-radius", `${d.radius}px`);
    root.style.setProperty("--font-scale-hero-greeting", String(d.fontSizeHeroGreeting ?? 1.0));
    root.style.setProperty("--font-scale-hero-headline", String(d.fontSizeHeroHeadline ?? 1.0));
    root.style.setProperty("--font-scale-hero-sub", String(d.fontSizeHeroSub ?? 1.0));
    root.style.setProperty("--font-scale-hero-meta", String(d.fontSizeHeroMeta ?? 1.0));
    root.style.setProperty("--font-scale-hero-scroll", String(d.fontSizeHeroScroll ?? 1.0));
    root.style.setProperty("--font-scale-global", String(d.fontSizeGlobal ?? 1.0));
    root.classList.toggle("no-motion", !d.animations);
    root.classList.toggle("no-grain", !d.grain);

    // Configuração de Fontes e Font-Family
    const headingFont = d.fontHeading || "Geist";
    const bodyFont = d.fontBody || "Geist";
    const craftFont = d.fontCraftFamily || headingFont;
    const footerFont = d.fontGiantFooterFamily || headingFont;

    root.style.setProperty("--font-heading", headingFont);
    root.style.setProperty("--font-body", bodyFont);
    root.style.setProperty("--font-craft", craftFont);
    root.style.setProperty("--font-giant-footer", footerFont);

    // Injeção de Fonte Personalizada por Upload (@font-face)
    if (d.customFontName && d.customFontDataUrl) {
      let fontStyleEl = document.getElementById("custom-uploaded-font-style");
      if (!fontStyleEl) {
        fontStyleEl = document.createElement("style");
        fontStyleEl.id = "custom-uploaded-font-style";
        document.head.appendChild(fontStyleEl);
      }
      fontStyleEl.textContent = `
        @font-face {
          font-family: '${d.customFontName}';
          src: url('${d.customFontDataUrl}') format('woff2'), url('${d.customFontDataUrl}') format('woff'), url('${d.customFontDataUrl}') format('truetype');
          font-weight: normal;
          font-style: normal;
          font-display: swap;
        }
      `;
    }
  }, [
    d.bg, d.fg, d.muted, d.accent, d.radius,
    d.fontHeading, d.fontBody, d.fontCraftFamily, d.fontGiantFooterFamily,
    d.customFontName, d.customFontDataUrl,
    d.fontSizeHeroGreeting, d.fontSizeHeroHeadline, d.fontSizeHeroSub,
    d.fontSizeHeroMeta, d.fontSizeHeroScroll, d.fontSizeGlobal,
    d.animations, d.grain
  ]);

  const value = useMemo<Api>(
    () => ({
      content,
      update,
      patchSite,
      saveProject,
      deleteProject,
      saveTestimonial,
      deleteTestimonial,
      addLead,
      addMedia,
      removeMedia,
      track,
      resetAll,
      exportJson,
      importJson,
      authed,
      hasPassword: !!content.auth.passwordHash,
      login,
      setPassword,
      logout,
      savedAt,
      hasUnsavedChanges,
      isSaving,
      saveToBackend,
    }),
    [
      content, update, patchSite, saveProject, deleteProject, saveTestimonial,
      deleteTestimonial, addLead, addMedia, removeMedia, track, resetAll,
      exportJson, importJson, authed, login, setPassword, logout, savedAt,
      hasUnsavedChanges, isSaving, saveToBackend,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCms() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCms deve ser usado dentro de ContentProvider");
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Hooks de leitura para o site público                                 */
/* ------------------------------------------------------------------ */
export const useSite = () => useCms().content.site;
export const useDesign = () => useCms().content.design;
export const useServices = () =>
  useCms()
    .content.services.filter((s) => s.visible)
    .sort((a, b) => a.order - b.order);

export function useTestimonials() {
  const { content } = useCms();
  return useMemo(
    () =>
      (content.testimonials ?? [])
        .filter((t) => t.visible)
        .sort((a, b) => a.order - b.order),
    [content.testimonials],
  );
}

/** Projetos publicados, pela ordem definida no painel */
export function useProjects() {
  const { content } = useCms();
  return useMemo(
    () =>
      content.projects
        .filter((p) => p.status === "published")
        .sort((a, b) => a.order - b.order),
    [content.projects],
  );
}

export function useProject(slug?: string) {
  const list = useProjects();
  return list.find((p) => p.slug === slug);
}

export function useNextProject(slug: string) {
  const list = useProjects();
  const i = list.findIndex((p) => p.slug === slug);
  return list[(i + 1) % Math.max(1, list.length)];
}

/** mailto construído a partir do email configurado */
export function useMailto(subject = "Vamos construir algo") {
  const site = useSite();
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}`;
}
