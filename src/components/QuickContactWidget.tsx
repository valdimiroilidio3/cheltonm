import { AnimatePresence, motion } from "motion/react";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { MessageCircle, Mail, X, Calculator } from "lucide-react";
import { useSite } from "@/admin/store";
import { CopyEmailButton } from "@/components/Toast";

/* O cálculo de orçamento só é descarregado quando o widget é aberto. */
const loadCalculator = () => import("@/components/BudgetCalculator");
const BudgetCalculator = lazy(() =>
  loadCalculator().then((m) => ({ default: m.BudgetCalculator })),
);

export function QuickContactWidget() {
  const site = useSite();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [inContact, setInContact] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  /* The calculator trigger lives inside the panel, which closes as the modal
     opens — so its focus cannot be restored automatically. Return focus to
     the floating button instead of dropping it on <body>. */
  const closeCalculator = () => {
    setShowCalc(false);
    window.setTimeout(() => triggerRef.current?.focus({ preventScroll: true }), 0);
  };

  useEffect(() => {
    if (location.pathname !== "/") {
      setInContact(false);
      return;
    }
    const el = document.getElementById("contact");
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setInContact(entry.isIntersecting);
        if (entry.isIntersecting) setOpen(false);
      },
      { threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [location.pathname]);

  /* Warm the calculator chunk as soon as the panel opens, so the
     modal appears instantly when the visitor taps “Calculadora”. */
  useEffect(() => {
    if (open) void loadCalculator();
  }, [open]);

  if (site.widgetEnabled === false) return null;

  const whatsappNumber = (site.whatsapp || "").replace(/[^0-9]/g, "");
  const defaultMsg = site.whatsappMsg || "Olá Chelton! Vi o teu portfólio e gostaria de falar sobre um projeto.";
  const waUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(defaultMsg)}`
    : `mailto:${site.email}`;

  return (
    <>
      <AnimatePresence>
        {!inContact && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed bottom-6 right-6 z-50 flex flex-col items-end"
          >
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className="pointer-events-auto mb-3 w-[340px] rounded-2xl border border-white/12 bg-[#0a0c18]/95 p-5 text-bg shadow-2xl backdrop-blur-xl ring-1 ring-white/10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-70"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-accent"></span>
                  </span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-bg">{site.name}</p>
                    <p className="text-[11px] font-medium text-[#9db0ff]">
                      {site.availabilityOpen ? site.availability : "Online agora"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full p-1 text-bg/50 transition hover:bg-white/10 hover:text-bg"
                  aria-label="Fechar"
                >
                  <X size={15} />
                </button>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-bg/65">
                Tens um projeto em mente ou queres discutir uma ideia? Vamos conversar!
              </p>

              <div className="mt-4 flex flex-col gap-2">
                {whatsappNumber && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#2f4bff] active:scale-[0.98]"
                  >
                    <MessageCircle size={17} className="fill-current" /> Conversar no WhatsApp
                  </a>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`mailto:${site.email}?subject=${encodeURIComponent("Proposta de Projeto")}`}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[12.5px] font-medium text-bg transition hover:bg-white/10 active:scale-[0.98]"
                  >
                    <Mail size={15} /> <span>Email</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setShowCalc(true);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[12.5px] font-semibold text-[#9db0ff] transition hover:bg-white/10 active:scale-[0.98]"
                  >
                    <Calculator size={15} /> <span>Calculadora</span>
                  </button>
                </div>

                <div className="mt-1 flex justify-center">
                  <CopyEmailButton email={site.email} label="Copiar Email" showAddress className="border-white/10 text-bg/60 hover:text-bg hover:bg-white/10 text-[12px] py-1" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Trigger Button */}
        <motion.button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? "Fechar contactos rápidos" : "Abrir contactos rápidos"}
          aria-expanded={open}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0a0c18] px-4 py-3 text-bg shadow-xl backdrop-blur-md transition-shadow hover:shadow-2xl"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-70"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-accent"></span>
          </span>
          <span className="hidden text-[13px] font-medium tracking-tight sm:inline">Falar no WhatsApp</span>
          <MessageCircle size={18} className="text-[#9db0ff]" />
        </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {showCalc && (
        <Suspense fallback={null}>
          <BudgetCalculator isModal onClose={closeCalculator} />
        </Suspense>
      )}
    </>
  );
}
