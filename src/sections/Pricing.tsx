import { motion } from "motion/react";
import { Check, Sparkles, ArrowRight, Star } from "lucide-react";
import { useState } from "react";
import { StartProjectDialog } from "@/components/StartProjectDialog";
import { easeExpo, springs } from "@/lib/motion";
import { useCms } from "@/admin/store";

export function Pricing() {
  const { content } = useCms();
  const [dialogOpen, setDialogOpen] = useState(false);

  const packages = (content.pricing ?? [])
    .filter((p) => p.visible !== false)
    .sort((a, b) => a.order - b.order);

  if (packages.length === 0) return null;

  return (
    <section id="pricing" className="relative overflow-hidden border-t hairline bg-bg py-24 md:py-32">
      {/* Dynamic Ambient Background Elements */}
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-emerald-500/10 via-indigo-500/5 to-transparent blur-[120px]" />

      <div className="mx-auto max-w-[1240px] px-4 md:px-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-[12px] font-semibold text-emerald-400 backdrop-blur-md mb-3"
            >
              <Sparkles size={13} className="animate-pulse" />
              <span>Serviços digitais</span>
            </motion.div>
            <h2 className="display-md text-[clamp(28px,4vw,48px)] tracking-[-0.02em]">
              Soluções digitais adaptadas ao teu projeto.
            </h2>
            <p className="mt-3 max-w-[55ch] text-[15px] leading-relaxed text-muted">
              Escolhe o ponto de partida e conta-me o que precisas. O orçamento é definido de acordo com o objetivo, escopo e nível de acompanhamento.
            </p>
          </div>

        </div>

        {/* Pricing Cards Grid */}
        <div className="grid gap-6 md:grid-cols-3">
          {packages.map((pkg) => {
            return (
              <motion.div
                key={pkg.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                whileHover={{ y: -8, scale: 1.015 }}
                transition={{ duration: 0.4, ease: easeExpo }}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-6 md:p-8 backdrop-blur-xl transition-all duration-500 ${
                  pkg.popular
                    ? "border-emerald-500/50 bg-fg/[0.04] shadow-2xl ring-1 ring-emerald-500/30 shadow-emerald-500/10"
                    : "hairline bg-fg/[0.015] hover:border-fg/40 hover:bg-fg/[0.03] hover:shadow-xl"
                }`}
              >
                {/* Top Subtle Hover Gradient Overlay */}
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${pkg.accentColor} opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="eyebrow text-[11px] text-muted">{pkg.badge}</span>
                    {pkg.popular && (
                      <motion.span
                        animate={{ scale: [1, 1.05, 1] }}
                        transition={{ repeat: Infinity, duration: 2.5 }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-bold text-zinc-950 shadow-md shadow-emerald-500/20"
                      >
                        <Star size={12} className="fill-zinc-950 text-zinc-950" /> Recomendado
                      </motion.span>
                    )}
                  </div>

                  <h3 className="mt-4 text-[21px] font-bold tracking-tight text-fg group-hover:text-white transition-colors duration-300">
                    {pkg.name}
                  </h3>

                  <p className="mt-2 text-[13.5px] leading-relaxed text-muted min-h-[48px]">
                    {pkg.desc}
                  </p>

                  {/* Scope Display */}
                  <div className="mt-6 flex items-baseline gap-2 border-b hairline pb-6">
                    <span className="text-[14px] font-medium text-fg">{pkg.scope}</span>
                  </div>

                  {/* Features List */}
                  <ul className="mt-6 flex flex-col gap-3.5">
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-[13.5px] text-muted group-hover:text-fg/90 transition-colors">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-zinc-950 transition-all duration-300">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Button */}
                <motion.button
                  type="button"
                  onClick={() => setDialogOpen(true)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  transition={springs.snappy}
                  className={`group/btn mt-8 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-[14px] font-bold transition-all duration-300 active:scale-[0.98] ${
                    pkg.popular
                      ? "bg-emerald-500 text-zinc-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
                      : "border hairline text-fg hover:bg-fg hover:text-bg hover:border-fg"
                  }`}
                >
                  <span>{pkg.cta}</span>
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-300 group-hover/btn:translate-x-1"
                  />
                </motion.button>
              </motion.div>
            );
          })}
        </div>

        {/* Flexible scope banner */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 flex flex-wrap items-center justify-between gap-6 rounded-2xl border hairline bg-fg/[0.02] p-5 text-[13px] text-muted backdrop-blur-md hover:border-white/20 transition-colors"
        >
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-2">
              <Sparkles size={16} className="text-emerald-400" /> Orçamentos sem compromisso e ajustados ao teu objetivo
            </span>
            <span className="hidden sm:inline text-white/20">•</span>
            <span className="inline-flex items-center gap-2">
              Cada projeto começa com uma conversa
            </span>
          </div>
        </motion.div>
      </div>

      <StartProjectDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </section>
  );
}
