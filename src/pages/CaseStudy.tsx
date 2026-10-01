import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { ProjectVisual } from "@/components/ProjectVisual";
import { Reveal } from "@/components/Reveal";
import { Chars } from "@/components/SplitText";
import { PillButton, SectionLabel, TextLink } from "@/components/ui";
import { useNextProject, useProject, useSite } from "@/admin/store";
import type { CmsProject as Project } from "@/admin/types";
import { useApp } from "@/lib/app-context";
import { useIsMobile } from "@/lib/hooks";
import { springs } from "@/lib/motion";
import { useScrollSkew } from "@/lib/scroll-fx";
import { cn } from "@/utils/cn";

/* ------------------------------------------------------------------ */
/* Editorial block: label column + content column                       */
/* ------------------------------------------------------------------ */
function Block({
  index,
  label,
  children,
  className,
}: {
  index: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={label}
      className={cn("gutter border-t hairline py-16 md:py-28", className)}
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
              aria-label={`Open ${project.title} case study`}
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

  if (!project) return <Navigate to="/" replace />;

  const [g0, g1, g2] = project.gallery;

  return (
    <>
      <main id="main">
        {/* Hero */}
        <header className="gutter pt-32 md:pt-44">
          <div className="mx-auto max-w-[1400px]">
            <Reveal show={ready} delay={0.1}>
              <div className="flex items-center justify-between">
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
                  {project.index} / {project.year}
                </span>
              </div>
            </Reveal>

            <h1 className="mt-14 md:mt-20">
              <Chars
                as="span"
                text={project.title}
                show={ready}
                delay={0.2}
                stagger={0.05}
                duration={1.25}
                lift
                className="display block text-hero uppercase"
              />
            </h1>

            <div className="mt-10 grid gap-10 md:mt-16 md:grid-cols-12">
              <Reveal show={ready} delay={0.45} className="md:col-span-5">
                <span className="eyebrow text-muted">{project.category}</span>
                <p className="headline mt-4 text-[clamp(20px,1.8vw,28px)]">{project.summary}</p>
              </Reveal>

              <Reveal show={ready} delay={0.55} className="md:col-span-5 md:col-start-8">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-5 text-[15px]">
                  <div>
                    <dt className="eyebrow text-muted">{site.ui.role}</dt>
                    <dd className="mt-2">{project.meta.role}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow text-muted">{site.ui.type}</dt>
                    <dd className="mt-2">{project.meta.type}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow text-muted">{site.ui.year}</dt>
                    <dd className="mt-2">{project.year}</dd>
                  </div>
                  <div>
                    <dt className="eyebrow text-muted">{site.ui.stack}</dt>
                    <dd className="mt-2">{project.meta.stack.join(", ")}</dd>
                  </div>
                </dl>
                <div className="mt-8">
                  <PillButton href={project.url} external>
                    {site.ui.visitLive}
                  </PillButton>
                </div>
              </Reveal>
            </div>
          </div>
        </header>

        {/* Cover */}
        <div className="gutter mt-16 md:mt-24">
          <div className="mx-auto max-w-[1400px]">
            <motion.div style={{ skewY }} className="will-change-transform">
<ProjectVisual
              project={project}
              ratio={isMobile ? "4 / 5" : "16 / 9"}
              sizes="(min-width: 1500px) 1400px, 92vw"
              eager
              parallax={0.05}
            />
</motion.div>
          </div>
        </div>

        <div className="mt-20 md:mt-32">
          <Block index="01" label={site.ui.studyLabels.overview}>
            <Paragraphs items={project.study.overview} />
          </Block>

          <Block index="02" label={site.ui.studyLabels.problem}>
            <Paragraphs items={project.study.problem} />
          </Block>

          <Block index="03" label={site.ui.studyLabels.approach}>
            <Paragraphs items={project.study.approach} />
          </Block>

          {/* Design — text + asymmetric imagery + palette */}
          <Block index="04" label={site.ui.studyLabels.design}>
            <Points items={project.study.design} />
          </Block>
          <div className="gutter pb-16 md:pb-28">
            <div className="mx-auto grid max-w-[1400px] gap-6 md:grid-cols-12 md:gap-8">
              <div className="md:col-span-8">
                <motion.div style={{ skewY }} className="will-change-transform">
<ProjectVisual
                  project={project}
                  image={g0}
                  ratio={isMobile ? "4 / 3" : "4 / 3"}
                  sizes="(min-width: 1500px) 930px, 62vw"
                  chip={false}
                  parallax={0.05}
                />
</motion.div>
              </div>
              <div className="md:col-span-4 md:mt-24">
                <motion.div style={{ skewY }} className="will-change-transform">
<ProjectVisual
                  project={project}
                  image={g1}
                  ratio={isMobile ? "4 / 3" : "4 / 5"}
                  sizes="(min-width: 1500px) 440px, 30vw"
                  chip={false}
                  parallax={0.08}
                />
</motion.div>
                <ul className="mt-6 flex gap-4" aria-label="Paleta">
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

          <Block index="05" label={site.ui.studyLabels.interaction}>
            <Points items={project.study.interaction} />
          </Block>

          {/* Final result */}
          <Block index="06" label={site.ui.studyLabels.result} className="pb-10 md:pb-16">
            <Paragraphs items={project.study.result} />
          </Block>
          <div className="gutter pb-16 md:pb-28">
            <div className="mx-auto max-w-[1400px]">
              <motion.div style={{ skewY }} className="will-change-transform">
<ProjectVisual
                project={project}
                image={g2}
                ratio={isMobile ? "4 / 5" : "21 / 9"}
                sizes="(min-width: 1500px) 1400px, 92vw"
                chip={false}
                parallax={0.06}
              />
</motion.div>
            </div>
          </div>

          {/* Live project */}
          <section aria-label={site.ui.liveProject} className="gutter border-t hairline py-16 md:py-28">
            <div className="mx-auto grid max-w-[1400px] items-end gap-10 md:grid-cols-12">
              <div className="md:col-span-7">
                <Reveal>
                  <span className="eyebrow text-muted">07 — {site.ui.liveProject}</span>
                </Reveal>
                <Reveal delay={0.05}>
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="link"
                    className="group mt-5 inline-flex items-start gap-3"
                  >
                    <span className="display-md text-[clamp(28px,4vw,64px)] break-all">
                      {project.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                    </span>
                    <ArrowUpRight
                      className="mt-2 h-6 w-6 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1 group-hover:-translate-y-1 md:h-9 md:w-9"
                      strokeWidth={1.5}
                    />
                  </a>
                </Reveal>
              </div>
              <Reveal delay={0.1} className="flex flex-col gap-4 md:col-span-4 md:col-start-9 md:items-end">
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
