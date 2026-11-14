import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Suspense, lazy, useEffect, useLayoutEffect, type ReactNode } from "react";
import {
  BrowserRouter,
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { ADMIN_BASE_PATH, isAdminPath } from "@/admin/routes";
import { ContentProvider, useCms } from "@/admin/store";
import { BackToTop } from "@/components/BackToTop";
import { Cursor } from "@/components/Cursor";
import { Nav } from "@/components/Nav";
import { Preloader } from "@/components/Preloader";
import { QuickContactWidget } from "@/components/QuickContactWidget";
import { ScrollProgress } from "@/components/ScrollProgress";
import { SmoothScroll } from "@/components/SmoothScroll";
import { AppProvider, useApp } from "@/lib/app-context";
import { CurrencyProvider } from "@/lib/currency";
import { ToastProvider } from "@/components/Toast";
import { Seo, SITE_URL, DEFAULT_IMAGE } from "@/components/Seo";
import { easeExpo } from "@/lib/motion";
import { Home } from "@/pages/Home";

/** Rotas secundárias só carregam quando são visitadas. */
const CaseStudy = lazy(() => import("@/pages/CaseStudy").then((m) => ({ default: m.CaseStudy })));
const Privacy = lazy(() => import("@/pages/Privacy").then((m) => ({ default: m.Privacy })));

/** O painel só é carregado quando alguém navega para /adminchelton. */
const AdminApp = lazy(() => import("@/admin/AdminApp"));

const Router =
  typeof window !== "undefined" && /^https?:$/.test(window.location.protocol)
    ? BrowserRouter
    : HashRouter;

/* ------------------------------------------------------------------ */
/* Sincroniza <head> e analytics com o conteúdo do CMS                  */
/* ------------------------------------------------------------------ */
function HeadSync() {
  const { content, track } = useCms();
  const location = useLocation();
  const projectSlug = location.pathname.startsWith("/work/")
    ? location.pathname.replace(/^\/work\//, "").split("/")[0]
    : "";
  const project = content.projects.find((item) => item.slug === projectSlug);
  const seo = project
    ? {
        title: `${project.title} — ${content.site.name}`,
        description: project.summary,
        keywords: `${project.category}, ${project.meta.stack.join(", ")}`,
        ogImage: project.cover.src,
      }
    : content.seo[0];

  const path = location.pathname === "/" ? "/" : location.pathname;
  const image = seo.ogImage?.startsWith("http") ? seo.ogImage : DEFAULT_IMAGE;
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: content.site.name,
    jobTitle: "UI/UX Designer",
    description: "Designer UI/UX especializado em websites, produtos digitais e experiências digitais de alta fidelidade.",
    url: SITE_URL,
    email: `mailto:${content.site.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Coimbra", addressCountry: "PT" },
    sameAs: ["https://www.linkedin.com/in/chelton-mahoze", "https://github.com/cheltonmahoze", "https://instagram.com/chelton__m"],
  };
  const schemas = project
    ? [
        person,
        {
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: project.title,
          description: project.summary,
          url: `${SITE_URL}/work/${project.slug}`,
          image,
          dateCreated: project.year,
          creator: { "@type": "Person", name: content.site.name, url: SITE_URL },
          keywords: project.meta.stack.join(", "),
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Início", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: "Trabalho", item: `${SITE_URL}/#work` },
            { "@type": "ListItem", position: 3, name: project.title, item: `${SITE_URL}/work/${project.slug}` },
          ],
        },
      ]
    : [person];

  /* Uma visualização por navegação, exceto no painel */
  useEffect(() => {
    if (isAdminPath(location.pathname)) return;
    track("pageview", undefined, location.pathname);
    if (location.pathname.startsWith("/work/")) {
      track("project_view", location.pathname.replace("/work/", ""));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return (
    <Seo
      title={seo.title || content.site.name}
      description={seo.description}
      keywords={seo.keywords}
      path={path}
      image={image}
      type={project ? "article" : "website"}
      jsonLd={schemas}
    />
  );
}

/* ------------------------------------------------------------------ */
function Page({ children }: { children: ReactNode }) {
  const { scrollTo } = useApp();
  const { content } = useCms();
  useLayoutEffect(() => {
    scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
  }, [scrollTo]);

  if (!content.design.pageTransitions) return <div>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.5, ease: easeExpo }}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
function Maintenance() {
  const { content } = useCms();
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <span className="eyebrow text-muted">{content.site.name}</span>
      <h1 className="display-md text-[clamp(32px,6vw,72px)]">Voltamos já.</h1>
      <p className="body-lg max-w-[40ch] text-muted">
        O portfólio está a receber uma atualização. Entretanto, podes falar comigo em{" "}
        <a href={`mailto:${content.site.email}`} className="u-line text-fg">
          {content.site.email}
        </a>
        .
      </p>
    </main>
  );
}

/* ------------------------------------------------------------------ */
function PublicSite() {
  const { content } = useCms();
  const location = useLocation();

  /* Pré-carrega o estudo de caso assim que o visitante aponta para um
     projeto — a navegação fica instantânea sem pesar no arranque. */
  useEffect(() => {
    const prefetch = () => {
      void import("@/pages/CaseStudy");
    };
    const onIntent = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('a[href^="/work/"]')) prefetch();
    };
    document.addEventListener("pointerover", onIntent, { passive: true });
    document.addEventListener("focusin", onIntent);
    return () => {
      document.removeEventListener("pointerover", onIntent);
      document.removeEventListener("focusin", onIntent);
    };
  }, []);

  if (content.site.status === "maintenance") return <Maintenance />;

  return (
    <>
      <SmoothScroll />
      <Preloader />
      <ScrollProgress />
      <Nav />
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route
            path="/"
            element={
              <Page>
                <Home />
              </Page>
            }
          />
          <Route
            path="/work/:slug"
            element={
              <Page>
                <Suspense fallback={<div className="min-h-[80svh]" />}>
                  <CaseStudy />
                </Suspense>
              </Page>
            }
          />
          <Route
            path="/privacy"
            element={
              <Page>
                <Suspense fallback={<div className="min-h-[80svh]" />}>
                  <Privacy />
                </Suspense>
              </Page>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
      {content.design.cursorEffects && <Cursor />}
      <QuickContactWidget />
      <BackToTop />
    </>
  );
}

/* ------------------------------------------------------------------ */
function Shell() {
  const { content } = useCms();
  const location = useLocation();
  const isAdmin = isAdminPath(location.pathname);

  /* Hand over from the static boot curtain to the React one without a flash. */
  useLayoutEffect(() => {
    document.getElementById("boot")?.remove();
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow, noarchive";
    document.head.appendChild(robots);
    return () => robots.remove();
  }, [isAdmin]);

  return (
    <MotionConfig reducedMotion={content.design.animations ? "user" : "always"}>
      <HeadSync />
      {isAdmin ? (
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center bg-zinc-950">
              <span className="text-[13px] uppercase tracking-[0.2em] text-zinc-500">
                A carregar painel…
              </span>
            </div>
          }
        >
          <Routes>
            <Route path={`${ADMIN_BASE_PATH}/*`} element={<AdminApp />} />
          </Routes>
        </Suspense>
      ) : (
        <>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-bg"
          >
            {content.site.ui.skip}
          </a>
          <PublicSite />
        </>
      )}
    </MotionConfig>
  );
}

export default function App() {
  return (
    <Router>
      <ContentProvider>
        <CurrencyProvider>
          <ToastProvider>
            <AppProvider>
              <Shell />
            </AppProvider>
          </ToastProvider>
        </CurrencyProvider>
      </ContentProvider>
    </Router>
  );
}
