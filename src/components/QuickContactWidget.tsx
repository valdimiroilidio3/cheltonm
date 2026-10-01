import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { MessageCircle, Mail, X, Calculator } from "lucide-react";
import { useSite } from "@/admin/store";
import { CopyEmailButton } from "@/components/Toast";
import { BudgetCalculator } from "@/components/BudgetCalculator";

export function QuickContactWidget() {
  const site = useSite();
  const [open, setOpen] = useState(false);
  const [showCalc, setShowCalc] = useState(false);

  if (site.widgetEnabled === false) return null;

  const whatsappNumber = (site.whatsapp || "").replace(/[^0-9]/g, "");
  const defaultMsg = site.whatsappMsg || "Olá Chelton! Vi o teu portfólio e gostaria de falar sobre um projeto.";
  const waUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(defaultMsg)}`
    : `mailto:${site.email}`;

  return (
    <>
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none">
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className="pointer-events-auto mb-3 w-[340px] rounded-2xl border border-white/20 bg-zinc-950/95 p-5 text-white shadow-2xl backdrop-blur-xl ring-1 ring-white/10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                  </span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-white">{site.name}</p>
                    <p className="text-[11px] text-emerald-400 font-medium">
                      {site.availabilityOpen ? site.availability : "Online agora"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-full p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                  aria-label="Fechar"
                >
                  <X size={15} />
                </button>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-zinc-300">
                Tens um projeto em mente ou queres discutir uma ideia? Vamos conversar!
              </p>

              <div className="mt-4 flex flex-col gap-2">
                {whatsappNumber && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-[13.5px] font-semibold text-zinc-950 transition hover:bg-emerald-400 active:scale-[0.98]"
                  >
                    <MessageCircle size={17} className="fill-zinc-950" /> Conversar no WhatsApp
                  </a>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={`mailto:${site.email}?subject=${encodeURIComponent("Proposta de Projeto")}`}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[12.5px] font-medium text-white transition hover:bg-white/10 active:scale-[0.98]"
                  >
                    <Mail size={15} /> <span>Email</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setShowCalc(true);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[12.5px] font-semibold text-emerald-400 transition hover:bg-emerald-500/20 active:scale-[0.98]"
                  >
                    <Calculator size={15} /> <span>Calculadora</span>
                  </button>
                </div>

                <div className="mt-1 flex justify-center">
                  <CopyEmailButton email={site.email} label="Copiar Email" showAddress className="border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 text-[12px] py-1" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Trigger Button */}
        <motion.button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/20 bg-zinc-950 px-4 py-3 text-white shadow-xl backdrop-blur-md transition-shadow hover:shadow-2xl"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="text-[13px] font-medium tracking-tight">Falar no WhatsApp</span>
          <MessageCircle size={18} className="text-emerald-400" />
        </motion.button>
      </div>

      {showCalc && <BudgetCalculator isModal onClose={() => setShowCalc(false)} />}
    </>
  );
}
