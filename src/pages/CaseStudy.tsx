import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { motion, useScroll, useSpring } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { ProjectVisual } from "@/components/ProjectVisual";
import { Reveal } from "@/components/Reveal";
import { Chars } from "@/components/SplitText";
import { PillButton, SectionLabel, TextLink } from "@/components/ui";
import { useNextProject, useProject, useSite } from "@/admin/store";
import type { Block as CmsBlock, CmsProject as Project } from "@/admin/types";
import { useApp } from "@/lib/app-context";
import { useIsMobile } from "@/lib/hooks";
import { safeImageSrc } from "@/lib/safe-url";
import { springs } from "@/lib/motion";
import { useScrollSkew } from "@/lib/scroll-fx";
import { cn } from "@/utils/cn";

/* ------------------------------------------------------------------ */
/* Editorial block: label column + content column                       */
/* ------------------------------------------------------------------ */
function Block({
  id,
  index,
  label,
  children,
  className,
}: {
  id?: string;
  index: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      className={cn("gutter scroll-mt-28 border-t hairline py-16 md:py-28", className)}
    >
      <div className="mx-auto grid max-w-[1400px] gap-8 md:grid-cols-12">
        <Reveal className="md:sticky md:top-28 md:col-span-3 md:self-start">
          <div className="flex items-baseline gap-4">
            <span className="eyebrow text-muted">{index}</span>
            <h2 className="text-[15px] font-medium tracking-[-0.01em]">{label}</h2>
          </div>
        </Reveal>
        <div className="md:col-span-8 md:col-start-5 lg:col-span-7">{children}</div>
      </div>
    </section>
  );
}

function Paragraphs({ items, lead = true }: { items: string[]; lead?: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      {items.map((t, i) => (
        <Reveal key={i} delay={i * 0.06}>
          <p
            className={cn(
              i === 0 && lead
                ? "headline text-[clamp(21px,2vw,32px)] leading-[1.3]"
                : "max-w-[64ch] text-[16px] leading-relaxed text-muted md:text-[18px]",
            )}
          >
            {t}
          </p>
        </Reveal>
      ))}
    </div>
  );
}

function Points({ items }: { items: string[] }) {
  return (
    <ol className="flex flex-col">
      {items.map((t, i) => (
        <Reveal key={i} delay={i * 0.06} as="li" className="grid grid-cols-[3ch_1fr] gap-4 border-t hairline py-5 first:border-t-0 first:pt-0 md:py-6">
          <span className="eyebrow pt-1.5 text-muted">{String(i + 1).padStart(2, "0")}</span>
          <p className="headline text-[clamp(18px,1.5vw,24px)]">{t}</p>
        </Reveal>
      ))}
    </ol>
  );
}

function Caption({ children }: { children: ReactNode }) {
  return <figcaption className="eyebrow mt-3 text-muted">{children}</figcaption>;
}

/* ------------------------------------------------------------------ */
/* CMS blocks — only rendered when the project defines its own story    */
/* ------------------------------------------------------------------ */
function CmsBlockView({ block }: { block: CmsBlock }) {
  const paragraphs = (block.text ?? "").split(/\n{2,}/).filter(Boolean);

  switch (block.type) {
    case "heading":
      return (
        <section
          id={`chapter-${block.id}`}
          aria-label={block.title || "Capítulo"}
          className="gutter scroll-mt-28 border-t hairline py-16 md:py-24"
        >
          <div className="mx-auto max-w-[1400px]">
            <Reveal>
              <span className="eyebrow text-muted">Capítulo</span>
              <h2 className="serif-display mt-5 max-w-[18ch] text-[clamp(36px,5.4vw,84px)]">
                {block.title}
              </h2>
              {block.meta && (
                <p className="mt-5 max-w-[58ch] text-[16px] leading-relaxed text-muted md:text-[18px]">
                  {block.meta}
                </p>
              )}
            </Reveal>
          </div>
        </section>
      );

    case "text":
      return (
        <div className="gutter py-12 md:py-20">
          <div className="mx-auto max-w-[760px]">
            <Paragraphs items={paragraphs.length ? paragraphs : [""]} />
          </div>
        </div>
      );

    case "quote":
      return (
        <figure className="gutter border-t hairline py-20 md:py-32">
          <div className="mx-auto max-w-[1200px]">
            <blockquote className="serif-italic text-[clamp(30px,4.6vw,68px)] leading-[1.05]">
              <span aria-hidden>“</span>
              {block.text}
              <span aria-hidden>”</span>
            </blockquote>
            {block.meta && <Caption>{block.meta}</Caption>}
          </div>
        </figure>
      );

    case "image":
      return (
        <div className="gutter py-8 md:py-14">
          <figure className={cn("mx-auto", block.wide ? "max-w-[1400px]" : "max-w-[1020px]")}>
            {block.src ? (
              <img
                src={safeImageSrc(block.src)}
                alt={block.alt ?? ""}
                loading="lazy"
                decoding="async"
                className="w-full rounded-[var(--cms-radius)] ring-1 ring-inset ring-black/5"
              />
            ) : null}
            {block.alt && <Caption>{block.alt}</Caption>}
          </figure>
        </div>
      );

    case "gallery":
      return (
        <div className="gutter py-10 md:py-16">
          <div className="mx-auto grid max-w-[1400px] gap-6 md:grid-cols-2">
            {(block.items ?? []).map((item, i) => (
              <figure key={`${item.src}-${i}`} className={i % 3 === 0 ? "md:col-span-2" : undefined}>
                <img
                  src={safeImageSrc(item.src)}
                  alt={item.alt ?? ""}
                  loading="lazy"
                  decoding="async"
                  className="w-full rounded-[var(--cms-radius)] ring-1 ring-inset ring-black/5"
                />
                {item.alt && <Caption>{item.alt}</Caption>}
              </figure>
            ))}
          </div>
        </div>
      );

    case "video":
      return (
        <div className="gutter py-10 md:py-16">
          <figure className="mx-auto max-w-[1200px]">
            {block.src ? (
              <video
                src={safeImageSrc(block.src)}
                poster={block.after}
                controls
                playsInline
                preload="metadata"
                className="w-full rounded-[var(--cms-radius)] bg-fg/5"
              />
            ) : null}
            {block.alt && <Caption>{block.alt}</Caption>}
          </figure>
        </div>
      );

    case "metrics":
      return (
        <div className="gutter py-12 md:py-20">
          <dl className="mx-auto grid max-w-[1200px] gap-6 border-y hairline py-10 sm:grid-cols-2 lg:grid-cols-4">
            {(block.metrics ?? []).map((metric, i) => (
              <div key={`${metric.label}-${i}`}>
                <dd className="display-md text-[clamp(34px,4vw,64px)]">{metric.value}</dd>
                <dt className="eyebrow mt-2 text-muted">{metric.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      );

    case "compare":
      return (
        <div className="gutter py-10 md:py-16">
          <div className="mx-auto grid max-w-[1400px] gap-6 md:grid-cols-2">
            {[
              { src: block.before, label: "Antes" },
              { src: block.after, label: "Depois" },
            ].map((item) =>
              item.src ? (
                <figure key={item.label}>
                  <img
                    src={safeImageSrc(item.src)}
                    alt={item.label}
                    loading="lazy"
                    decoding="async"
                    className="w-full rounded-[var(--cms-radius)] ring-1 ring-inset ring-black/5"
                  />
                  <Caption>{item.label}</Caption>
                </figure>
              ) : null,
            )}
          </div>
        </div>
      );

    case "cta":
      return (
        <div className="gutter py-16 md:py-24">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start gap-6 border-t hairline pt-10 md:flex-row md:items-center md:justify-between">
            <h2 className="serif-display max-w-[20ch] text-[clamp(30px,4vw,62px)]">
              {block.title || "Vamos construir o próximo."}
            </h2>
            {block.text && (
              <PillButton href={block.text} external>
                {block.meta || "Começar uma conversa"}
              </PillButton>
            )}
          </div>
        </div>
      );

    case "spacer":
      return <div aria-hidden className="h-16 md:h-28" />;

    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Pull quote                                                           */
/* ------------------------------------------------------------------ */
function PullQuote({ quote, author }: { quote: string; author: string }) {
  return (
    <figure className="gutter border-t hairline py-20 md:py-32">
      <div className="mx-auto max-w-[1200px]">
        <Reveal>
          <blockquote className="serif-italic text-[clamp(32px,5vw,76px)] leading-[1.04]">
            <span aria-hidden>“</span>
            {quote}
            <span aria-hidden>”</span>
          </blockquote>
          <figcaption className="eyebrow mt-8 flex items-center gap-3 text-muted">
            <span aria-hidden className="inline-block h-px w-8 bg-accent" />
            {author}
          </figcaption>
        </Reveal>
      </div>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter rail                                                         */
/* ------------------------------------------------------------------ */
type Chapter = { id: string; index: string; label: string };

function ChapterRail({ chapters, active }: { chapters: Chapter[]; active: string }) {
  if (!chapters.length) return null;
  return (
    <nav
      aria-label="Capítulos do estudo"
      className="fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 2xl:block"
    >
      <ol className="flex flex-col gap-3.5">
        {chapters.map((chapter) => {
          const isActive = active === chapter.id;
          return (
            <li key={chapter.id}>
              <a
                href={`#${chapter.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(chapter.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                data-cursor="link"
                aria-current={isActive ? "location" : undefined}
                className="group flex items-center gap-2.5"
              >
                <span
                  aria-hidden
                  className={cn(
                    "block h-px transition-all duration-500",
                    isActive ? "w-7 bg-accent" : "w-3 bg-fg/25 group-hover:w-5 group-hover:bg-fg/50",
                  )}
                />
                <span
                  className={cn(
                    "eyebrow text-[9.5px] tabular-nums transition-colors",
                    isActive ? "text-fg" : "text-muted/60",
                  )}
                >
                  {chapter.index}
                </span>
                <span
                  className={cn(
                    "text-[11.5px] tracking-[-0.01em] transition-colors",
                    isActive ? "text-fg" : "text-muted/50 group-hover:text-muted",
                  )}
                >
                  {chapter.label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Next project teaser                                                  */
/* ------------------------------------------------------------------ */
function NextProject({ project }: { project: Project }) {
  const site = useSite();
  const [hovered, setHovered] = useState(false);
  return (
    <section aria-label={site.ui.nextProject} className="gutter border-t hairline py-16 md:py-28">
      <div className="mx-auto max-w-[1400px]">
        <SectionLabel right={`${project.index} — ${project.year}`}>{site.ui.nextProject}</SectionLabel>
        <motion.div
          onHoverStart={() => setHovered(true)}
          onHoverEnd={() => setHovered(false)}
          className="mt-10 grid items-end gap-8 md:mt-16 md:grid-cols-12"
        >
          <div className="md:col-span-7">
            <Reveal>
              <span className="eyebrow text-muted">{project.category}</span>
            </Reveal>
            <Reveal delay={0.05}>
              <Link
                to={`/work/${project.slug}`}
                data-cursor="view"
                className="display mt-4 block text-[clamp(48px,9vw,150px)] uppercase"
              >
                <motion.span
                  className="block"
                  animate={{ x: hovered ? 12 : 0 }}
                  transition={springs.soft}
                >
                  {project.title}
                </motion.span>
              </Link>
            </Reveal>
          </div>
          <div className="md:col-span-4 md:col-start-9">
            <Link
              to={`/work/${project.slug}`}
              data-cursor="view"
              aria-label={`Abrir o case study de ${project.title}`}
              className="block"
            >
              <ProjectVisual
                project={project}
                ratio="4 / 3"
                sizes="(min-width: 768px) 30vw, 92vw"
                hovered={hovered}
                chip={false}
                parallax={0.04}
              />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */
export function CaseStudy() {
  const { slug } = useParams();
  const site = useSite();
  const project = useProject(slug);
  const next = useNextProject(slug ?? "");
  const isMobile = useIsMobile();
  const { ready } = useApp();
  const skewY = useScrollSkew(2.2);
  const chapterRef = useRef<HTMLDivElement>(null);

  const [activeChapter, setActiveChapter] = useState("overview");

  /* Reading progress */
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 30, mass: 0.4 });

  const usingBlocks = (project?.blocks ?? []).length > 0;

  const chapters = useMemo<Chapter[]>(() => {
    if (!project) return [];
    if (usingBlocks) {
      const headings = (project.blocks ?? []).filter((b) => b.type === "heading" && b.title);
      if (headings.length) {
        return headings.map((b, i) => ({
          id: `chapter-${b.id}`,
          index: String(i + 1).padStart(2, "0"),
          label: b.title || "Capítulo",
        }));
      }
      return [{ id: "study", index: "01", label: "Estudo" }];
    }
    return [
      { id: "overview", index: "01", label: site.ui.studyLabels.overview },
      { id: "problem", index: "02", label: site.ui.studyLabels.problem },
      { id: "approach", index: "03", label: site.ui.studyLabels.approach },
      { id: "design", index: "04", label: site.ui.studyLabels.design },
      { id: "interaction", index: "05", label: site.ui.studyLabels.interaction },
      { id: "result", index: "06", label: site.ui.studyLabels.result },
    ];
  }, [project, usingBlocks, site.ui.studyLabels]);

  useEffect(() => {
    if (!chapters.length) return;
    const elements = chapters
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!elements.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveChapter(visible.target.id);
      },
      { rootMargin: "-22% 0px -58% 0px", threshold: [0, 0.1, 0.4] },
    );
    elements.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [chapters]);

  useEffect(() => {
    if (chapters[0]) setActiveChapter(chapters[0].id);
  }, [chapters]);

  if (!project) return <Navigate to="/" replace />;

  const [g0, g1, g2] = project.gallery;
  const domain = project.url.replace(/^https?:\/\//, "").replace(/\/$/, "");

  const resultSentence =
    project.study.result?.[0]?.match(/^[^.!?]+[.!?]/)?.[0] ?? project.study.result?.[0] ?? "";
  const firstResult = resultSentence.replace(/\s+/g, " ").trim();

  return (
    <>
      <motion.div
        aria-hidden
        className="fixed inset-x-0 top-0 z-[120] h-[2px] origin-left bg-accent"
        style={{ scaleX: progress }}
      />

      <ChapterRail chapters={chapters} active={activeChapter} />

      <main id="main" ref={chapterRef}>
        {/* Hero */}
        <header className="gutter pt-32 md:pt-44">
          <div className="mx-auto max-w-[1400px]">
            <Reveal show={ready} delay={0.1}>
              <div className="flex items-center justify-between border-b hairline pb-4">
                <Link
                  to="/"
                  state={{ scrollTo: "work" }}
                  data-cursor="link"
                  className="group inline-flex min-h-[44px] items-center gap-2 text-[14px] font-medium"
                >
                  <ArrowLeft
                    size={15}
                    strokeWidth={1.75}
                    className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-1"
                  />
                  <span className="u-line">{site.ui.allWork}</span>
                </Link>
                <span className="eyebrow text-muted">
                  Case study · {project.index} / {project.year}
                </span>
              </div>
            </Reveal>

            <div className="mt-14 grid gap-10 md:mt-20 md:grid-cols-12 md:items-end">
              <div className="md:col-span-8">
                <Reveal show={ready} delay={0.2}>
                  <span className="eyebrow text-muted">{project.category}</span>
                </Reveal>
                <h1 className="mt-4">
                  <Chars
                    as="span"
                    text={project.title}
                    show={ready}
                    delay={0.3}
                    stagger={0.05}
                    duration={1.25}
                    lift
                    className="display block text-hero uppercase"
                  />
                </h1>
              </div>

              <Reveal show={ready} delay={0.55} className="md:col-span-4 md:text-right">
                <span className="serif-italic text-[clamp(22px,2.4vw,34px)] text-muted">
                  Caso de estudo
                </span>
                <div className="mt-5 flex md:justify-end">
                  <PillButton href={project.url} external>
                    {site.ui.visitLive}
                  </PillButton>
                </div>
              </Reveal>
            </div>

            <div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-12">
              <Reveal show={ready} delay={0.45} className="md:col-span-7">
                <p className="headline max-w-[40ch] text-[clamp(20px,1.8vw,28px)]">{project.summary}</p>
              </Reveal>

              <Reveal show={ready} delay={0.55} className="md:col-span-4 md:col-start-9">
                <ul className="flex flex-wrap gap-1.5" aria-label="Serviços">
                  {(project.services ?? []).map((service) => (
                    <li key={service} className="eyebrow rounded-full border hairline px-3 py-1.5 text-[9.5px] text-muted">
                      {service}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </header>

        {/* Cover */}
        <div className="gutter mt-16 md:mt-24">
          <figure className="mx-auto max-w-[1400px]">
            <motion.div style={{ skewY }} className="will-change-transform">
              <ProjectVisual
                project={project}
                ratio={isMobile ? "4 / 5" : "16 / 9"}
                sizes="(min-width: 1500px) 1400px, 92vw"
                eager
                parallax={0.05}
              />
            </motion.div>
            <div className="mt-4 flex items-center justify-between gap-4">
              <Caption>Vista geral do projeto</Caption>
              <span className="eyebrow text-muted">{domain}</span>
            </div>
          </figure>
        </div>

        {/* Facts band */}
        <div className="gutter mt-14 md:mt-20">
          <dl className="mx-auto grid max-w-[1400px] gap-x-8 gap-y-7 border-y hairline py-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Cliente", value: project.client },
              { label: site.ui.role, value: project.meta.role },
              { label: site.ui.type, value: project.meta.type },
              { label: site.ui.year, value: project.year },
            ].map((fact) => (
              <div key={fact.label}>
                <dt className="eyebrow text-muted">{fact.label}</dt>
                <dd className="mt-2 text-[15px] leading-snug">{fact.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mx-auto mt-5 flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-2">
            <span className="eyebrow text-muted">{site.ui.stack}</span>
            <span className="text-[14px] text-muted">{project.meta.stack.join(" · ")}</span>
          </div>
        </div>

        {/* Pull quote */}
        {!usingBlocks && firstResult && (
          <PullQuote quote={firstResult} author={`${project.client} · ${project.year}`} />
        )}

        {/* Story */}
        <div className="mt-6 md:mt-10">
          {usingBlocks ? (
            <div id="study">
              {(project.blocks ?? []).map((block) => (
                <CmsBlockView key={block.id} block={block} />
              ))}
            </div>
          ) : (
            <>
              <Block id="overview" index="01" label={site.ui.studyLabels.overview}>
                <Paragraphs items={project.study.overview} />
              </Block>

              <Block id="problem" index="02" label={site.ui.studyLabels.problem}>
                <Paragraphs items={project.study.problem} />
              </Block>

              <Block id="approach" index="03" label={site.ui.studyLabels.approach}>
                <Paragraphs items={project.study.approach} />
              </Block>

              {/* Design — text + asymmetric imagery + palette */}
              <Block id="design" index="04" label={site.ui.studyLabels.design}>
                <Points items={project.study.design} />
              </Block>
              <div className="gutter pb-16 md:pb-28">
                <div className="mx-auto grid max-w-[1400px] gap-6 md:grid-cols-12 md:gap-8">
                  <div className="md:col-span-8">
                    <figure>
                      <motion.div style={{ skewY }} className="will-change-transform">
                        <ProjectVisual
                          project={project}
                          image={g0}
                          ratio="16 / 10"
                          sizes="(min-width: 1500px) 930px, 62vw"
                          chip={false}
                          parallax={0.05}
                        />
                      </motion.div>
                      <Caption>{g0?.alt}</Caption>
                    </figure>
                  </div>
                  <div className="md:col-span-4 md:mt-24">
                    <figure>
                      <motion.div style={{ skewY }} className="will-change-transform">
                        <ProjectVisual
                          project={project}
                          image={g1}
                          ratio={isMobile ? "4 / 3" : "1 / 1"}
                          sizes="(min-width: 1500px) 440px, 30vw"
                          chip={false}
                          objectPosition="left 35%"
                          parallax={0.08}
                        />
                      </motion.div>
                      <Caption>{g1?.alt}</Caption>
                    </figure>
                    <ul className="mt-6 flex flex-wrap gap-4" aria-label="Paleta">
                      {project.palette.map((c) => (
                        <li key={c.hex} className="flex items-center gap-2">
                          <span
                            className="h-4 w-4 rounded-full ring-1 ring-inset ring-black/10"
                            style={{ background: c.hex }}
                            aria-hidden
                          />
                          <span className="eyebrow text-muted">{c.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <Block id="interaction" index="05" label={site.ui.studyLabels.interaction}>
                <Points items={project.study.interaction} />
              </Block>

              {/* Final result */}
              <Block id="result" index="06" label={site.ui.studyLabels.result} className="pb-10 md:pb-16">
                <Paragraphs items={project.study.result} />
              </Block>
              <div className="gutter pb-16 md:pb-28">
                <figure className="mx-auto max-w-[1400px]">
                  <motion.div style={{ skewY }} className="will-change-transform">
                    <ProjectVisual
                      project={project}
                      image={g2}
                      ratio="16 / 10"
                      sizes="(min-width: 1500px) 1400px, 92vw"
                      chip={false}
                      parallax={0.06}
                    />
                  </motion.div>
                  <Caption>{g2?.alt}</Caption>
                </figure>
              </div>
            </>
          )}

          {/* Live project */}
          <section aria-label={site.ui.liveProject} className="gutter border-t hairline py-16 md:py-28">
            <div className="mx-auto grid max-w-[1400px] items-end gap-10 md:grid-cols-12">
              <div className="md:col-span-8">
                <Reveal>
                  <span className="eyebrow text-muted">{site.ui.liveProject}</span>
                </Reveal>
                <Reveal delay={0.05}>
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="link"
                    className="group mt-5 inline-flex items-start gap-3"
                  >
                    <span className="display-md break-all text-[clamp(28px,4vw,64px)]">
                      {domain}
                    </span>
                    <ArrowUpRight
                      className="mt-2 h-6 w-6 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:translate-x-1 md:h-9 md:w-9"
                      strokeWidth={1.5}
                    />
                  </a>
                </Reveal>
              </div>
              <Reveal delay={0.1} className="flex flex-col gap-4 md:col-span-3 md:col-start-10 md:items-end">
                <PillButton href={project.url} external>
                  {site.ui.openLive}
                </PillButton>
                <TextLink to="/" arrow={false} className="text-muted">
                  {site.ui.backToWork}
                </TextLink>
              </Reveal>
            </div>
          </section>

          <NextProject project={next} />
        </div>
      </main>
      <Footer />
    </>
  );
}
