import {
  AlertCircle,
  BarChart3,
  Briefcase,
  Check,
  Compass,
  DollarSign,
  ExternalLink,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  Menu,
  MessageSquareQuote,
  Monitor,
  Navigation,
  Palette,
  RefreshCw,
  Save,
  Search,
  Settings,
  Smartphone,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { cn } from "@/utils/cn";
import { SITE_URL } from "@/components/Seo";
import { useFocusTrap } from "@/lib/hooks";
import { DashboardPanel } from "./panels/DashboardPanel";
import { LeadsPanel } from "./panels/LeadsPanel";
import { MediaPanel } from "./panels/MediaPanel";
import { ProjectsPanel } from "./panels/ProjectsPanel";
import {
  AboutPanel,
  DesignPanel,
  ExperiencePanel,
  HomepagePanel,
  NavigationPanel,
  PricingPanel,
  SeoPanel,
  ServicesPanel,
  TestimonialsPanel,
} from "./panels/SitePanel";
import { SettingsPanel } from "./panels/SettingsPanel";
import { useApp } from "@/lib/app-context";
import { ADMIN_BASE_PATH } from "./routes";
import { loginLockRemainingMs, MIN_PASSWORD_LENGTH } from "./storage";
import { PUBLISH_KEY_STORAGE, useCms } from "./store";
import { Btn } from "./ui";

/* ------------------------------------------------------------------ */
/* Login                                                               */
/* ------------------------------------------------------------------ */
function Login() {
  const { login, setPassword, hasPassword, content } = useCms();
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  /* Reposição: a chave ADMIN_API_KEY é validada no servidor e trocada por um
     token de uso único. Só depois é possível definir uma nova palavra-passe. */
  const [resetOpen, setResetOpen] = useState(false);
  const [resetKey, setResetKey] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [resetExp, setResetExp] = useState(0);
  const [newPw, setNewPw] = useState("");
  const [newPw2, setNewPw2] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [resetErr, setResetErr] = useState("");

  const closeReset = () => {
    setResetOpen(false);
    setResetKey("");
    setResetToken("");
    setResetExp(0);
    setNewPw("");
    setNewPw2("");
    setResetErr("");
  };

  const requestReset = async () => {
    setResetBusy(true);
    setResetErr("");
    try {
      const res = await fetch("/api/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Key": resetKey.trim() },
        body: JSON.stringify({}),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; token?: string; expiresAt?: number; error?: string }
        | null;
      if (!res.ok || !data?.ok || typeof data.token !== "string") {
        throw new Error(data?.error || "Não foi possível autorizar a reposição.");
      }
      setResetToken(data.token);
      setResetExp(typeof data.expiresAt === "number" ? data.expiresAt : 0);
      try {
        sessionStorage.setItem(PUBLISH_KEY_STORAGE, resetKey.trim());
      } catch {
        /* sem sessionStorage a chave terá de ser inserida em Definições */
      }
    } catch (error) {
      setResetErr(
        error instanceof Error && error.message !== "Failed to fetch"
          ? error.message
          : "Sem ligação ao servidor.",
      );
    } finally {
      setResetBusy(false);
    }
  };

  const confirmReset = async () => {
    if (newPw.length < MIN_PASSWORD_LENGTH) {
      setResetErr(`Usa pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }
    if (newPw !== newPw2) {
      setResetErr("As palavras-passe não coincidem.");
      return;
    }
    setResetBusy(true);
    setResetErr("");
    try {
      const res = await fetch("/api/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetToken }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Token inválido ou expirado.");
      }
      await setPassword(newPw);
      closeReset();
    } catch (error) {
      setResetErr(
        error instanceof Error && error.message !== "Failed to fetch"
          ? error.message
          : "Sem ligação ao servidor.",
      );
    } finally {
      setResetBusy(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const locked = loginLockRemainingMs();
    if (locked > 0) {
      setErr(`Demasiadas tentativas. Tenta novamente em ${Math.ceil(locked / 1000)}s.`);
      setBusy(false);
      return;
    }
    if (!hasPassword) {
      if (pw.length < MIN_PASSWORD_LENGTH) {
        setErr(`Usa pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`);
        setBusy(false);
        return;
      }
      try {
        await setPassword(pw);
      } catch (error) {
        setErr(error instanceof Error ? error.message : "Não foi possível definir a palavra-passe.");
      }
    } else if (!(await login(pw))) {
      const remaining = loginLockRemainingMs();
      setErr(
        remaining > 0
          ? `Demasiadas tentativas. Tenta novamente em ${Math.ceil(remaining / 1000)}s.`
          : "Palavra-passe incorreta.",
      );
    }
    setBusy(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900 p-7"
      >
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-zinc-900">
          <Lock size={18} />
        </span>
        <h1 className="mt-5 text-[20px] font-semibold tracking-[-0.02em] text-white">
          {hasPassword ? "Painel privado" : "Definir palavra-passe"}
        </h1>
        <p className="mt-1 text-[13px] text-zinc-400">
          {hasPassword
            ? `${content.site.name} — área de administração.`
            : "Primeiro acesso: escolhe uma palavra-passe para proteger o painel."}
        </p>

        <div className="relative mt-6">
          <input
            type={show ? "text" : "password"}
            value={pw}
            autoFocus
            autoComplete={hasPassword ? "current-password" : "new-password"}
            onChange={(e) => setPw(e.target.value)}
            placeholder="••••••••"
            aria-label="Palavra-passe"
            aria-invalid={Boolean(err)}
            aria-describedby={err ? "login-error" : undefined}
            className="w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-3 pr-11 text-[15px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-white/40"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        {err && (
          <p id="login-error" role="alert" className="mt-3 text-[13px] text-red-400">
            {err}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !pw}
          className="mt-5 h-11 w-full rounded-lg bg-white text-[14px] font-medium text-zinc-900 transition-all hover:bg-zinc-100 active:scale-[0.98] disabled:opacity-40"
        >
          {hasPassword ? "Entrar" : "Criar palavra-passe"}
        </button>

        {hasPassword && !resetOpen && (
          <div className="mt-4 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => {
                setResetOpen(true);
                setResetErr("");
              }}
              className="flex w-full items-center justify-center gap-2 text-[12.5px] text-zinc-400 transition-colors hover:text-white"
            >
              <KeyRound size={13} /> Repor palavra-passe
            </button>
            <p className="mt-2 text-center text-[11.5px] leading-relaxed text-zinc-500">
              Esta palavra-passe protege este dispositivo e as alterações locais. A barreira
              real de publicação é a chave <span className="text-zinc-400">ADMIN_API_KEY</span>.
            </p>
          </div>
        )}

        {hasPassword && resetOpen && (
          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-[13px] font-medium text-white">
                <KeyRound size={14} /> Repor palavra-passe
              </p>
              <button
                type="button"
                onClick={closeReset}
                aria-label="Cancelar reposição de palavra-passe"
                className="rounded p-1 text-zinc-500 transition-colors hover:text-white"
              >
                <X size={14} />
              </button>
            </div>

            {!resetToken ? (
              <>
                <p className="mt-1 text-[11.5px] leading-relaxed text-zinc-400">
                  Confirma que tens a chave de publicação. O servidor valida-a e devolve um
                  token de uso único, válido 10 minutos.
                </p>
                <label
                  htmlFor="reset-key"
                  className="mt-3 block text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500"
                >
                  Chave ADMIN_API_KEY
                </label>
                <input
                  id="reset-key"
                  type="password"
                  value={resetKey}
                  autoComplete="off"
                  onChange={(e) => setResetKey(e.target.value.trim())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void requestReset();
                    }
                  }}
                  placeholder="••••••••••••••••••••••••"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-[14px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-white/40"
                />
                <button
                  type="button"
                  onClick={() => void requestReset()}
                  disabled={resetBusy || resetKey.trim().length < 32}
                  className="mt-3 h-10 w-full rounded-lg bg-white text-[13px] font-medium text-zinc-900 transition-all hover:bg-zinc-100 active:scale-[0.98] disabled:opacity-40"
                >
                  {resetBusy ? "A validar…" : "Autorizar reposição"}
                </button>
              </>
            ) : (
              <>
                <p className="mt-1 text-[11.5px] leading-relaxed text-zinc-400">
                  Autorizado. Define a nova palavra-passe deste dispositivo.
                </p>
                <label
                  htmlFor="reset-new"
                  className="mt-3 block text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500"
                >
                  Nova palavra-passe
                </label>
                <input
                  id="reset-new"
                  type="password"
                  value={newPw}
                  autoComplete="new-password"
                  onChange={(e) => setNewPw(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-[14px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-white/40"
                />
                <label
                  htmlFor="reset-new-2"
                  className="mt-3 block text-[11px] font-medium uppercase tracking-[0.08em] text-zinc-500"
                >
                  Repetir palavra-passe
                </label>
                <input
                  id="reset-new-2"
                  type="password"
                  value={newPw2}
                  autoComplete="new-password"
                  onChange={(e) => setNewPw2(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void confirmReset();
                    }
                  }}
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-[14px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-white/40"
                />
                <button
                  type="button"
                  onClick={() => void confirmReset()}
                  disabled={resetBusy || !newPw || !newPw2}
                  className="mt-3 h-10 w-full rounded-lg bg-white text-[13px] font-medium text-zinc-900 transition-all hover:bg-zinc-100 active:scale-[0.98] disabled:opacity-40"
                >
                  {resetBusy ? "A guardar…" : "Guardar nova palavra-passe"}
                </button>
                {resetExp > 0 && (
                  <p className="mt-2 text-[11px] text-zinc-500">
                    Token válido até{" "}
                    {new Intl.DateTimeFormat("pt-PT", {
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(resetExp)}
                    .
                  </p>
                )}
              </>
            )}

            {resetErr && (
              <p role="alert" className="mt-3 text-[12.5px] text-red-400">
                {resetErr}
              </p>
            )}
          </div>
        )}

        <Link
          to="/"
          className="mt-4 block text-center text-[13px] text-zinc-500 transition-colors hover:text-zinc-300"
        >
          ← Voltar ao site
        </Link>
      </motion.form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Navegação lateral                                                   */
/* ------------------------------------------------------------------ */
const GROUPS = [
  {
    label: "",
    items: [{ to: ADMIN_BASE_PATH, end: true, icon: LayoutDashboard, label: "Visão geral" }],
  },
  {
    label: "Conteúdo",
    items: [
      { to: `${ADMIN_BASE_PATH}/projects`, icon: Briefcase, label: "Projetos" },
      { to: `${ADMIN_BASE_PATH}/services`, icon: Sparkles, label: "Serviços" },
      { to: `${ADMIN_BASE_PATH}/pricing`, icon: DollarSign, label: "Pricing" },
      { to: `${ADMIN_BASE_PATH}/testimonials`, icon: MessageSquareQuote, label: "Testemunhos" },
      { to: `${ADMIN_BASE_PATH}/about`, icon: User, label: "Sobre mim" },
      { to: `${ADMIN_BASE_PATH}/experience`, icon: BarChart3, label: "Experiência" },
    ],
  },
  {
    label: "Media",
    items: [{ to: `${ADMIN_BASE_PATH}/media`, icon: ImageIcon, label: "Biblioteca" }],
  },
  {
    label: "Leads",
    items: [{ to: `${ADMIN_BASE_PATH}/leads`, icon: Inbox, label: "Contactos" }],
  },
  {
    label: "Website",
    items: [
      { to: `${ADMIN_BASE_PATH}/homepage`, icon: Compass, label: "Homepage" },
      { to: `${ADMIN_BASE_PATH}/navigation`, icon: Navigation, label: "Navegação" },
      { to: `${ADMIN_BASE_PATH}/seo`, icon: Search, label: "SEO" },
      { to: `${ADMIN_BASE_PATH}/design`, icon: Palette, label: "Design system" },
    ],
  },
  {
    label: "",
    items: [{ to: `${ADMIN_BASE_PATH}/settings`, icon: Settings, label: "Definições" }],
  },
] as const;

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { content, logout } = useCms();
  const newLeads = content.leads.filter((l) => !l.read).length;

  return (
    <div className="flex h-full flex-col bg-zinc-950 text-zinc-300">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[13px] font-bold text-zinc-900">
          CM
        </span>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-white">{content.site.name}</p>
          <p className="truncate text-[11px] uppercase tracking-[0.1em] text-zinc-500">Painel</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Navegação do painel">
        {GROUPS.map((g, gi) => (
          <div key={gi} className="mb-4">
            {g.label && (
              <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">
                {g.label}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {g.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={"end" in item ? item.end : false}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] transition-colors",
                        isActive ? "text-white" : "text-zinc-400 hover:bg-white/5 hover:text-white",
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="admin-active"
                            className="absolute inset-0 -z-10 rounded-lg bg-white/10"
                            transition={{ type: "spring", stiffness: 400, damping: 34 }}
                          />
                        )}
                        <item.icon size={16} className="shrink-0" />
                        <span className="flex-1">{item.label}</span>
                        {item.to === `${ADMIN_BASE_PATH}/leads` && newLeads > 0 && (
                          <span className="rounded-full bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            {newLeads}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          to="/"
          className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <Compass size={16} /> Ver o site
        </Link>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <Lock size={16} /> Terminar sessão
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pré-visualização ao vivo — o site real, em contexto partilhado        */
/* ------------------------------------------------------------------ */
function LivePreview({ onClose }: { onClose: () => void }) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <motion.aside
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: device === "desktop" ? "min(52vw, 720px)" : "420px", opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 32 }}
      className="relative hidden shrink-0 overflow-hidden border-l border-zinc-200 bg-zinc-900 xl:flex xl:flex-col"
      aria-label="Pré-visualização do site"
    >
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 py-2.5 text-white">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium uppercase tracking-[0.1em] text-zinc-400">
            Pré-visualização
          </span>
          <div className="flex items-center rounded-lg bg-zinc-800 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setDevice("desktop")}
              aria-label="Pré-visualizar em desktop"
              aria-pressed={device === "desktop"}
              className={cn(
                "inline-flex items-center gap-1 rounded px-2 py-1 transition-colors",
                device === "desktop" ? "bg-zinc-700 font-semibold text-white" : "text-zinc-400 hover:text-white"
              )}
            >
              <Monitor size={12} /> <span className="hidden 2xl:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice("mobile")}
              aria-label="Pré-visualizar em mobile"
              aria-pressed={device === "mobile"}
              className={cn(
                "inline-flex items-center gap-1 rounded px-2 py-1 transition-colors",
                device === "mobile" ? "bg-zinc-700 font-semibold text-white" : "text-zinc-400 hover:text-white"
              )}
            >
              <Smartphone size={12} /> <span className="hidden 2xl:inline">Mobile</span>
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setRefreshKey((k) => k + 1)}
            className="rounded-md p-2 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
            title="Recarregar pré-visualização"
            aria-label="Recarregar pré-visualização"
          >
            <RefreshCw size={14} />
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-[12px] text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
            title="Abrir o site numa nova aba"
          >
            <span className="hidden 2xl:inline">Abrir</span>
            <ExternalLink size={13} />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-2 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
            aria-label="Fechar pré-visualização"
          >
            <X size={15} />
          </button>
        </div>
      </header>
      <div className="flex flex-1 flex-col overflow-hidden bg-zinc-900 p-4">
        <div className="flex min-h-0 flex-1 items-center justify-center">
          {device === "mobile" ? (
            <div className="relative h-[680px] w-[375px] overflow-hidden rounded-[40px] border-[10px] border-zinc-800 bg-white shadow-2xl">
              <iframe
                key={refreshKey}
                src="/"
                title="Pré-visualização do site em mobile"
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <div className="h-full w-full overflow-hidden rounded-xl bg-white shadow-xl">
              <iframe
                key={refreshKey}
                src="/"
                title="Pré-visualização do site"
                className="h-full w-full border-0"
              />
            </div>
          )}
        </div>
        <p className="mt-3 shrink-0 text-center text-[11px] text-zinc-500">
          Usa o conteúdo guardado neste navegador. Publica para o tornar global.
        </p>
      </div>
    </motion.aside>
  );
}

/* ------------------------------------------------------------------ */
/* Header do Admin com Botão Real de Salvar                           */
/* ------------------------------------------------------------------ */
function AdminHeaderBar({ onOpenMenu, onTogglePreview }: { onOpenMenu: () => void; onTogglePreview: () => void }) {
  const {
    hasUnsavedChanges,
    isSaving,
    saveToBackend,
    savedAt,
    lastSaveSource,
    saveError,
    clearSaveError,
  } = useCms();
  const [flash, setFlash] = useState<{ tone: "ok"; text: string } | null>(null);
  const timer = useRef<number | null>(null);

  const handleSave = useCallback(async () => {
    const result = await saveToBackend();
    if (result.ok) {
      setFlash({ tone: "ok", text: result.message });
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setFlash(null), 5000);
    }
  }, [saveToBackend]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave]);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const notice = saveError ? { tone: "error" as const, text: saveError } : flash;
  const savedLabel = lastSaveSource === "github" ? "GitHub" : lastSaveSource ? "local" : "";
  const time = savedAt
    ? new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit" }).format(savedAt)
    : "";

  const status = isSaving
    ? "A publicar…"
    : hasUnsavedChanges
      ? "Alterações por publicar"
      : savedAt
        ? "Publicado"
        : "Sincronizado";

  const detail = isSaving
    ? "A enviar para o servidor"
    : hasUnsavedChanges
      ? "Guardado neste navegador"
      : savedAt
        ? [savedLabel, time].filter(Boolean).join(" · ")
        : "Pronto para editar";

  const dismiss = () => {
    clearSaveError();
    setFlash(null);
  };

  return (
    <>
      <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-md lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Btn variant="ghost" size="sm" onClick={onOpenMenu} className="lg:hidden" aria-label="Abrir menu">
            <Menu size={18} />
          </Btn>
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cn(
                "h-2.5 w-2.5 shrink-0 rounded-full",
                isSaving
                  ? "bg-blue-500 animate-pulse"
                  : hasUnsavedChanges
                    ? "bg-amber-500"
                    : "bg-emerald-500",
              )}
            />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[13px] font-semibold text-zinc-800">{status}</p>
              <p className="hidden truncate text-[11px] text-zinc-400 sm:block">{detail}</p>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[12.5px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 md:inline-flex"
          >
            <span>Ver site</span>
            <ExternalLink size={13} />
          </a>

          <button
            type="button"
            onClick={onTogglePreview}
            className="hidden items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[12.5px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 xl:inline-flex"
            aria-label="Alternar pré-visualização do site"
          >
            <Monitor size={14} /> Preview
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            title="Publicar alterações (Ctrl+S)"
            className={cn(
              "flex h-9 items-center gap-2 rounded-lg px-3 text-[13px] font-semibold transition-all shadow-sm active:scale-95 disabled:opacity-70 sm:px-4",
              hasUnsavedChanges
                ? "bg-blue-600 text-white hover:bg-blue-500 ring-2 ring-blue-500/25"
                : flash
                  ? "bg-emerald-600 text-white"
                  : "bg-zinc-900 text-white hover:bg-zinc-800",
            )}
          >
            {isSaving ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span className="hidden sm:inline">A publicar…</span>
                <span className="sm:hidden">…</span>
              </>
            ) : flash ? (
              <>
                <Check size={15} />
                <span className="hidden sm:inline">Publicado</span>
              </>
            ) : hasUnsavedChanges ? (
              <>
                <Save size={15} />
                <span>Publicar</span>
                <kbd className="ml-1 hidden rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-medium lg:inline">
                  Ctrl S
                </kbd>
              </>
            ) : (
              <>
                <Save size={15} />
                <span className="hidden sm:inline">Publicar</span>
              </>
            )}
          </button>
        </div>
      </header>

      <AnimatePresence initial={false}>
        {notice && (
          <motion.div
            key="save-notice"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={cn(
              "sticky top-14 z-30 overflow-hidden border-b",
              notice.tone === "error"
                ? "border-red-200 bg-red-50"
                : "border-emerald-200 bg-emerald-50",
            )}
            role="status"
            aria-live="polite"
          >
            <div
              className={cn(
                "flex items-start gap-2.5 px-4 py-2.5 text-[12.5px] leading-relaxed lg:px-6",
                notice.tone === "error" ? "text-red-800" : "text-emerald-800",
              )}
            >
              {notice.tone === "error" ? (
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
              ) : (
                <Check size={15} className="mt-0.5 shrink-0" />
              )}
              <p className="flex-1">{notice.text}</p>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Fechar aviso"
                className="rounded p-0.5 opacity-60 transition-opacity hover:opacity-100"
              >
                <X size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */
function Shell() {
  const { setReady } = useApp();
  const [menu, setMenu] = useState(false);
  const [preview, setPreview] = useState(false);
  const location = useLocation();
  const drawerRef = useRef<HTMLDivElement>(null);

  useFocusTrap(drawerRef, menu);

  useEffect(() => {
    document.title = "Painel CMS — Chelton Mahoze";
    setReady(true);
  }, [setReady]);

  useEffect(() => setMenu(false), [location.pathname]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-50 text-zinc-900 antialiased">
      <aside className="hidden w-[248px] shrink-0 lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {menu && (
          <motion.div
            className="fixed inset-0 z-[200] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="absolute inset-0 bg-zinc-900/50" onClick={() => setMenu(false)} />
            <motion.div
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Menu do painel"
              tabIndex={-1}
              className="absolute inset-y-0 left-0 w-[268px] outline-none"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <Sidebar onNavigate={() => setMenu(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeaderBar onOpenMenu={() => setMenu(true)} onTogglePreview={() => setPreview((p) => !p)} />

        <div className="flex min-h-0 flex-1">
          <main className="min-w-0 flex-1 overflow-y-auto">
            <Outlet />
          </main>
          <AnimatePresence>{preview && <LivePreview onClose={() => setPreview(false)} />}</AnimatePresence>
        </div>
      </div>

      {!preview && (
        <button
          type="button"
          onClick={() => setPreview(true)}
          className="fixed bottom-5 right-5 z-50 hidden items-center gap-2 rounded-full bg-zinc-900 px-4 py-3 text-[13px] font-medium text-white shadow-lg transition-transform hover:scale-105 active:scale-95 xl:inline-flex"
        >
          <Compass size={15} /> Pré-visualizar
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function AdminApp() {
  const { authed } = useCms();
  if (!authed) return <Login />;

  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<DashboardPanel />} />
        <Route path="projects" element={<ProjectsPanel />} />
        <Route path="services" element={<ServicesPanel />} />
        <Route path="pricing" element={<PricingPanel />} />
        <Route path="testimonials" element={<TestimonialsPanel />} />
        <Route path="about" element={<AboutPanel />} />
        <Route path="experience" element={<ExperiencePanel />} />
        <Route path="media" element={<MediaPanel />} />
        <Route path="leads" element={<LeadsPanel />} />
        <Route path="homepage" element={<HomepagePanel />} />
        <Route path="navigation" element={<NavigationPanel />} />
        <Route path="seo" element={<SeoPanel />} />
        <Route path="design" element={<DesignPanel />} />
        <Route path="settings" element={<SettingsPanel />} />
      </Route>
    </Routes>
  );
}

export default AdminApp;
