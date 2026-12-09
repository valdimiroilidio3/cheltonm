import { Check, ChevronDown, Download, FileText, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/utils/cn";
import { useFocusTrap } from "@/lib/hooks";
import { useCms } from "./store";
import { useMediaUrls } from "./useMediaUrls";

/**
 * Primitivos do painel. Usam cores fixas (zinc) em vez dos tokens do site,
 * para que alterar a paleta do portfólio nunca torne o admin ilegível.
 */

/* Bloqueio de scroll partilhado por todos os modais abertos (inclui aninhados). */
let scrollLocks = 0;
let previousBodyOverflow = "";

function lockBodyScroll() {
  if (typeof document === "undefined") return;
  if (scrollLocks === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  scrollLocks += 1;
}

function unlockBodyScroll() {
  if (typeof document === "undefined") return;
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks === 0) document.body.style.overflow = previousBodyOverflow;
}

/* ------------------------------------------------------------------ */
export function Btn({
  children,
  variant = "default",
  size = "md",
  className,
  ...rest
}: {
  children: ReactNode;
  variant?: "default" | "primary" | "ghost" | "danger";
  size?: "sm" | "md";
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
        size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-[14px]",
        variant === "default" &&
          "border border-zinc-300 bg-white text-zinc-900 hover:border-zinc-400 hover:bg-zinc-50",
        variant === "primary" && "bg-zinc-900 text-white hover:bg-zinc-800",
        variant === "ghost" && "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900",
        variant === "danger" &&
          "border border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
export function Field({
  label,
  hint,
  children,
  className,
}: {
  label?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      {label && (
        <span className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.08em] text-zinc-500">
          {label}
        </span>
      )}
      {children}
      {hint && <span className="mt-1.5 block text-[12px] text-zinc-400">{hint}</span>}
    </label>
  );
}

const inputCls =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-[14px] text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10";

export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => (
  <input {...p} className={cn(inputCls, p.className)} />
);

export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea {...p} className={cn(inputCls, "min-h-[90px] resize-y leading-relaxed", p.className)} />
);

export function Select({
  value,
  onChange,
  options,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputCls, "appearance-none pr-9")}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <div>
        <p className="text-[14px] font-medium text-zinc-900">{label}</p>
        {hint && <p className="text-[12px] text-zinc-500">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-200",
          checked ? "bg-zinc-900" : "bg-zinc-300",
        )}
      >
        <motion.span
          className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm"
          animate={{ left: checked ? 22 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 34 }}
        />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function Card({
  title,
  desc,
  children,
  right,
  className,
}: {
  title?: string;
  desc?: string;
  children: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-zinc-200 bg-white", className)}>
      {(title || right) && (
        <header className="flex items-start justify-between gap-4 border-b border-zinc-100 px-5 py-4">
          <div>
            {title && <h3 className="text-[15px] font-semibold text-zinc-900">{title}</h3>}
            {desc && <p className="mt-0.5 text-[13px] text-zinc-500">{desc}</p>}
          </div>
          {right}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Badge({
  children,
  tone = "zinc",
}: {
  children: ReactNode;
  tone?: "zinc" | "green" | "amber" | "blue" | "red";
}) {
  const tones = {
    zinc: "bg-zinc-100 text-zinc-600",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
    red: "bg-red-50 text-red-700",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.06em]",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 py-14 text-center">
      <p className="text-[14px] font-medium text-zinc-700">{title}</p>
      {hint && <p className="mt-1 max-w-[42ch] text-[13px] text-zinc-500">{hint}</p>}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(inputCls, "pl-9")}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useFocusTrap(panelRef, open);

  /* Scroll do documento bloqueado enquanto existir pelo menos um modal. */
  useEffect(() => {
    if (!open) return;
    lockBodyScroll();
    return unlockBodyScroll;
  }, [open]);

  /* Foco inicial: primeiro campo útil, ou o próprio painel. */
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const target = panel.querySelector<HTMLElement>(
        "[data-autofocus], input:not([type='hidden']):not([disabled]), textarea:not([disabled]), select:not([disabled])",
      );
      (target ?? panel).focus({ preventScroll: true });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  /* Escape fecha apenas o modal mais acima (modais podem estar aninhados). */
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const nested = panelRef.current?.querySelector<HTMLElement>('[role="dialog"]');
      if (nested && nested.offsetParent !== null) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[300] flex items-start justify-center overflow-y-auto bg-zinc-900/40 p-4 backdrop-blur-sm md:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={cn(
              "w-full rounded-2xl border border-zinc-200 bg-white shadow-2xl outline-none",
              wide ? "max-w-5xl" : "max-w-xl",
            )}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
              <h2 id={titleId} className="text-[15px] font-semibold text-zinc-900">
                {title}
              </h2>
              <Btn variant="ghost" size="sm" onClick={onClose} aria-label="Fechar">
                <X size={16} />
              </Btn>
            </header>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
export function TagInput({
  values,
  onChange,
  placeholder = "Escrever e Enter",
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (!v || values.includes(v)) return setDraft("");
    onChange([...values, v]);
    setDraft("");
  };
  return (
    <div className="rounded-lg border border-zinc-300 bg-white p-2">
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span
            key={v}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 py-1 pl-2.5 pr-1.5 text-[13px] text-zinc-700"
          >
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              aria-label={`Remover ${v}`}
              className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
            if (e.key === "Backspace" && !draft && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={add}
          placeholder={placeholder}
          className="min-w-[140px] flex-1 bg-transparent px-1.5 py-1 text-[13px] outline-none placeholder:text-zinc-400"
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function ColorInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-zinc-200 p-2.5">
      <label className="relative h-9 w-9 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-inset ring-black/10">
        <span className="block h-full w-full" style={{ background: value }} />
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-medium uppercase tracking-[0.07em] text-zinc-500">{label}</p>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent font-mono text-[13px] text-zinc-900 outline-none"
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Escolher imagem: biblioteca de media, URL ou upload rápido            */
/* ------------------------------------------------------------------ */
export function ImagePicker({
  value,
  onChange,
  label,
  ratio = "16 / 9",
}: {
  value: string;
  onChange: (v: string) => void;
  label?: string;
  ratio?: string;
}) {
  const { content } = useCms();
  const urls = useMediaUrls();
  const [open, setOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      {label && (
        <span className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.08em] text-zinc-500">
          {label}
        </span>
      )}
      <div className="flex gap-3">
        <div
          className="relative w-40 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100"
          style={{ aspectRatio: ratio }}
        >
          {value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-[12px] text-zinc-400">
              Sem imagem
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Input
            value={value.startsWith("data:") ? "(ficheiro carregado)" : value}
            onChange={(e) => onChange(e.target.value)}
            readOnly={value.startsWith("data:")}
            placeholder="https://… ou escolher da biblioteca"
          />
          <div className="flex flex-wrap gap-2">
            <Btn size="sm" onClick={() => setOpen(true)}>
              Biblioteca
            </Btn>
            <Btn size="sm" onClick={() => fileRef.current?.click()}>
              Carregar
            </Btn>
            {value && (
              <Btn size="sm" variant="ghost" onClick={() => onChange("")}>
                Limpar
              </Btn>
            )}
          </div>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const { processImage } = await import("./storage");
          const r = await processImage(file, 1400, 0.8);
          onChange(r.dataUrl);
          e.target.value = "";
        }}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Biblioteca de media" wide>
        {content.media.length === 0 ? (
          <Empty title="Biblioteca vazia" hint="Carrega ficheiros em Media para os reutilizares aqui." />
        ) : (
          <div className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
            {content.media.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  const url = urls[m.id];
                  if (url) onChange(url);
                  setOpen(false);
                }}
                className="group relative overflow-hidden rounded-lg border border-zinc-200 text-left transition-colors hover:border-zinc-900"
              >
                <span className="block aspect-[4/3] bg-zinc-100">
                  <img src={urls[m.id] ?? ""} alt="" className="h-full w-full object-cover" loading="lazy" />
                </span>
                <span className="block truncate px-2 py-1.5 text-[12px] text-zinc-600">{m.name}</span>
                <span className="absolute right-2 top-2 hidden rounded-full bg-zinc-900 p-1 text-white group-hover:block">
                  <Check size={12} />
                </span>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        accent ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white",
      )}
    >
      <p
        className={cn(
          "text-[11px] font-medium uppercase tracking-[0.1em]",
          accent ? "text-white/50" : "text-zinc-400",
        )}
      >
        {label}
      </p>
      <p className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.02em] tabular-nums">
        {value}
      </p>
      {sub && (
        <p className={cn("mt-1.5 text-[12px]", accent ? "text-white/50" : "text-zinc-500")}>{sub}</p>
      )}
    </div>
  );
}

/** Lista de strings editável (linhas de texto) */
export function LineList({
  values,
  onChange,
  placeholder,
  textarea,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  textarea?: boolean;
}) {
  const set = (i: number, v: string) => onChange(values.map((x, j) => (j === i ? v : x)));
  const C = textarea ? Textarea : Input;
  return (
    <div className="flex flex-col gap-2">
      {values.map((v, i) => (
        <div key={i} className="flex gap-2">
          <C
            value={v}
            onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
              set(i, e.target.value)
            }
            placeholder={placeholder}
          />
          <Btn
            variant="ghost"
            size="sm"
            className="shrink-0 self-start"
            onClick={() => onChange(values.filter((_, j) => j !== i))}
            aria-label="Remover linha"
          >
            <X size={14} />
          </Btn>
        </div>
      ))}
      <Btn size="sm" className="self-start" onClick={() => onChange([...values, ""])}>
        + Adicionar
      </Btn>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Upload de Ficheiro PDF (Currículo / CV)                             */
/* ------------------------------------------------------------------ */
export function PdfPicker({
  url,
  fileName,
  onChange,
  label = "Ficheiro CV em PDF",
}: {
  url?: string;
  fileName?: string;
  onChange: (url: string, name: string) => void;
  label?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  const handleFile = (file: File) => {
    if (!file) return;
    setLoading(true);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      onChange(dataUrl, file.name);
      setLoading(false);
    };
    reader.onerror = () => setLoading(false);
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4">
      {label && (
        <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-zinc-500">
          {label}
        </span>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 shadow-xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 font-bold text-[13px]">
            PDF
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-medium text-zinc-900">
              {fileName || "Nenhum ficheiro PDF carregado"}
            </p>
            <p className="truncate text-[11px] text-zinc-500">
              {url ? (url.startsWith("data:") ? "Ficheiro PDF carregado por upload" : url) : "Selecione um ficheiro PDF do seu computador"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Btn onClick={() => fileRef.current?.click()} disabled={loading}>
            <FileText size={15} /> {loading ? "A carregar..." : "Carregar PDF"}
          </Btn>

          {url && (
            <>
              <a
                href={url}
                download={fileName || "Chelton_Mahoze_CV.pdf"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-[13px] font-medium text-zinc-800 hover:bg-zinc-50 shadow-xs"
              >
                <Download size={14} /> Testar PDF
              </a>
              <Btn variant="ghost" size="sm" onClick={() => onChange("", "")}>
                Remover
              </Btn>
            </>
          )}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
