import { AnimatePresence, motion } from "motion/react";
import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { Check, Copy, Sparkles, Info } from "lucide-react";
import { cn } from "@/utils/cn";

interface ToastMessage {
  id: string;
  text: string;
  type?: "success" | "info" | "copy";
}

interface ToastContextType {
  showToast: (text: string, type?: "success" | "info" | "copy") => void;
  copyEmail: (email: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, type: "success" | "info" | "copy" = "success") => {
    const id = Date.now().toString() + Math.random().toString(36).slice(2, 6);
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const copyEmail = useCallback((email: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).catch(() => {});
    }
    showToast(`Email copiado: ${email}`, "copy");
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, copyEmail }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-6 left-1/2 z-[250] flex -translate-x-1/2 flex-col items-center gap-2 pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 350, damping: 25 }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/20 bg-zinc-950/95 px-5 py-3 text-[13.5px] font-medium text-white shadow-2xl backdrop-blur-xl ring-1 ring-white/15"
            >
              {t.type === "copy" ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Check size={14} strokeWidth={2.5} />
                </span>
              ) : t.type === "success" ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Sparkles size={14} />
                </span>
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/20 text-blue-400">
                  <Info size={14} />
                </span>
              )}
              <span>{t.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de ToastProvider");
  return ctx;
}

export function CopyEmailButton({
  email,
  className = "",
  label = "Copiar Email",
  showAddress = false,
}: {
  email: string;
  className?: string;
  label?: string;
  showAddress?: boolean;
}) {
  const { copyEmail } = useToast();
  const [copied, setCopied] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    copyEmail(email);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Copiar email ${email}`}
      title="Copiar endereço de email"
      data-cursor="link"
      className={cn(
        "group inline-flex items-center gap-2 rounded-full border hairline bg-fg/5 px-3.5 py-1.5 text-[13px] font-medium transition-all hover:border-fg/40 hover:bg-fg/10 active:scale-95",
        className
      )}
    >
      {showAddress && <span className="font-mono text-[13px]">{email}</span>}
      {copied ? (
        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
          <Check size={13} strokeWidth={2.5} /> Copiado!
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-muted group-hover:text-fg transition-colors">
          <Copy size={13} /> {label}
        </span>
      )}
    </button>
  );
}
