import { AnimatePresence, motion } from "motion/react";
import { useState, useMemo, useEffect, useRef } from "react";
import {
  Check,
  Clock,
  Sparkles,
  MessageCircle,
  Mail,
  Copy,
  X,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  CheckCircle2,
} from "lucide-react";
import { useCurrency, CurrencySelector } from "@/lib/currency";
import { useFocusTrap } from "@/lib/hooks";
import { useSite, useCms } from "@/admin/store";
import { useToast } from "@/components/Toast";
import { IndustrySelector } from "@/components/IndustrySelector";
import type { IndustryCategory } from "@/data/industries";
import { cn } from "@/utils/cn";

interface ServiceOption {
  id: string;
  name: string;
  desc: string;
  basePriceEUR: number;
  baseDays: number;
}

const SERVICES: ServiceOption[] = [
  {
    id: "landing",
    name: "Landing Page High-Impact",
    desc: "Página única focada em alta conversão e impacto visual",
    basePriceEUR: 29.99,
    baseDays: 4,
  },
  {
    id: "web",
    name: "Website Completo",
    desc: "Site institucional multi-páginas, portfólio ou produto digital",
    basePriceEUR: 199.99,
    baseDays: 7,
  },
  {
    id: "uiux",
    name: "UI/UX & Prototipagem",
    desc: "Arquitetura de informação, design no Figma e protótipo interativo",
    basePriceEUR: 149.99,
    baseDays: 6,
  },
  {
    id: "branding",
    name: "Identidade & Design System",
    desc: "Sistema de design, tokens de marca, tipografia e guia de estilo",
    basePriceEUR: 179.99,
    baseDays: 6,
  },
];

const PAGES_OPTIONS = [
  { id: "1", label: "1 Página", addEUR: 0, addDays: 0 },
  { id: "2-5", label: "2 a 5 Páginas", addEUR: 50, addDays: 3 },
  { id: "6-10", label: "6 a 10 Páginas", addEUR: 100, addDays: 5 },
  { id: "10+", label: "10+ Páginas / Produto", addEUR: 180, addDays: 8 },
];

const TIMELINES = [
  { id: "normal", label: "Normal (Flexível)", multiplier: 1.0, labelDays: "Ritmo normal" },
  { id: "fast", label: "Rápido (Prioridade)", multiplier: 1.2, labelDays: "-20% no tempo" },
  { id: "urgent", label: "Urgente (< 5 dias)", multiplier: 1.4, labelDays: "Máxima urgência" },
];

const EXTRAS = [
  { id: "motion", label: "Animações Motion & Física de Scroll", priceEUR: 30 },
  { id: "cms", label: "Painel Admin CMS de Conteúdo Persistente", priceEUR: 45 },
  { id: "seo", label: "SEO Avançado, Desempenho & Open Graph", priceEUR: 25 },
  { id: "whatsapp", label: "Integrações Directas & Automação", priceEUR: 20 },
];

export function BudgetCalculator({
  onClose,
  isModal = false,
}: {
  onClose?: () => void;
  isModal?: boolean;
}) {
  const site = useSite();
  const { track } = useCms();
  const { formatPrice } = useCurrency();
  const { showToast } = useToast();

  /* Wizard Step state: 1 (Identificação), 2 (Âmbito & Módulos), 3 (Resumo & Envio) */
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [serviceId, setServiceId] = useState<string>("web");
  const [pagesId, setPagesId] = useState<string>("2-5");
  const [timelineId, setTimelineId] = useState<string>("normal");
  const [selectedExtras, setSelectedExtras] = useState<string[]>(["motion", "seo"]);
  const [selectedIndustry, setSelectedIndustry] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<IndustryCategory | null>(null);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [nicheAnswers, setNicheAnswers] = useState<Record<string, string>>({});
  const [showNicheDetails, setShowNicheDetails] = useState(false);

  /* Modal behaviour: focus the panel on open, close on Escape, restore focus on exit. */
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isModal) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    const timer = window.setTimeout(() => panelRef.current?.focus(), 60);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      window.clearTimeout(timer);
      previous?.focus?.({ preventScroll: true });
    };
  }, [isModal]);

  useFocusTrap(panelRef, isModal);

  const selectedService = SERVICES.find((s) => s.id === serviceId) || SERVICES[1];
  const selectedPages = PAGES_OPTIONS.find((p) => p.id === pagesId) || PAGES_OPTIONS[1];
  const selectedTimeline = TIMELINES.find((t) => t.id === timelineId) || TIMELINES[0];

  const handleCategoryChange = (cat: IndustryCategory) => {
    setSelectedIndustry(cat.name);
    setSelectedCategory(cat);
    setSelectedModules(cat.suggestedFeatures || []);
    setShowNicheDetails(false);
    const defaults: Record<string, string> = {};
    cat.specificQuestions?.forEach((q) => {
      if (q.options?.length) defaults[q.question] = q.options[0];
    });
    setNicheAnswers(defaults);
  };

  const toggleExtra = (id: string) => {
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  /* Calculation */
  const calculation = useMemo(() => {
    let totalBase = selectedService.basePriceEUR + selectedPages.addEUR;
    const extrasSum = selectedExtras.reduce((acc, extraId) => {
      const extra = EXTRAS.find((e) => e.id === extraId);
      return acc + (extra ? extra.priceEUR : 0);
    }, 0);

    const modulesSum = selectedModules.length * 10;

    totalBase += extrasSum + modulesSum;
    const finalPriceEUR = Math.round(totalBase * selectedTimeline.multiplier);

    const baseDays = selectedService.baseDays + selectedPages.addDays;
    let days = Math.max(
      3,
      Math.round(
        selectedTimeline.id === "urgent"
          ? baseDays * 0.5
          : selectedTimeline.id === "fast"
          ? baseDays * 0.75
          : baseDays
      )
    );

    return {
      priceEUR: finalPriceEUR,
      priceLowEUR: Math.max(29.99, Math.round(finalPriceEUR * 0.9)),
      priceHighEUR: Math.round(finalPriceEUR * 1.1),
      estimatedDays: days,
    };
  }, [selectedService, selectedPages, selectedTimeline, selectedExtras, selectedModules]);

  /* Formatted summary text for WhatsApp & Email */
  const summaryText = useMemo(() => {
    const extrasText = selectedExtras.length
      ? selectedExtras.map((id) => EXTRAS.find((e) => e.id === id)?.label).join(", ")
      : "Nenhum";

    const modulesText = selectedModules.length
      ? selectedModules.join(", ")
      : "Conforme briefing";

    const answersLines = Object.entries(nicheAnswers)
      .map(([q, a]) => `• ${q}: ${a}`)
      .join("\n");

    return `Olá Chelton! Fiz uma estimativa no site:
• Serviço Principal: ${selectedService.name}
${selectedIndustry ? `• Nicho de Negócio: ${selectedIndustry}\n` : ""}• Módulos Recomendados (IA): ${modulesText}
${answersLines ? `${answersLines}\n` : ""}• Âmbito: ${selectedPages.label}
• Prazo: ${selectedTimeline.label}
• Extras: ${extrasText}
• Estimativa de Investimento: ${formatPrice(calculation.priceLowEUR)} – ${formatPrice(calculation.priceHighEUR)}
• Entrega Aprox: ~${calculation.estimatedDays} dias úteis

Gostaria de discutir os detalhes deste projeto!`;
  }, [
    selectedService,
    selectedIndustry,
    selectedModules,
    nicheAnswers,
    selectedPages,
    selectedTimeline,
    selectedExtras,
    calculation,
    formatPrice,
  ]);

  const whatsappHref = useMemo(() => {
    const num = (site.whatsapp || "").replace(/[^0-9]/g, "");
    return `https://wa.me/${num}?text=${encodeURIComponent(summaryText)}`;
  }, [site.whatsapp, summaryText]);

  const mailHref = useMemo(() => {
    return `mailto:${site.email}?subject=${encodeURIComponent(
      `Estimativa de Orçamento — ${selectedService.name}${selectedIndustry ? ` (${selectedIndustry})` : ""}`
    )}&body=${encodeURIComponent(summaryText)}`;
  }, [site.email, selectedService.name, selectedIndustry, summaryText]);

  const handleCopySummary = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summaryText);
    }
    showToast("Resumo da estimativa copiado com sucesso!", "copy");
    track("link_click", `Calculator Copy — ${selectedService.name}`);
  };

  const bodyContent = (
    <div className="flex flex-col gap-6">
      {/* Header com Indicador de Progresso em 3 Etapas (Estilo Apple Dev) */}
      <div className="border-b hairline pb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.06] px-3 py-1 text-[11.5px] font-bold text-accent">
              <Sparkles size={13} className="animate-pulse" />
              <span>Calculadora & Briefing Inteligente</span>
            </div>
            <h2 className="display-md mt-2 text-[clamp(20px,2.5vw,30px)]">
              {step === 1 && "1. Nicho & Serviço Principal"}
              {step === 2 && "2. Âmbito & Módulos"}
              {step === 3 && "3. Resumo & Proposta Instantânea"}
            </h2>
          </div>
          <CurrencySelector />
        </div>

        {/* Barra de Progresso Visual das 3 Etapas */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          {[
            { num: 1, label: "1. Identificação", short: "Nicho" },
            { num: 2, label: "2. Âmbito & Módulos", short: "Âmbito" },
            { num: 3, label: "3. Proposta & Envio", short: "Proposta" },
          ].map((s) => {
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num as 1 | 2 | 3)}
                data-cursor="link"
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl py-2 px-2 text-[12px] font-semibold transition-all border",
                  active
                    ? "border-accent bg-accent/[0.07] text-accent shadow-sm ring-1 ring-accent/25"
                    : completed
                    ? "border-fg/20 bg-fg/5 text-fg"
                    : "border-fg/5 bg-fg/[0.02] text-muted/60 hover:text-muted"
                )}
              >
                {completed ? (
                  <CheckCircle2 size={14} className="text-accent shrink-0" />
                ) : (
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                      active ? "bg-accent text-white" : "bg-fg/10 text-muted"
                    )}
                  >
                    {s.num}
                  </span>
                )}
                <span className="truncate text-[10px] sm:hidden">{s.short}</span>
                <span className="truncate hidden sm:inline">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conteúdo Dinâmico das 3 Etapas com Animação Fluida */}
      <AnimatePresence mode="wait">
        {/* ETAPA 1: Identificação do Nicho & Serviço */}
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-6"
          >
            {/* Nicho de Negócio / Indústria */}
            <IndustrySelector
              value={selectedIndustry}
              onChange={handleCategoryChange}
            />

            {/* Serviço Principal */}
            <div>
              <label className="eyebrow mb-3 block text-muted">Serviço Principal Desejado</label>
              <div className="grid gap-3 sm:grid-cols-2">
                {SERVICES.map((s) => {
                  const active = serviceId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setServiceId(s.id)}
                      data-cursor="link"
                      className={cn(
                        "flex flex-col justify-between rounded-2xl border p-4.5 text-left transition-all duration-200",
                        active
                          ? "border-accent bg-accent/[0.05] ring-1 ring-accent/25 shadow-md"
                          : "hairline bg-fg/[0.02] hover:border-fg/30 hover:bg-fg/[0.04]"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[14.5px] font-bold text-fg">{s.name}</span>
                        {active && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-white">
                            <Check size={12} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{s.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Botão de Avanço para Etapa 2 */}
            <div className="mt-4 flex items-center justify-end border-t hairline pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                data-cursor="cta"
                className="group flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-accent px-7 text-[14px] font-bold text-white transition-all hover:bg-fg active:scale-95 shadow-md shadow-accent/20"
              >
                <span>Continuar para Etapa 2 (Âmbito & Módulos)</span>
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ETAPA 2: Âmbito, Módulos sugeridos & Personalização */}
        {step === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-6"
          >
            {/* Módulos sugeridos & Perguntas do Nicho */}
            {selectedCategory && (
              <div className="rounded-2xl border border-fg/10 bg-white p-4.5 text-[13px] shadow-md ring-1 ring-fg/5 text-fg">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[13.5px] font-extrabold text-accent">
                    <Sparkles size={16} className="text-accent shrink-0" />
                    <span>
                      Módulos sugeridos para <strong className="underline decoration-accent/40">{selectedCategory.name}</strong>:
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNicheDetails(!showNicheDetails)}
                    data-cursor="link"
                    className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/[0.05] px-3 py-1 text-[11.5px] font-bold text-accent transition-colors hover:bg-accent/10"
                  >
                    <span>{showNicheDetails ? "Ocultar Opções" : "Personalizar Módulos"}</span>
                    <ChevronDown
                      size={14}
                      className={cn("transition-transform duration-200 text-accent", showNicheDetails && "rotate-180")}
                    />
                  </button>
                </div>

                {/* Exibição padrão de módulos ativos */}
                {!showNicheDetails && (
                  <div className="mt-3.5 flex flex-wrap gap-2 border-t border-fg/10 pt-3">
                    {selectedCategory.suggestedFeatures.map((feat) => {
                      const active = selectedModules.includes(feat);
                      return (
                        <span
                          key={feat}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-bold shadow-sm transition-all",
                            active
                              ? "bg-fg/[0.03] border-fg/10 text-fg"
                              : "bg-fg/[0.03] border-fg/10 text-muted/60 line-through"
                          )}
                        >
                          <Check
                            size={14}
                            className={cn(active ? "text-accent opacity-100" : "text-muted/40 opacity-40")}
                            strokeWidth={3}
                          />
                          <span>{feat}</span>
                        </span>
                      );
                    })}
                  </div>
                )}

                <AnimatePresence>
                  {showNicheDetails && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 border-t border-fg/10 pt-3">
                        <label className="eyebrow mb-2 block text-accent text-[11px] font-bold uppercase tracking-wider">
                          Módulos Ativos (Clica para Ativar / Desativar):
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {selectedCategory.suggestedFeatures.map((feat) => {
                            const active = selectedModules.includes(feat);
                            return (
                              <button
                                key={feat}
                                type="button"
                                onClick={() =>
                                  setSelectedModules((prev) =>
                                    prev.includes(feat)
                                      ? prev.filter((f) => f !== feat)
                                      : [...prev, feat]
                                  )
                                }
                                data-cursor="link"
                                className={cn(
                                  "flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-bold transition-all shadow-sm",
                                  active
                                    ? "bg-fg/[0.03] border-fg/25 text-fg ring-1 ring-fg/20"
                                    : "bg-fg/[0.05] border-fg/10 text-muted/60 opacity-60 hover:opacity-100"
                                )}
                              >
                                <Check
                                  size={14}
                                  className={cn("transition-opacity", active ? "text-accent opacity-100" : "text-muted/40 opacity-30")}
                                  strokeWidth={3}
                                />
                                <span>{feat}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {selectedCategory.specificQuestions && selectedCategory.specificQuestions.length > 0 && (
                        <div className="mt-4 space-y-3 border-t border-fg/10 pt-3">
                          {selectedCategory.specificQuestions.map((q, idx) => (
                            <div key={idx}>
                              <p className="text-[12.5px] font-bold text-fg mb-1.5">
                                {q.question}
                              </p>
                              <div className="grid gap-1.5 sm:grid-cols-1">
                                {q.options.map((opt) => {
                                  const isSelected = nicheAnswers[q.question] === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        setNicheAnswers((prev) => ({ ...prev, [q.question]: opt }))
                                      }
                                      data-cursor="link"
                                      className={cn(
                                        "flex items-center justify-between rounded-xl border p-2.5 text-left text-[12px] font-bold transition-all",
                                        isSelected
                                          ? "border-accent bg-accent/[0.05] text-fg ring-1 ring-accent/25 shadow-sm"
                                          : "border-fg/10 bg-fg/[0.03] text-muted hover:bg-fg/[0.05] hover:text-fg"
                                      )}
                                    >
                                      <span>{opt}</span>
                                      {isSelected && (
                                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-accent text-white">
                                          <Check size={11} strokeWidth={3} />
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Âmbito & Nº de Páginas */}
            <div>
              <label className="eyebrow mb-2.5 block text-muted">Âmbito & Nº de Páginas</label>
              <div className="grid gap-2 sm:grid-cols-4">
                {PAGES_OPTIONS.map((p) => {
                  const active = pagesId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPagesId(p.id)}
                      data-cursor="link"
                      className={cn(
                        "rounded-xl border p-3 text-center text-[13px] font-semibold transition-all duration-200",
                        active
                          ? "border-accent bg-accent/[0.06] text-accent ring-1 ring-accent/25"
                          : "hairline bg-fg/[0.02] text-muted hover:border-fg/30 hover:text-fg"
                      )}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prazo Pretendido */}
            <div>
              <label className="eyebrow mb-2.5 block text-muted">Prazo Pretendido</label>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {TIMELINES.map((t) => {
                  const active = timelineId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTimelineId(t.id)}
                      data-cursor="link"
                      className={cn(
                        "rounded-xl border p-3 text-left transition-all duration-200",
                        active
                          ? "border-accent/50 bg-accent/[0.05] text-fg ring-1 ring-accent/20"
                          : "hairline bg-fg/[0.02] text-muted hover:border-fg/30"
                      )}
                    >
                      <p className="text-[13px] font-semibold text-fg">{t.label}</p>
                      <p className="text-[11px] text-muted">{t.labelDays}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Extras Opcionais */}
            <div>
              <label className="eyebrow mb-2.5 block text-muted">Extras Opcionais</label>
              <div className="grid gap-2 sm:grid-cols-2">
                {EXTRAS.map((e) => {
                  const active = selectedExtras.includes(e.id);
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => toggleExtra(e.id)}
                      data-cursor="link"
                      className={cn(
                        "flex items-center justify-between rounded-xl border p-3 text-left transition-all duration-200",
                        active
                          ? "border-accent/40 bg-accent/[0.05] text-fg"
                          : "hairline bg-fg/[0.015] text-muted hover:border-fg/30"
                      )}
                    >
                      <span className="text-[12.5px] font-medium">{e.label}</span>
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                          active ? "border-accent bg-accent text-white" : "border-muted/40"
                        )}
                      >
                        {active && <Check size={11} strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Botões de Navegação Etapa 2 */}
            <div className="mt-4 flex items-center justify-between border-t hairline pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                data-cursor="link"
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border hairline bg-fg/5 px-5 text-[13px] font-semibold text-fg transition-colors hover:bg-fg hover:text-bg"
              >
                <ArrowLeft size={15} />
                <span>← Voltar à Etapa 1</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                data-cursor="cta"
                className="group flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-accent px-7 text-[14px] font-bold text-white transition-all hover:bg-fg active:scale-95 shadow-md shadow-accent/20"
              >
                <span>Ver Resumo & Estimativa (Etapa 3)</span>
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </motion.div>
        )}

        {/* ETAPA 3: Resumo & Envio Directo (WhatsApp / Email) */}
        {step === 3 && (
          <motion.div
            key="step-3"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-6"
          >
            {/* Card Principal de Resultado de Investimento */}
            <div className="relative overflow-hidden rounded-3xl bg-fg p-6 text-bg shadow-[0_30px_80px_-40px_rgba(17,17,17,0.65)] md:p-8">
              <div className="absolute inset-x-0 top-0 h-[3px] bg-accent" />
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <span className="eyebrow flex items-center gap-1.5 text-[13px] font-bold text-white/50">
                  <Sparkles size={16} className="text-[#8FA0FF]" /> Estimativa Instantânea Calculada
                </span>
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/70">
                  {selectedService.name} {selectedIndustry ? `· ${selectedIndustry}` : ""}
                </span>
              </div>

              {/* Saída de Preço */}
              <div className="mt-6 flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
                    Investimento Estimado Previsto
                  </span>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <motion.span
                      key={calculation.priceLowEUR}
                      initial={{ opacity: 0.7, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="serif-display text-[clamp(38px,5vw,60px)] leading-none tracking-tight text-bg"
                    >
                      {formatPrice(calculation.priceLowEUR)}
                    </motion.span>
                    <span className="text-[18px] font-medium text-white/40">
                      – {formatPrice(calculation.priceHighEUR)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
                  <Clock size={20} className="shrink-0 text-[#8FA0FF]" />
                  <div>
                    <p className="text-[13.5px] font-bold text-white">
                      ~{calculation.estimatedDays} dias úteis
                    </p>
                    <p className="text-[11px] text-white/40">Prazo estimado de entrega</p>
                  </div>
                </div>
              </div>

              {/* Resumo Executivo da Proposta */}
              <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-fg/10 bg-white p-4.5 text-[13px] shadow-md ring-1 ring-fg/5 text-fg">
                <p className="eyebrow text-accent font-extrabold tracking-wider mb-1 text-[12px] uppercase">
                  Resumo da Proposta:
                </p>
                <div className="flex justify-between border-b border-fg/10 pb-2">
                  <span className="text-accent font-semibold">Serviço:</span>
                  <span className="font-bold text-fg">{selectedService.name}</span>
                </div>
                {selectedIndustry && (
                  <div className="flex justify-between border-b border-fg/10 pb-2">
                    <span className="text-accent font-semibold">Nicho / Indústria:</span>
                    <span className="font-bold text-fg">{selectedIndustry}</span>
                  </div>
                )}
                {selectedModules.length > 0 && (
                  <div className="flex justify-between border-b border-fg/10 pb-2">
                    <span className="text-accent font-semibold">Módulos sugeridos:</span>
                    <span className="font-bold text-fg max-w-[32ch] text-right truncate">
                      {selectedModules.join(", ")}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-b border-fg/10 pb-2">
                  <span className="text-accent font-semibold">Âmbito:</span>
                  <span className="font-bold text-fg">{selectedPages.label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-accent font-semibold">Prazo:</span>
                  <span className="font-bold text-fg">{selectedTimeline.label}</span>
                </div>
              </div>
            </div>

            {/* Botões de Ação Directa em Destaque */}
            <div className="flex flex-col gap-3">
              {site.whatsapp && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track("link_click", `Calculator WhatsApp — ${selectedService.name}`)}
                  data-cursor="cta"
                  className="group flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-accent px-6 text-[15px] font-black text-white transition-all hover:bg-fg active:scale-95 shadow-xl shadow-accent/25"
                >
                  <MessageCircle size={20} className="fill-white" />
                  <span>Enviar Orçamento Formatado no WhatsApp</span>
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </a>
              )}

              <div className="grid grid-cols-2 gap-3">
                <a
                  href={mailHref}
                  onClick={() => track("link_click", `Calculator Email — ${selectedService.name}`)}
                  data-cursor="link"
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-full border hairline bg-fg/5 px-4 text-[13.5px] font-bold text-fg transition-colors hover:bg-fg hover:text-bg"
                >
                  <Mail size={16} /> <span>Enviar por Email</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopySummary}
                  data-cursor="link"
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-full border hairline bg-fg/5 px-4 text-[13.5px] font-bold text-fg transition-colors hover:bg-fg hover:text-bg"
                >
                  <Copy size={16} /> <span>Copiar Proposta</span>
                </button>
              </div>
            </div>

            {/* Botão de Retrocesso */}
            <div className="mt-2 flex items-center justify-start border-t hairline pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                data-cursor="link"
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-full border hairline bg-fg/5 px-5 text-[13px] font-semibold text-fg transition-colors hover:bg-fg hover:text-bg"
              >
                <ArrowLeft size={15} />
                <span>← Alterar Opções (Etapa 2)</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  if (isModal) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-fg/40 p-4 backdrop-blur-md md:p-8"
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Calculadora de orçamento"
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="grain relative my-auto w-full max-w-3xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-bg p-6 text-fg shadow-2xl outline-none md:p-10"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border hairline transition-colors hover:bg-fg hover:text-bg"
              aria-label="Fechar"
            >
              <X size={18} />
            </button>
            {bodyContent}
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  return bodyContent;
}
