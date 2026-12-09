import { ArrowRight, ArrowLeft, Check, CheckCircle2, Mail, MessageCircle, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCms, useSite } from "@/admin/store";
import { useCurrency, CurrencySelector } from "@/lib/currency";
import { easeExpo, springs } from "@/lib/motion";
import { useFocusTrap } from "@/lib/hooks";
import { cn } from "@/utils/cn";
import { IndustrySelector } from "@/components/IndustrySelector";
import type { IndustryCategory } from "@/data/industries";

const TYPES = ["Landing Page", "Website Completo", "UI/UX & Prototipagem", "Branding", "Outro"];
const TIMELINES = ["O quanto antes", "1–2 semanas", "1 mês", "Só a explorar"];

function Chips({
  options,
  value,
  onChange,
  label,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <fieldset>
      <legend className="eyebrow mb-2.5 text-muted">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = value === o;
          return (
            <button
              key={o}
              type="button"
              onClick={() => onChange(active ? "" : o)}
              aria-pressed={active}
              data-cursor="link"
              className={cn(
                "relative rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all duration-200",
                active
                  ? "border-accent/60 bg-accent/10 text-accent ring-1 ring-accent/25"
                  : "hairline text-muted hover:border-fg/40 hover:text-fg",
              )}
            >
              {active && (
                <motion.span
                  layoutId={`chip-${label}`}
                  className="absolute inset-0 -z-10 rounded-full bg-accent/10"
                  transition={springs.snappy}
                />
              )}
              {o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function StartProjectDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const site = useSite();
  const { track } = useCms();
  const { formatPrice } = useCurrency();
  const dialogRef = useRef<HTMLDivElement>(null);

  /* Wizard Step state: 1 (Identificação & Nicho), 2 (Escopo & Módulos), 3 (Detalhes & Envio) */
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [sent, setSent] = useState(false);
  const [leadId, setLeadId] = useState("");
  const [submitError, setSubmitError] = useState("");

  const [selectedCategory, setSelectedCategory] = useState<IndustryCategory | null>(null);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    projectType: "Website Completo",
    budget: `${formatPrice(150)} – ${formatPrice(250)}`,
    timeline: "1–2 semanas",
    message: "",
    website: "",
  });

  const budgets = [
    `${formatPrice(29.99)} – ${formatPrice(99.99)}`,
    `${formatPrice(150)} – ${formatPrice(250)}`,
    `${formatPrice(250)} – ${formatPrice(400)}+`,
    "Sob Consulta",
  ];

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setSent(false);
    setLeadId("");
    setSubmitError("");
    setSelectedCategory(null);
    setSelectedModules([]);
    setForm({
      name: "",
      email: "",
      phone: "",
      company: "",
      projectType: "Website Completo",
      budget: `${formatPrice(150)} – ${formatPrice(250)}`,
      timeline: "1–2 semanas",
      message: "",
      website: "",
    });
    track("cta_click", "Começar uma conversa");
    const timer = window.setTimeout(() => dialogRef.current?.focus({ preventScroll: true }), 60);
    return () => window.clearTimeout(timer);
  }, [open, track]);

  useFocusTrap(dialogRef, open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open, onClose]);

  const handleCategorySelect = (cat: IndustryCategory) => {
    setSelectedCategory(cat);
    setSelectedModules(cat.suggestedFeatures || []);
    if (!form.company) {
      set("company", cat.name);
    }
  };

  const isStep1Valid = Boolean(
    form.name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())
  );

  const modulesText = selectedModules.length ? selectedModules.join(", ") : "";

  const waText = `Olá Chelton! Sou ${form.name}${form.company ? ` da ${form.company}` : ""}.
• Serviço: ${form.projectType || "—"}
${selectedCategory ? `• Nicho: ${selectedCategory.name}\n` : ""}${modulesText ? `• Módulos: ${modulesText}\n` : ""}• Orçamento: ${form.budget || "—"}
• Prazo: ${form.timeline || "—"}

${form.message}`;

  const waHref = `https://wa.me/${site.whatsapp.replace(/[^\d]/g, "")}?text=${encodeURIComponent(waText)}`;
  const mailHref = `mailto:${site.email}?subject=${encodeURIComponent(
    `Novo projeto — ${form.name}${form.company ? ` (${form.company})` : ""}`,
  )}&body=${encodeURIComponent(waText)}`;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isStep1Valid || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const response = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead: { ...form, modules: selectedModules, niche: selectedCategory?.name },
          website: form.website,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error("notification_failed");

      track("lead_created", form.projectType || "—");
      setLeadId(result.leadId || "");
      setIsSubmitting(false);
      setSent(true);
    } catch {
      setIsSubmitting(false);
      setSubmitError("Não foi possível enviar o pedido. Tenta novamente ou fala diretamente no WhatsApp.");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-fg/40 p-4 backdrop-blur-md md:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Iniciar Projeto em 3 Etapas"
            tabIndex={-1}
            className="grain relative my-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-bg text-fg shadow-2xl outline-none"
            initial={{ opacity: 0, y: 24, scale: 0.97, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 280, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              data-cursor="link"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border hairline transition-colors hover:bg-fg hover:text-bg"
            >
              <X size={16} />
            </button>

            <AnimatePresence mode="wait">
              {!sent ? (
                <motion.form
                  key="form-steps"
                  onSubmit={submit}
                  className="p-6 md:p-9"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {/* Header & Indicador de Progresso das 3 Etapas */}
                  <div className="border-b hairline pb-5 mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 pr-10">
                      <div className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-accent/25 bg-accent/[0.06] px-3 py-1 text-[11.5px] font-semibold text-accent">
                        <Sparkles size={13} />
                        <span>Briefing em 3 etapas</span>
                      </div>
                      <CurrencySelector />
                    </div>

                    <h2 className="display-md mt-2 text-[clamp(22px,3vw,34px)]">
                      {step === 1 && "1. Identificação & Nicho de Negócio"}
                      {step === 2 && "2. Escopo, Módulos & Orçamento"}
                      {step === 3 && "3. Detalhes & Envio da Proposta"}
                    </h2>

                    {/* Barra de Passos */}
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {[
                        { num: 1, label: "1. Identificação", short: "Nicho" },
                        { num: 2, label: "2. Escopo & Módulos", short: "Escopo" },
                        { num: 3, label: "3. Proposta & Envio", short: "Envio" },
                      ].map((s) => {
                        const active = step === s.num;
                        const completed = step > s.num;
                        return (
                          <button
                            key={s.num}
                            type="button"
                            onClick={() => {
                              if (s.num === 1 || isStep1Valid) setStep(s.num as 1 | 2 | 3);
                            }}
                            data-cursor="link"
                            className={cn(
                              "flex items-center justify-center gap-1.5 rounded-xl border py-2 px-2 text-[11.5px] font-semibold transition-all",
                              active
                                ? "border-accent/60 bg-accent/10 text-accent shadow-sm ring-1 ring-accent/30"
                                : completed
                                ? "border-fg/20 bg-fg/5 text-fg"
                                : "border-fg/5 bg-fg/[0.02] text-muted/60"
                            )}
                          >
                            {completed ? (
                              <CheckCircle2 size={13} className="text-accent shrink-0" />
                            ) : (
                              <span
                                className={cn(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9.5px] font-bold",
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

                  {/* Conteúdo Dinâmico por Etapas */}
                  <AnimatePresence mode="wait">
                    {/* ETAPA 1: Identificação & Nicho */}
                    {step === 1 && (
                      <motion.div
                        key="dialog-step-1"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        transition={{ duration: 0.2 }}
                        className="flex flex-col gap-6"
                      >
                        <div className="grid gap-4 sm:grid-cols-2">
                          <label className="block">
                            <span className="eyebrow mb-1.5 block text-muted">Nome Completo *</span>
                            <input
                              type="text"
                              required
                              name="name"
                              autoComplete="name"
                              value={form.name}
                              onChange={(e) => set("name", e.target.value)}
                              placeholder="Seu nome"
                              className="w-full border-b hairline bg-transparent pb-2 text-[15px] outline-none transition-colors focus:border-fg"
                            />
                          </label>

                          <label className="block">
                            <span className="eyebrow mb-1.5 block text-muted">E-mail de Contacto *</span>
                            <input
                              type="email"
                              required
                              name="email"
                              autoComplete="email"
                              inputMode="email"
                              value={form.email}
                              onChange={(e) => set("email", e.target.value)}
                              placeholder="seu.email@exemplo.com"
                              className="w-full border-b hairline bg-transparent pb-2 text-[15px] outline-none transition-colors focus:border-fg"
                            />
                          </label>

                          <label className="block">
                            <span className="eyebrow mb-1.5 block text-muted">Telefone / WhatsApp</span>
                            <input
                              type="tel"
                              name="phone"
                              autoComplete="tel"
                              inputMode="tel"
                              value={form.phone}
                              onChange={(e) => set("phone", e.target.value)}
                              placeholder="+351 ... ou +258 ..."
                              className="w-full border-b hairline bg-transparent pb-2 text-[15px] outline-none transition-colors focus:border-fg"
                            />
                          </label>

                          <label className="block">
                            <span className="eyebrow mb-1.5 block text-muted">Nome da Empresa / Marca</span>
                            <input
                              type="text"
                              name="company"
                              autoComplete="organization"
                              value={form.company}
                              onChange={(e) => set("company", e.target.value)}
                              placeholder="Ex: Cafetaria Central"
                              className="w-full border-b hairline bg-transparent pb-2 text-[15px] outline-none transition-colors focus:border-fg"
                            />
                          </label>
                        </div>

                        {/* Selector do Nicho de Negócio */}
                        <div className="mt-2">
                          <IndustrySelector
                            value={selectedCategory?.name || form.company}
                            onChange={handleCategorySelect}
                          />
                        </div>

                        {/* Botão para Avançar para Etapa 2 */}
                        <div className="mt-4 flex items-center justify-end border-t hairline pt-4">
                          <button
                            type="button"
                            disabled={!isStep1Valid}
                            onClick={() => setStep(2)}
                            data-cursor="cta"
                            className="group flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-accent px-6 text-[14px] font-semibold text-white transition-all hover:bg-[#1630d6] active:scale-95 disabled:opacity-40 shadow-md shadow-accent/20"
                          >
                            <span>Avançar para Escopo & Módulos (Etapa 2)</span>
                            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {/* ETAPA 2: Escopo, Módulos & Orçamento */}
                    {step === 2 && (
                      <motion.div
                        key="dialog-step-2"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        transition={{ duration: 0.2 }}
                        className="flex flex-col gap-6"
                      >
                        {/* Chips de Serviço */}
                        <Chips
                          label="Tipo de projeto principal"
                          options={TYPES}
                          value={form.projectType}
                          onChange={(v) => set("projectType", v)}
                        />

                        {/* Módulos Sugeridos por IA caso haja Nicho Selecionado (Fundo branco, título verde, ícones azuis, texto preto intenso) */}
                        {selectedCategory && (
                          <div className="rounded-2xl border border-accent/20 bg-accent/[0.035] p-4 text-[13px]">
                            <div className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-accent">
                              <Sparkles size={15} className="shrink-0" />
                              <span>Módulos sugeridos para {selectedCategory.name}:</span>
                            </div>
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
                                    className={cn(
                                      "flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-bold transition-all shadow-sm",
                                      active
                                        ? "bg-accent/[0.06] border-accent/35 text-fg ring-1 ring-accent/20"
                                        : "bg-fg/[0.03] border-fg/10 text-muted opacity-70 hover:opacity-100"
                                    )}
                                  >
                                    <Check
                                      size={14}
                                      className={cn("transition-opacity", active ? "text-accent opacity-100" : "text-fg/20 opacity-30")}
                                      strokeWidth={3}
                                    />
                                    <span>{feat}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <Chips
                          label="Orçamento previsto"
                          options={budgets}
                          value={form.budget}
                          onChange={(v) => set("budget", v)}
                        />

                        <Chips
                          label="Prazo pretendido"
                          options={TIMELINES}
                          value={form.timeline}
                          onChange={(v) => set("timeline", v)}
                        />

                        {/* Navegação Etapa 2 */}
                        <div className="mt-4 flex items-center justify-between border-t hairline pt-4">
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            data-cursor="link"
                            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border hairline bg-fg/5 px-4 text-[13px] font-semibold text-fg transition-colors hover:bg-fg hover:text-bg"
                          >
                            <ArrowLeft size={15} />
                            <span>← Voltar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setStep(3)}
                            data-cursor="cta"
                            className="group flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-accent px-6 text-[14px] font-semibold text-white transition-all hover:bg-[#1630d6] active:scale-95 shadow-md shadow-accent/20"
                          >
                            <span>Ver Resumo & Finalizar (Etapa 3)</span>
                            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {/* ETAPA 3: Detalhes & Envio */}
                    {step === 3 && (
                      <motion.div
                        key="dialog-step-3"
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        transition={{ duration: 0.2 }}
                        className="flex flex-col gap-5"
                      >
                        <label className="block">
                          <span className="eyebrow mb-2 block text-muted">Sobre o Projeto / Observações</span>
                          <textarea
                            value={form.message}
                            onChange={(e) => set("message", e.target.value)}
                            rows={3}
                            maxLength={4000}
                            placeholder="Em poucas palavras, descreve os objetivos principais..."
                            className="w-full resize-y border-b hairline bg-transparent pb-2 text-[15px] leading-relaxed outline-none transition-colors placeholder:text-muted/50 focus:border-fg"
                          />
                        </label>

                        {/* Card de Resumo da Proposta (Fundo Branco, Título Verde, Textos Azul e Preto) */}
                        <div className="rounded-2xl border border-accent/20 bg-accent/[0.035] p-4.5 text-[13px]">
                          <p className="eyebrow mb-2.5 text-[10px] uppercase tracking-wider text-accent">
                            Resumo da proposta
                          </p>
                          <div className="space-y-1.5 leading-relaxed">
                            <p>
                              <span className="font-medium text-accent">Cliente:</span>{" "}
                              <span className="font-semibold text-fg">{form.name}</span>{" "}
                              <span className="font-medium text-muted">({form.email})</span>
                            </p>
                            {form.company && (
                              <p>
                                <span className="font-medium text-accent">Empresa / Nicho:</span>{" "}
                                <span className="font-semibold text-fg">{form.company}</span>
                              </p>
                            )}
                            <p>
                              <span className="font-medium text-accent">Serviço:</span>{" "}
                              <span className="font-semibold text-fg">{form.projectType}</span>
                            </p>
                            <p>
                              <span className="font-medium text-accent">Orçamento:</span>{" "}
                              <span className="font-semibold text-fg">{form.budget}</span>
                            </p>
                            <p>
                              <span className="font-medium text-accent">Prazo:</span>{" "}
                              <span className="font-semibold text-fg">{form.timeline}</span>
                            </p>
                            {selectedModules.length > 0 && (
                              <p>
                                <span className="font-medium text-accent">Módulos:</span>{" "}
                                <span className="font-semibold text-fg">{selectedModules.join(", ")}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Honeypot anti-spam */}
                        <label aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
                          <span>Website</span>
                          <input
                            tabIndex={-1}
                            autoComplete="off"
                            value={form.website}
                            onChange={(e) => set("website", e.target.value)}
                          />
                        </label>

                        {submitError && (
                          <p role="alert" className="rounded-lg border border-red-900/20 bg-red-900/[0.04] px-4 py-2.5 text-[13px] text-red-900">
                            {submitError}
                          </p>
                        )}

                        {/* Botões de Ação Final */}
                        <div className="mt-2 flex flex-col gap-3">
                          <motion.button
                            type="submit"
                            disabled={!isStep1Valid || isSubmitting}
                            data-cursor="cta"
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                            className="group flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-[15px] font-semibold text-white shadow-lg shadow-accent/20 disabled:opacity-40"
                          >
                            {isSubmitting ? (
                              <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                <span>A Enviar Pedido...</span>
                              </>
                            ) : (
                              <>
                                <span>Enviar Pedido Oficial de Orçamento</span>
                                <ArrowRight size={17} strokeWidth={2} className="transition-transform group-hover:translate-x-1" />
                              </>
                            )}
                          </motion.button>

                          <div className="grid grid-cols-2 gap-2">
                            {site.whatsapp && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                data-cursor="link"
                                onClick={() => track("link_click", "WhatsApp")}
                                className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border hairline bg-fg/5 px-4 text-[13px] font-bold text-fg transition-colors hover:bg-fg hover:text-bg"
                              >
                                <MessageCircle size={15} /> <span>Abrir WhatsApp</span>
                              </a>
                            )}
                            <a
                              href={mailHref}
                              data-cursor="link"
                              onClick={() => track("link_click", "Email")}
                              className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border hairline bg-fg/5 px-4 text-[13px] font-bold text-fg transition-colors hover:bg-fg hover:text-bg"
                            >
                              <Mail size={15} /> <span>Enviar por Email</span>
                            </a>
                          </div>
                        </div>

                        {/* Botão para Voltar à Etapa 2 */}
                        <div className="mt-2 flex items-center justify-start border-t hairline pt-3">
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            data-cursor="link"
                            className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border hairline bg-fg/5 px-4 text-[12.5px] font-semibold text-fg transition-colors hover:bg-fg hover:text-bg"
                          >
                            <ArrowLeft size={14} />
                            <span>← Alterar Opções (Etapa 2)</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.form>
              ) : (
                <motion.div
                  key="done"
                  className="p-6 md:p-10"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: easeExpo }}
                >
                  <motion.span
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white"
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 360, damping: 20 }}
                  >
                    <Check size={26} strokeWidth={3} />
                  </motion.span>

                  <h2 className="display-md mt-6 text-[clamp(26px,4vw,40px)]">
                    Pedido Recebido, {form.name.split(" ")[0]}!
                  </h2>
                  <p className="body-lg mt-3 max-w-[46ch] text-muted text-[15px]">
                    Obrigado. Responderei normalmente em até 24 horas com uma proposta formal.
                  </p>
                  {leadId && (
                    <p className="mt-3 text-[13px] text-muted">
                      Referência: <span className="font-mono font-bold text-fg">{leadId}</span>
                    </p>
                  )}

                  <div className="mt-8 flex flex-wrap gap-3">
                    {site.whatsapp && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-cursor="cta"
                        onClick={() => track("link_click", "WhatsApp")}
                        className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full bg-accent px-6 text-[14.5px] font-semibold text-white transition-transform hover:scale-[1.02] active:scale-95"
                      >
                        <MessageCircle size={18} /> Continuar no WhatsApp
                      </a>
                    )}
                    <a
                      href={mailHref}
                      data-cursor="cta"
                      onClick={() => track("link_click", "Email")}
                      className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full border hairline px-6 text-[14.5px] font-bold transition-colors hover:bg-fg hover:text-bg"
                    >
                      <Mail size={18} /> Enviar Email Directo
                    </a>
                    <button
                      type="button"
                      onClick={onClose}
                      data-cursor="link"
                      className="inline-flex min-h-[50px] items-center px-4 text-[14px] text-muted transition-colors hover:text-fg font-medium"
                    >
                      Fechar
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
