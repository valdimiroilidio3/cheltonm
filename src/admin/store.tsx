import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { defaultContent } from "./defaults";
import {
  clearLoginFailures,
  clearSession,
  createPasswordRecord,
  hasValidSession,
  loadJson,
  loginLockRemainingMs,
  MIN_PASSWORD_LENGTH,
  registerLoginFailure,
  saveJson,
  saveSession,
  uid,
  verifyPassword,
} from "./storage";
import { sanitizeFontDataUrl, sanitizeFontFamily } from "@/lib/safe-url";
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
  TrafficReport,
  TrafficStatus,
} from "./types";

const KEY = "chelton-cms-v1";
const SESSION_KEY = "chelton-cms-session";
export const PUBLISH_KEY_STORAGE = "chelton-cms-key";

function scrubLegacySecrets(content: Content): Content {
  const site: Record<string, unknown> = { ...content.site };
  delete site.telegramToken;
  delete site.telegramChatId;
  return { ...content, site: site as unknown as Content["site"] };
}

/**
 * O conteúdo público nunca deve incluir dados privados do painel:
 * hash da palavra-passe, contactos, analytics e tokens de integração.
 */
function publishable(c: Content) {
  const rest: Record<string, unknown> = { ...c };
  delete rest.auth;
  delete rest.leads;
  delete rest.events;
  delete rest.activity;

  const site: Record<string, unknown> = { ...c.site };
  delete site.telegramToken;
  delete site.telegramChatId;

  return { ...rest, site };
}

export type SaveOutcome = {
  ok: boolean;
  message: string;
  source?: "github" | "local" | "memory";
};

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
  saveToBackend: () => Promise<SaveOutcome>;
  saveError: string;
  clearSaveError: () => void;
  lastSaveSource: SaveOutcome["source"] | null;
  /* tráfego real agregado no servidor */
  traffic: TrafficReport | null;
  trafficStatus: TrafficStatus;
  trafficError: string;
  refreshTraffic: (days?: number) => Promise<void>;
  leadsStatus: TrafficStatus;
  refreshLeads: () => Promise<void>;
  removeLead: (id: string) => Promise<void>;
}

const Ctx = createContext<Api | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content>(() =>
    scrubLegacySecrets(merge(defaultContent, loadJson<Partial<Content>>(KEY))),
  );
  const [authed, setAuthed] = useState(() => hasValidSession(SESSION_KEY));
  const [savedAt, setSavedAt] = useState(0);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [lastSaveSource, setLastSaveSource] = useState<SaveOutcome["source"] | null>(null);
  const [traffic, setTraffic] = useState<TrafficReport | null>(null);
  const [trafficStatus, setTrafficStatus] = useState<TrafficStatus>("idle");
  const [trafficError, setTrafficError] = useState("");
  const [leadsStatus, setLeadsStatus] = useState<TrafficStatus>("idle");
  const trafficDays = useRef(7);

  /* Remove segredos legados guardados pelo painel em versões anteriores. */
  useEffect(() => {
    try {
      localStorage.removeItem("chelton-gh-token");
      localStorage.removeItem("chelton-gh-repo");
      const saved = loadJson<Content>(KEY);
      if (saved?.site && ("telegramToken" in saved.site || "telegramChatId" in saved.site)) {
        saveJson(KEY, scrubLegacySecrets(merge(defaultContent, saved)));
      }
    } catch {
      // Sem acesso ao armazenamento: seguir com os valores em memória.
    }
  }, []);

  /* A sessão administrativa expira mesmo com o separador aberto. */
  useEffect(() => {
    if (!authed) return;
    const timer = window.setInterval(() => {
      if (!hasValidSession(SESSION_KEY)) {
        clearSession(SESSION_KEY);
        setAuthed(false);
      }
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [authed]);

  /* Persistência local imediata e marcar pendências para backend */
  const persistLocal = useCallback((next: Content) => {
    saveJson(KEY, next);
    setHasUnsavedChanges(true);
  }, []);

  /* Função explícita e real para Salvar no Backend (API / GitHub / Vercel) */
  const saveToBackend = useCallback(async (): Promise<SaveOutcome> => {
    setIsSaving(true);
    setSaveError("");

    const stored = saveJson(KEY, content);
    if (!stored) {
      const message =
        "O armazenamento deste navegador está cheio. Exporta uma cópia e remove media antiga.";
      setSaveError(message);
      setIsSaving(false);
      return { ok: false, message };
    }

    try {
      const adminKey = sessionStorage.getItem(PUBLISH_KEY_STORAGE)?.trim() || "";
      if (!adminKey) {
        const message =
          "Chave de publicação em falta. Define-a em Definições antes de publicar.";
        setSaveError(message);
        setIsSaving(false);
        return { ok: false, message };
      }

      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": adminKey,
        },
        body: JSON.stringify({ content: publishable(content) }),
      });

      const data = (await res.json().catch(() => null)) as
        | {
            ok?: boolean;
            message?: string;
            error?: string;
            source?: string;
            committed?: boolean;
            local?: boolean;
            memory?: boolean;
          }
        | null;

      if (!res.ok || !data?.ok) {
        const message =
          data?.error ||
          (res.status === 404
            ? "O backend não está disponível neste ambiente. As alterações ficaram guardadas neste navegador."
            : `Não foi possível publicar (${res.status}). Tenta novamente.`);
        setSaveError(message);
        setIsSaving(false);
        return { ok: false, message };
      }

      const source: SaveOutcome["source"] =
        data.committed || data.source === "github"
          ? "github"
          : data.memory
            ? "memory"
            : "local";

      setHasUnsavedChanges(false);
      setSavedAt(Date.now());
      setLastSaveSource(source);
      setIsSaving(false);

      return {
        ok: true,
        source,
        message:
          data.message ||
          (source === "github" ? "Publicado no site." : "Alterações guardadas."),
      };
    } catch {
      const message =
        "Sem ligação ao servidor. As alterações continuam guardadas neste navegador.";
      setSaveError(message);
      setIsSaving(false);
      return { ok: false, message };
    }
  }, [content]);

  const clearSaveError = useCallback(() => setSaveError(""), []);

  /* Alterações de autenticação são locais e não contam como conteúdo por publicar. */
  const updateAuth = useCallback((record: Content["auth"]) => {
    setContent((prev) => {
      const next: Content = {
        ...prev,
        auth: record,
        activity: [
          { id: uid(), at: Date.now(), text: "Palavra-passe atualizada" },
          ...prev.activity,
        ].slice(0, 40),
      };
      saveJson(KEY, next);
      return next;
    });
  }, []);

  /* Avisa antes de fechar/recarregar com alterações por publicar. */
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  /* Tenta carregar conteúdo do servidor remoto ao iniciar com cache busting */
  useEffect(() => {
    fetch(`/api/content?t=${Date.now()}`, { cache: "no-store" })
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
      let referrer = "direto";
      try {
        referrer = document.referrer ? new URL(document.referrer).hostname : "direto";
      } catch {
        referrer = "direto";
      }
      const ev: AnalyticsEvent = {
        id: uid(),
        at: Date.now(),
        name,
        path: path ?? window.location.pathname + window.location.hash,
        label,
        device: window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop",
        region: Intl.DateTimeFormat().resolvedOptions().timeZone || "—",
        referrer,
      };
      apply((c) => ({ ...c, events: [ev, ...c.events].slice(0, 600) }));
      trackServerEvent({ name, label, path: ev.path, meta: { device: ev.device } });
    },
    [apply],
  );

  /* Tráfego real (Neon): só é pedido quando o admin está autenticado. */
  const refreshTraffic = useCallback(async (days = trafficDays.current) => {
    trafficDays.current = days;
    const adminKey = sessionStorage.getItem(PUBLISH_KEY_STORAGE)?.trim() || "";
    if (!adminKey) {
      setTraffic(null);
      setTrafficStatus("no-key");
      setTrafficError("");
      return;
    }

    setTrafficStatus("loading");
    setTrafficError("");
    try {
      const res = await fetch(`/api/analytics?days=${days}&t=${Date.now()}`, {
        headers: { "X-Admin-Key": adminKey },
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as
        | (Partial<TrafficReport> & { ok?: boolean; error?: string; source?: string })
        | null;

      if (res.status === 401 || res.status === 403) {
        setTraffic(null);
        setTrafficStatus("no-key");
        setTrafficError("Chave de publicação inválida. Atualiza-a em Definições.");
        return;
      }
      if (!res.ok || !data?.ok) {
        setTraffic(null);
        setTrafficStatus("unavailable");
        setTrafficError(data?.error || "Não foi possível ler o tráfego.");
        return;
      }
      if (data.source !== "database") {
        setTraffic(null);
        setTrafficStatus("unavailable");
        setTrafficError("Base de dados de analytics não configurada (DATABASE_URL).");
        return;
      }

      setTraffic(data as TrafficReport);
      setTrafficStatus("ready");
    } catch {
      setTraffic(null);
      setTrafficStatus("unavailable");
      setTrafficError("Sem ligação ao servidor.");
    }
  }, []);

  useEffect(() => {
    if (!authed) {
      setTraffic(null);
      setTrafficStatus("idle");
      setLeadsStatus("idle");
      return;
    }
    void refreshTraffic(trafficDays.current);
  }, [authed, refreshTraffic]);

  /* Contactos reais: os leads guardados no Neon entram na lista local do
     painel sem marcar o conteúdo como “por publicar”. */
  const refreshLeads = useCallback(async () => {
    const adminKey = sessionStorage.getItem(PUBLISH_KEY_STORAGE)?.trim() || "";
    if (!adminKey) {
      setLeadsStatus("no-key");
      return;
    }

    setLeadsStatus("loading");
    try {
      const res = await fetch(`/api/leads?limit=300&t=${Date.now()}`, {
        headers: { "X-Admin-Key": adminKey },
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; source?: string; leads?: Record<string, unknown>[] }
        | null;

      if (!res.ok || !data?.ok || data.source !== "database" || !Array.isArray(data.leads)) {
        setLeadsStatus("unavailable");
        return;
      }

      const remote: Lead[] = data.leads.map((row) => ({
        id: String(row.id ?? ""),
        createdAt: Date.parse(String(row.createdAt ?? "")) || Date.now(),
        name: String(row.name ?? ""),
        email: String(row.email ?? ""),
        phone: String(row.phone ?? ""),
        company: String(row.company ?? ""),
        projectType: String(row.projectType ?? ""),
        budget: String(row.budget ?? ""),
        timeline: String(row.timeline ?? ""),
        message: String(row.message ?? ""),
        stage: "new",
        read: false,
        notes: [],
        source: String(row.source ?? "site"),
      }));

      setContent((prev) => {
        const known = new Set(prev.leads.map((lead) => lead.id));
        const fresh = remote.filter((lead) => lead.id && !known.has(lead.id));
        if (fresh.length === 0) return prev;
        const next: Content = {
          ...prev,
          leads: [...fresh, ...prev.leads].sort((a, b) => b.createdAt - a.createdAt),
        };
        saveJson(KEY, next);
        return next;
      });
      setLeadsStatus("ready");
    } catch {
      setLeadsStatus("unavailable");
    }
  }, []);

  useEffect(() => {
    if (authed) void refreshLeads();
  }, [authed, refreshLeads]);

  /* Apagar remove do painel e, se veio do servidor, também do Neon. */
  const removeLead = useCallback(async (id: string) => {
    setContent((prev) => {
      const next: Content = { ...prev, leads: prev.leads.filter((lead) => lead.id !== id) };
      saveJson(KEY, next);
      return next;
    });

    if (!id.startsWith("lead_")) return;
    const adminKey = sessionStorage.getItem(PUBLISH_KEY_STORAGE)?.trim() || "";
    if (!adminKey) return;

    try {
      await fetch(`/api/leads?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { "X-Admin-Key": adminKey },
      });
    } catch {
      /* se falhar, o contacto reaparece na próxima sincronização */
    }
  }, []);

  useEffect(() => {
    if (!authed) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshTraffic(trafficDays.current);
    }, 300_000);
    return () => window.clearInterval(timer);
  }, [authed, refreshTraffic]);

  useEffect(() => {
    if (!authed) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshLeads();
    }, 120_000);
    return () => window.clearInterval(timer);
  }, [authed, refreshLeads]);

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

  /* Auth: PBKDF2-SHA256 com salt único por instalação + lockout de tentativas. */
  const login = useCallback(
    async (pw: string) => {
      if (!content.auth.passwordHash) return false;
      if (loginLockRemainingMs() > 0) return false;

      const result = await verifyPassword(pw, content.auth);
      if (result === "fail") {
        registerLoginFailure();
        return false;
      }

      if (result !== "ok") {
        // Migração transparente de hashes antigos para salt único + iterações atuais.
        const record = await createPasswordRecord(pw);
        updateAuth(record);
      }

      clearLoginFailures();
      saveSession(SESSION_KEY);
      setAuthed(true);
      return true;
    },
    [content.auth, updateAuth],
  );

  const setPassword = useCallback(
    async (pw: string) => {
      if (pw.length < MIN_PASSWORD_LENGTH) {
        throw new Error(`A palavra-passe deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      }
      const record = await createPasswordRecord(pw);
      updateAuth(record);
      clearLoginFailures();
      saveSession(SESSION_KEY);
      setAuthed(true);
    },
    [updateAuth],
  );

  const logout = useCallback(() => {
    if (
      hasUnsavedChanges &&
      !window.confirm("Tens alterações por publicar. Terminar sessão na mesma?")
    ) {
      return;
    }
    clearSession(SESSION_KEY);
    setAuthed(false);
  }, [hasUnsavedChanges]);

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

    // Configuração de Fontes e Font-Family (nomes validados para evitar CSS injection)
    const headingFont = sanitizeFontFamily(d.fontHeading, "Geist");
    const bodyFont = sanitizeFontFamily(d.fontBody, "Geist");
    const craftFont = sanitizeFontFamily(d.fontCraftFamily, headingFont);
    const footerFont = sanitizeFontFamily(d.fontGiantFooterFamily, headingFont);

    root.style.setProperty("--font-heading", headingFont);
    root.style.setProperty("--font-body", bodyFont);
    root.style.setProperty("--font-craft", craftFont);
    root.style.setProperty("--font-giant-footer", footerFont);

    // Injeção de Fonte Personalizada por Upload (@font-face)
    const customFontName = sanitizeFontFamily(d.customFontName, "");
    const customFontDataUrl = sanitizeFontDataUrl(d.customFontDataUrl);
    if (customFontName && customFontDataUrl) {
      let fontStyleEl = document.getElementById("custom-uploaded-font-style");
      if (!fontStyleEl) {
        fontStyleEl = document.createElement("style");
        fontStyleEl.id = "custom-uploaded-font-style";
        document.head.appendChild(fontStyleEl);
      }
      fontStyleEl.textContent = `
        @font-face {
          font-family: '${customFontName}';
          src: url('${customFontDataUrl}') format('woff2');
          font-weight: normal;
          font-style: normal;
          font-display: swap;
        }
      `;
    } else {
      document.getElementById("custom-uploaded-font-style")?.remove();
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
      saveError,
      clearSaveError,
      lastSaveSource,
      traffic,
      trafficStatus,
      trafficError,
      refreshTraffic,
      leadsStatus,
      refreshLeads,
      removeLead,
    }),
    [
      content, update, patchSite, saveProject, deleteProject, saveTestimonial,
      deleteTestimonial, addLead, addMedia, removeMedia, track, resetAll,
      exportJson, importJson, authed, login, setPassword, logout, savedAt,
      hasUnsavedChanges, isSaving, saveToBackend, saveError, clearSaveError,
      lastSaveSource, traffic, trafficStatus, trafficError, refreshTraffic,
      leadsStatus, refreshLeads, removeLead,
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
