import {
  BarChart3,
  Briefcase,
  Compass,
  DollarSign,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lock,
  Menu,
  MessageSquareQuote,
  Navigation,
  Palette,
  Search,
  Settings,
  Sparkles,
  User,
  X,
  Save,
  Check,
  Loader2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { cn } from "@/utils/cn";
import { Home } from "@/pages/Home";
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
import { useCms } from "./store";
import { Btn } from "./ui";

/* ------------------------------------------------------------------ */
/* Login                                                               */
/* ------------------------------------------------------------------ */
function Login() {
  const { login, setPassword, hasPassword, content } = useCms();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    if (!hasPassword) {
      if (pw.length < 4) {
        setErr("Usa pelo menos 4 caracteres.");
        setBusy(false);
        return;
      }
      await setPassword(pw);
    } else if (!(await login(pw))) {
      setErr("Palavra-passe incorreta.");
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

        <div className="mt-6">
          <input
            type="password"
            value={pw}
            autoFocus
            onChange={(e) => setPw(e.target.value)}
            placeholder="••••••••"
            aria-label="Palavra-passe"
            className="w-full rounded-lg border border-white/15 bg-white/5 px-3.5 py-3 text-[15px] text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-white/40"
          />
        </div>

        {err && <p className="mt-3 text-[13px] text-red-400">{err}</p>}

        <button
          type="submit"
          disabled={busy || !pw}
          className="mt-5 h-11 w-full rounded-lg bg-white text-[14px] font-medium text-zinc-900 transition-all hover:bg-zinc-100 active:scale-[0.98] disabled:opacity-40"
        >
          {hasPassword ? "Entrar" : "Criar palavra-passe"}
        </button>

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
  return (
    <motion.aside
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: "min(46vw, 620px)", opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 32 }}
      className="relative hidden shrink-0 overflow-hidden border-l border-zinc-200 bg-zinc-100 xl:block"
    >
      <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-2.5">
        <span className="text-[12px] font-medium uppercase tracking-[0.1em] text-zinc-500">
          Pré-visualização ao vivo
        </span>
        <Btn variant="ghost" size="sm" onClick={onClose} aria-label="Fechar pré-visualização">
          <X size={15} />
        </Btn>
      </header>
      <div className="h-[calc(100%-45px)] overflow-y-auto overscroll-contain">
        <div
          className="origin-top-left pointer-events-none select-none"
          style={{ width: "200%", transform: "scale(0.5)", height: "200%" }}
          aria-hidden
        >
          <Home />
        </div>
      </div>
    </motion.aside>
  );
}

/* ------------------------------------------------------------------ */
/* Header do Admin com Botão Real de Salvar                           */
/* ------------------------------------------------------------------ */
function AdminHeaderBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { hasUnsavedChanges, isSaving, saveToBackend } = useCms();
  const [justSaved, setJustSaved] = useState(false);

  const handleSave = async () => {
    const ok = await saveToBackend();
    if (ok) {
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 3500);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saveToBackend]);

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-md lg:px-6">
      <div className="flex items-center gap-3">
        <Btn variant="ghost" size="sm" onClick={onOpenMenu} className="lg:hidden" aria-label="Abrir menu">
          <Menu size={18} />
        </Btn>
        <div className="flex items-center gap-2">
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[13px] font-semibold text-zinc-800">Backend Real Conectado</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className={cn(
            "flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold transition-all shadow-sm active:scale-95",
            hasUnsavedChanges
              ? "bg-emerald-600 text-white hover:bg-emerald-500 ring-2 ring-emerald-500/30 animate-pulse"
              : justSaved
              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
              : "bg-zinc-900 text-white hover:bg-zinc-800"
          )}
        >
          {isSaving ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              <span>A Salvar no Backend...</span>
            </>
          ) : justSaved ? (
            <>
              <Check size={15} className="text-emerald-700" />
              <span>Salvo no Backend Real!</span>
            </>
          ) : hasUnsavedChanges ? (
            <>
              <Save size={15} />
              <span>Salvar Alterações (Ctrl+S)</span>
            </>
          ) : (
            <>
              <Check size={15} className="text-emerald-400" />
              <span>Salvar Alterações</span>
            </>
          )}
        </button>
      </div>
    </header>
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

  useEffect(() => {
    document.title = "Painel — Chelton Mahoze";
    setReady(true);
  }, [setReady]);

  useEffect(() => setMenu(false), [location.pathname]);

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
              className="absolute inset-y-0 left-0 w-[268px]"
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
        <AdminHeaderBar onOpenMenu={() => setMenu(true)} />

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
