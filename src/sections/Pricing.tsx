import { ArrowRight, Check } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { StartProjectDialog } from "@/components/StartProjectDialog";
import { PillButton, SectionLabel } from "@/components/ui";
import { useCms, useServices } from "@/admin/store";
import { useApp } from "@/lib/app-context";
import { easeExpo } from "@/lib/motion";
import { cn } from "@/utils/cn";

export function Pricing() {
  const { content } = useCms();
  const services = useServices();
  const { scrollTo } = useApp();
  const [dialogOpen, setDialogOpen] = useState(false);

  const packages = (content.pricing ?? [])
    .filter((p) => p.visible !== false)
    .sort((a, b) => a.order - b.order);

  if (packages.length === 0) return null;

  return (
    <section id="pricing" className="relative overflow-hidden border-t hairline bg-bg py-24 md:py-36">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(31,59,255,0.07),transparent_70%)]"
      />

      <div className="gutter mx-auto max-w-[1400px]">
        {/* Editorial header */}
        <SectionLabel right="(Serviços)">Formas de trabalhar</SectionLabel>

        <div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <h2 className="serif-display text-[clamp(42px,6vw,100px)] leading-[0.9]">
              Formas de{" "}
              <span className="serif-italic text-accent">trabalhar.</span>
            </h2>
          </div>
          <div className="md:col-span-4 md:col-start-9">
            <p className="body-lg max-w-[42ch] text-muted">
              Escolhe o ponto de partida e conta-me o que precisas. O orçamento é
              definido pelo objetivo, escopo e nível de acompanhamento — sem pacotes
              inflexíveis.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <PillButton onClick={() => setDialogOpen(true)}>Iniciar projeto</PillButton>
              <button
                type="button"
                onClick={() => scrollTo("#contact", { offset: -8 })}
                data-cursor="link"
                className="u-line inline-flex min-h-[44px] items-center text-[14.5px] font-medium"
              >
                Falar primeiro
              </button>
            </div>
          </div>
        </div>

        {/* Services index */}
        <ul className="mt-16 border-t hairline md:mt-24">
          {services.map((service, i) => (
            <motion.li
              key={service.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.7, ease: easeExpo, delay: i * 0.05 }}
              className="group grid grid-cols-[3ch_1fr_auto] items-baseline gap-4 border-b hairline py-6 md:grid-cols-12 md:items-center md:gap-6 md:py-7"
            >
              <span className="eyebrow text-muted md:col-span-1">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="headline text-[clamp(22px,2.7vw,42px)] transition-colors duration-300 group-hover:text-accent md:col-span-5">
                {service.name}
              </h3>
              <p className="col-span-2 col-start-2 row-start-2 max-w-[52ch] text-[13.5px] leading-relaxed text-muted md:col-span-4 md:col-start-auto md:row-start-auto md:text-[14px]">
                {service.description}
              </p>
              <span className="eyebrow col-start-3 row-start-1 whitespace-nowrap text-right text-muted md:col-span-2 md:col-start-auto md:row-start-auto">
                {service.price}
              </span>
            </motion.li>
          ))}
        </ul>

        {/* Starting points */}
        <div className="mt-20 md:mt-28">
          <div className="flex items-end justify-between gap-4 border-t hairline pt-6">
            <h3 className="serif-display text-[clamp(30px,4vw,62px)]">
              Pontos de <span className="serif-italic">partida.</span>
            </h3>
            <span className="eyebrow hidden text-muted sm:block">(Pacotes base)</span>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
            {packages.map((pkg, i) => (
              <motion.article
                key={pkg.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.6, ease: easeExpo, delay: i * 0.08 }}
                className={cn(
                  "group relative flex flex-col justify-between overflow-hidden rounded-[var(--cms-radius)] border p-6 transition-colors duration-500 md:p-7",
                  pkg.popular
                    ? "border-accent/60 bg-accent/[0.035] ring-1 ring-accent/15"
                    : "hairline bg-fg/[0.012] hover:border-fg/25 hover:bg-fg/[0.025]",
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="eyebrow text-muted">
                      {String(i + 1).padStart(2, "0")} — {pkg.badge}
                    </span>
                    {pkg.popular && (
                      <span className="eyebrow shrink-0 rounded-full bg-accent px-2.5 py-1 text-[9px] text-white">
                        Recomendado
                      </span>
                    )}
                  </div>

                  <h4 className="mt-5 text-[22px] font-medium tracking-[-0.02em]">
                    {pkg.name}
                  </h4>
                  <p className="mt-2 min-h-[48px] text-[13.5px] leading-relaxed text-muted">
                    {pkg.desc}
                  </p>

                  <div className="mt-6 border-y hairline py-4">
                    <span className="text-[13px] font-medium">{pkg.scope}</span>
                  </div>

                  <ul className="mt-6 flex flex-col gap-3">
                    {pkg.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-muted">
                        <Check
                          size={13}
                          strokeWidth={2.5}
                          className={cn("mt-1 shrink-0", pkg.popular ? "text-accent" : "text-fg/35")}
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setDialogOpen(true)}
                  data-cursor="cta"
                  className={cn(
                    "group/btn mt-8 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[13.5px] font-medium transition-colors duration-300",
                    pkg.popular
                      ? "bg-accent text-white hover:bg-[#1630d6]"
                      : "border hairline hover:border-fg hover:bg-fg hover:text-bg",
                  )}
                >
                  <span>{pkg.cta}</span>
                  <ArrowRight
                    size={15}
                    className="transition-transform duration-300 group-hover/btn:translate-x-1"
                  />
                </button>
              </motion.article>
            ))}
          </div>
        </div>

        {/* Footnote */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-14 flex flex-col gap-3 border-t hairline pt-6 text-[13.5px] text-muted sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
            Orçamentos sem compromisso, ajustados ao teu objetivo.
          </span>
          <span>Cada projeto começa com uma conversa.</span>
        </motion.div>
      </div>

      <StartProjectDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  );
}
