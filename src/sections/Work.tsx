import { ArrowRight, ChevronLeft, ChevronRight, Image as ImageIcon } from "lucide-react";
import { motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ProjectVisual } from "@/components/ProjectVisual";
import { Reveal } from "@/components/Reveal";
import { Chars } from "@/components/SplitText";
import { SectionLabel } from "@/components/ui";
import { WorkIndex } from "@/components/WorkIndex";
import { useProjects, useSite, useCms } from "@/admin/store";
import type { CmsProject as Project } from "@/admin/types";
import { useIsMobile } from "@/lib/hooks";
import { springs } from "@/lib/motion";
import { cn } from "@/utils/cn";

const MotionLink = motion.create(Link);

export type WorkLayoutMode = "editorial" | "grid" | "carousel" | "list" | "bento";

/* ------------------------------------------------------------------ */
/* Metadata block                                                     */
/* ------------------------------------------------------------------ */
function Meta({
  project,
  hovered,
  align = "left",
  titleSize = "text-big",
  className,
}: {
  project: Project;
  hovered: boolean;
  align?: "left" | "center";
  titleSize?: string;
  className?: string;
}) {
  const site = useSite();
  const to = `/work/${project.slug}`;
  const center = align === "center";
  return (
    <div className={cn("flex flex-col", center && "items-center text-center", className)}>
      <Reveal>
        <span className="eyebrow text-muted">
          {project.index} — {project.category}
        </span>
      </Reveal>
      <Reveal delay={0.05} className="mt-4 md:mt-5">
        <MotionLink
          to={to}
          data-cursor="view"
          className={cn("display-md block uppercase", titleSize)}
          animate={{ x: hovered && !center ? 10 : 0 }}
          transition={springs.soft}
        >
          {project.title}
        </MotionLink>
      </Reveal>
      <Reveal delay={0.1} className={cn("mt-5 md:mt-7", center && "flex flex-col items-center")}>
        <p className={cn("max-w-[42ch] text-[15px] leading-relaxed text-muted md:text-[16px]")}>
          {project.summary}
        </p>
        {(project.services ?? []).length > 0 && (
          <div className={cn("mt-5 flex flex-wrap gap-1.5", center && "justify-center")}>
            {(project.services ?? []).slice(0, 3).map((service) => (
              <span
                key={service}
                className="eyebrow rounded-full border hairline px-2.5 py-1 text-[9.5px] text-muted"
              >
                {service}
              </span>
            ))}
          </div>
        )}
        <div className={cn("mt-6 flex items-center gap-6", center && "justify-center")}>
          <Link
            to={to}
            data-cursor="link"
            className="group inline-flex min-h-[44px] items-center gap-2 text-[15px] font-medium tracking-[-0.01em]"
          >
            <span className={cn("u-line", hovered && "u-line-active")}>
              {site.ui.viewProject}
            </span>
            <motion.span animate={{ x: hovered ? 4 : 0 }} transition={springs.snappy}>
              <ArrowRight size={16} strokeWidth={1.75} />
            </motion.span>
          </Link>
          <span className="eyebrow text-muted">{project.year}</span>
        </div>
      </Reveal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modo 1: Editorial Asymetric                                        */
/* ------------------------------------------------------------------ */
function WorkItemEditorial({ project, onEnter }: { project: Project; onEnter: (i: number) => void }) {
  const [hovered, setHovered] = useState(false);
  const isMobile = useIsMobile();
  const to = `/work/${project.slug}`;
  const itemRef = useRef<HTMLDivElement>(null);
  const inView = useInView(itemRef, { margin: "-45% 0px -45% 0px" });

  useEffect(() => {
    if (inView) onEnter(Number(project.index) - 1);
  }, [inView, onEnter, project.index]);

  const bind = {
    onHoverStart: () => setHovered(true),
    onHoverEnd: () => setHovered(false),
    onFocus: () => setHovered(true),
    onBlur: () => setHovered(false),
  };

  const visual = (ratio: string, sizes: string, chipPosition?: "bl" | "br" | "tl") => (
    <Link
      to={to}
      data-cursor="view"
      aria-label={`Ver o case study de ${project.title}`}
      className="block rounded-[var(--cms-radius)] overflow-hidden"
    >
      <ProjectVisual
        project={project}
        ratio={isMobile ? "16 / 10" : ratio}
        sizes={sizes}
        hovered={hovered}
        chipPosition={chipPosition}
        objectPosition={project.objectPosition}
      />
    </Link>
  );

  switch (project.layout) {
    case "full":
      return (
        <motion.article ref={itemRef} {...bind} id={`project-${project.slug}`} className="mx-auto max-w-[1400px] scroll-mt-32">
          {visual("21 / 10", "(min-width: 1500px) 1400px, 92vw", "bl")}
          <div className="mt-8 grid gap-8 md:mt-12 md:grid-cols-12">
            <Meta project={project} hovered={hovered} className="md:col-span-7 lg:col-span-6" />
          </div>
        </motion.article>
      );
    case "right":
      return (
        <motion.article
          ref={itemRef}
          {...bind}
          id={`project-${project.slug}`}
          className="mx-auto grid max-w-[1400px] scroll-mt-32 items-end gap-10 md:grid-cols-12 md:gap-8"
        >
          <div className="order-2 md:order-1 md:col-span-4 md:pb-4">
            <Meta project={project} hovered={hovered} titleSize="text-[clamp(34px,4vw,64px)]" />
          </div>
          <div className="order-1 md:order-2 md:col-span-8 md:col-start-5">
            {visual("4 / 3", "(min-width: 1500px) 930px, 62vw", "br")}
          </div>
        </motion.article>
      );
    case "left":
      return (
        <motion.article
          ref={itemRef}
          {...bind}
          id={`project-${project.slug}`}
          className="mx-auto grid max-w-[1400px] scroll-mt-32 items-start gap-10 md:grid-cols-12 md:gap-8"
        >
          <div className="md:col-span-8 lg:col-span-7">
            {visual("3 / 2", "(min-width: 1500px) 820px, 58vw", "tl")}
          </div>
          <div className="md:col-span-4 md:col-start-9 md:pt-6 lg:col-span-4 lg:col-start-9">
            <Meta project={project} hovered={hovered} titleSize="text-[clamp(34px,4vw,64px)]" />
          </div>
        </motion.article>
      );
    case "center":
    default:
      return (
        <motion.article ref={itemRef} {...bind} id={`project-${project.slug}`} className="mx-auto flex max-w-[1400px] scroll-mt-32 flex-col items-center">
          <div className="w-full md:w-[min(880px,66vw)]">
            {visual("16 / 10", "(min-width: 1230px) 880px, 66vw", "bl")}
          </div>
          <Meta
            project={project}
            hovered={hovered}
            align="center"
            className="mt-8 md:mt-12"
            titleSize="text-[clamp(40px,6vw,96px)]"
          />
        </motion.article>
      );
  }
}

/* ------------------------------------------------------------------ */
/* Modo 2: Quadrados / Product Cards Grid                            */
/* ------------------------------------------------------------------ */
function WorkGrid({ projects }: { projects: Project[] }) {
  return (
    <div className="mx-auto max-w-[1400px] grid gap-8 sm:grid-cols-2 lg:grid-cols-2">
      {projects.map((p) => (
        <motion.div
          key={p.slug}
          whileHover={{ y: -6 }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
          className="group flex flex-col justify-between rounded-3xl border hairline bg-fg/[0.02] p-5 md:p-6 transition-colors hover:border-fg/30 hover:bg-fg/[0.04]"
        >
          <Link to={`/work/${p.slug}`} data-cursor="view" className="block overflow-hidden rounded-2xl">
            <ProjectVisual project={p} ratio="4 / 3" sizes="(min-width: 768px) 45vw, 90vw" />
          </Link>
          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <span className="eyebrow text-muted">{p.index} — {p.category}</span>
              <h3 className="display-md mt-2 text-[clamp(24px,2.5vw,36px)] uppercase">
                <Link to={`/work/${p.slug}`} data-cursor="view" className="u-line">
                  {p.title}
                </Link>
              </h3>
              <p className="mt-2 text-[14px] text-muted line-clamp-2 max-w-[38ch]">{p.summary}</p>
            </div>
            <Link
              to={`/work/${p.slug}`}
              aria-label={`Ver ${p.title}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border hairline transition-all group-hover:bg-fg group-hover:text-bg"
            >
              <ArrowRight size={18} />
            </Link>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modo 3: Carrossel 3D Horizontal                                    */
/* ------------------------------------------------------------------ */
function WorkCarousel({ projects }: { projects: Project[] }) {
  const containerRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: "left" | "right") => {
    if (!containerRef.current) return;
    const amount = containerRef.current.clientWidth * 0.75;
    containerRef.current.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
  };

  return (
    <div className="relative mx-auto max-w-[1400px]">
      {/* Botões de navegação */}
      <div className="mb-6 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => scroll("left")}
          data-cursor="link"
          className="flex h-11 w-11 items-center justify-center rounded-full border hairline transition-colors hover:bg-fg hover:text-bg"
          aria-label="Anterior"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          onClick={() => scroll("right")}
          data-cursor="link"
          className="flex h-11 w-11 items-center justify-center rounded-full border hairline transition-colors hover:bg-fg hover:text-bg"
          aria-label="Seguinte"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div
        ref={containerRef}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-8 scrollbar-none"
      >
        {projects.map((p) => (
          <div
            key={p.slug}
            className="w-[85vw] max-w-[560px] shrink-0 snap-center rounded-3xl border hairline bg-fg/[0.02] p-5 md:p-6"
          >
            <Link to={`/work/${p.slug}`} data-cursor="view" className="block overflow-hidden rounded-2xl">
              <ProjectVisual project={p} ratio="16 / 10" sizes="560px" />
            </Link>
            <div className="mt-5">
              <span className="eyebrow text-muted">{p.index} — {p.category}</span>
              <h3 className="display-md mt-2 text-[28px] uppercase">{p.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-muted line-clamp-2">{p.summary}</p>
              <div className="mt-5 flex items-center justify-between">
                <Link to={`/work/${p.slug}`} className="u-line text-[14px] font-medium">
                  Ver Case Study
                </Link>
                <span className="eyebrow text-muted">{p.year}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modo 4: Fileira / Lista Minimalista (Com / Sem Imagem)               */
/* ------------------------------------------------------------------ */
function WorkList({ projects }: { projects: Project[] }) {
  const [showImages, setShowImages] = useState(true);

  return (
    <div className="mx-auto max-w-[1400px]">
      {/* Interruptor com / sem imagem */}
      <div className="mb-8 flex items-center justify-between border-b hairline pb-4">
        <span className="eyebrow text-muted">Vista em Lista</span>
        <button
          type="button"
          onClick={() => setShowImages(!showImages)}
          data-cursor="link"
          className="inline-flex items-center gap-2 rounded-full border hairline px-4 py-1.5 text-[13px] font-medium transition-colors hover:bg-fg hover:text-bg"
        >
          <ImageIcon size={14} />
          <span>{showImages ? "Ocultar Imagens" : "Mostrar Imagens"}</span>
        </button>
      </div>

      <div className="flex flex-col border-t hairline">
        {projects.map((p) => (
          <Link
            key={p.slug}
            to={`/work/${p.slug}`}
            data-cursor="view"
            className="group relative flex flex-col justify-between gap-4 border-b hairline py-6 md:flex-row md:items-center md:py-8"
          >
            <div className="flex items-baseline gap-6">
              <span className="eyebrow text-muted">{p.index}</span>
              <div>
                <h3 className="display-md text-[clamp(24px,3vw,44px)] uppercase group-hover:text-accent transition-colors">
                  {p.title}
                </h3>
                <p className="text-[13px] text-muted">{p.category}</p>
              </div>
            </div>

            {/* Imagem Thumbnail Opcional */}
            {showImages && (
              <div className="w-full md:w-[220px] shrink-0 overflow-hidden rounded-xl">
                <ProjectVisual project={p} ratio="16 / 10" sizes="220px" chip={false} />
              </div>
            )}

            <div className="flex items-center gap-6">
              <span className="eyebrow text-muted">{p.year}</span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full border hairline transition-all group-hover:bg-fg group-hover:text-bg">
                <ArrowRight size={16} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modo 5: Bento Grid Assimétrico                                     */
/* ------------------------------------------------------------------ */
function WorkBento({ projects }: { projects: Project[] }) {
  return (
    <div className="mx-auto max-w-[1400px] grid gap-6 md:grid-cols-12">
      {projects.map((p, idx) => {
        // Alternar col-span para visual Bento dinâmico
        const isWide = idx % 3 === 0;
        const colClass = isWide ? "md:col-span-8" : "md:col-span-4";
        return (
          <motion.div
            key={p.slug}
            whileHover={{ y: -6 }}
            transition={{ type: "spring", stiffness: 300, damping: 24 }}
            className={cn(
              "group flex flex-col justify-between rounded-3xl border hairline bg-fg/[0.02] p-6 transition-all hover:border-fg/30 hover:bg-fg/[0.04]",
              colClass
            )}
          >
            <Link to={`/work/${p.slug}`} data-cursor="view" className="block overflow-hidden rounded-2xl">
              <ProjectVisual project={p} ratio={isWide ? "21 / 10" : "4 / 3"} sizes={isWide ? "800px" : "400px"} />
            </Link>
            <div className="mt-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="eyebrow text-muted">{p.index} — {p.category}</span>
                  <span className="eyebrow rounded-full bg-fg/10 px-2.5 py-0.5 text-[11px]">{p.year}</span>
                </div>
                <h3 className="display-md mt-2 text-[clamp(22px,2.5vw,34px)] uppercase">
                  <Link to={`/work/${p.slug}`} data-cursor="view" className="u-line">
                    {p.title}
                  </Link>
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted line-clamp-2">{p.summary}</p>
              </div>
              <div className="flex items-center justify-between border-t hairline pt-4">
                <Link to={`/work/${p.slug}`} className="u-line text-[13.5px] font-medium">
                  Explorar Projecto
                </Link>
                <Link
                  to={`/work/${p.slug}`}
                  aria-label={`Ver ${p.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full border hairline transition-all group-hover:bg-fg group-hover:text-bg"
                >
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Componente Principal da Secção Trabalho                            */
/* ------------------------------------------------------------------ */
export function Work() {
  const site = useSite();
  const { content } = useCms();
  const projects = useProjects();
  const [active, setActive] = useState(0);

  // Modo de layout definido estritamente pelo Admin CMS
  const layoutMode: WorkLayoutMode =
    (content.design as any).workLayoutMode || "editorial";

  const goToProject = (slug: string) => {
    document.getElementById(`project-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id="work" aria-labelledby="work-title" className="scroll-mt-16 pb-28 md:pb-44">
      <div className="gutter mx-auto max-w-[1400px]">
        <div className="flex items-center justify-between gap-4">
          <SectionLabel right={`(${String(projects.length).padStart(2, "0")})`}>
            {site.intro.workLabel}
          </SectionLabel>
        </div>

        <h2 id="work-title" className="mt-10 md:mt-14">
          <Chars
            as="span"
            text={site.intro.workTitle}
            stagger={0.014}
            className="display-md block text-huge max-w-[14ch]"
          />
        </h2>

        {layoutMode === "editorial" && projects.length > 1 && (
          <>
            {/* Chapter rail — desktop */}
            <div className="sticky top-[74px] z-30 mt-10 hidden md:mt-14 md:block">
              <div className="rounded-full border hairline bg-bg/85 p-1.5 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.4)] backdrop-blur-xl">
                <div
                  className="flex items-center gap-1 overflow-x-auto scrollbar-none"
                  aria-label="Capítulos do trabalho"
                >
                  {projects.map((p, i) => (
                    <button
                      key={p.slug}
                      type="button"
                      aria-current={active === i ? "true" : undefined}
                      onClick={() => goToProject(p.slug)}
                      data-cursor="link"
                      className={cn(
                        "group flex min-h-[40px] min-w-0 flex-1 items-center gap-2.5 rounded-full px-3.5 text-left transition-colors duration-300 lg:px-4",
                        active === i ? "bg-fg text-bg" : "text-muted hover:bg-fg/[0.05] hover:text-fg",
                      )}
                    >
                      <span className={cn("eyebrow shrink-0 text-[9.5px]", active === i ? "text-bg/55" : "text-muted")}>
                        {p.index}
                      </span>
                      <span className="truncate text-[12.5px] font-medium tracking-[-0.01em]">
                        {p.title}
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          "ml-auto hidden h-px w-5 shrink-0 transition-all duration-500 lg:block",
                          active === i ? "bg-bg/40" : "bg-fg/15 group-hover:w-8 group-hover:bg-fg/40",
                        )}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Chapter indicator — mobile */}
            <div className="mt-8 flex items-center gap-4 md:hidden">
              <span className="eyebrow shrink-0 text-muted">
                {String(active + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
              </span>
              <div className="flex flex-1 items-center gap-1.5">
                {projects.map((p, i) => (
                  <span
                    key={p.slug}
                    className={cn(
                      "h-px flex-1 transition-colors duration-300",
                      i <= active ? "bg-fg" : "bg-fg/15",
                    )}
                  />
                ))}
              </div>
              <span className="max-w-[11ch] truncate text-[12px] font-medium">
                {projects[active]?.title}
              </span>
            </div>
          </>
        )}

        <div className="mt-12 md:mt-20">
          {layoutMode === "editorial" && (
            <div className="relative">
              <div className="mt-8 flex flex-col gap-28 md:gap-52">
                {projects.map((p) => (
                  <WorkItemEditorial key={p.slug} project={p} onEnter={setActive} />
                ))}
              </div>
            </div>
          )}

          {layoutMode === "grid" && <WorkGrid projects={projects} />}

          {layoutMode === "carousel" && <WorkCarousel projects={projects} />}

          {layoutMode === "list" && <WorkList projects={projects} />}

          {layoutMode === "bento" && <WorkBento projects={projects} />}
        </div>
      </div>

      {/* Index — todos os projetos */}
      <div className="gutter mt-32 md:mt-48">
        <div className="mx-auto max-w-[1400px]">
          <SectionLabel right="(Índice)">Todos os projetos</SectionLabel>
          <div className="mt-8 md:mt-12">
            <WorkIndex />
          </div>
        </div>
      </div>
    </section>
  );
}
