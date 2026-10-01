import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { SectionLabel } from "@/components/ui";
import { useTestimonials } from "@/admin/store";

export function Testimonials() {
  const testimonials = useTestimonials();
  const [current, setCurrent] = useState(0);
  const prevIndex = useRef(0);

  /* Leitores de ecrã só são notificados quando a navegação é intencional,
     não na montagem inicial nem nos re-renders de conteúdo do CMS. */
  useEffect(() => {
    return () => {
      prevIndex.current = 0;
    };
  }, []);

  const goTo = (dir: 1 | -1) => {
    prevIndex.current = current;
    setCurrent((i) =>
      dir === 1
        ? (i === testimonials.length - 1 ? 0 : i + 1)
        : (i === 0 ? testimonials.length - 1 : i - 1),
    );
  };

  if (!testimonials || testimonials.length === 0) return null;

  const prev = () => goTo(-1);
  const next = () => goTo(1);
  const item = testimonials[current];

  return (
    <section
      id="testimonials"
      aria-label="Testemunhos de clientes"
      className="relative scroll-mt-16 py-24 md:py-36 bg-fg/[0.02] border-y border-line/40"
    >
      <div className="gutter relative z-10">
        <div className="mx-auto max-w-[1400px]">
          <SectionLabel right="(Recomendações)">Depoimentos</SectionLabel>

          <div className="mt-12 md:mt-20">
            <div className="mx-auto max-w-4xl rounded-3xl border border-line/60 bg-bg/80 p-8 md:p-14 shadow-sm backdrop-blur-md relative overflow-hidden">
              <div className="absolute top-6 right-6 opacity-10 text-fg">
                <Quote size={120} />
              </div>

              <div className="flex items-center gap-1 text-amber-500 mb-6">
                {Array.from({ length: item.rating || 5 }).map((_, i) => (
                  <Star key={i} size={18} fill="currentColor" />
                ))}
              </div>

              <motion.blockquote
                key={item.id}
                aria-live="polite"
                aria-atomic="true"
                aria-label={`Testemunho ${current + 1} de ${testimonials.length}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="text-[18px] md:text-[24px] font-medium leading-relaxed tracking-[-0.015em] text-fg"
              >
                "{item.quote}"
              </motion.blockquote>

              <div className="mt-8 flex items-center justify-between border-t border-line/40 pt-6">
                <div className="flex items-center gap-4">
                  {item.avatar ? (
                    <img
                      src={item.avatar}
                      alt={item.author}
                      className="h-12 w-12 rounded-full object-cover border border-line"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-fg text-bg font-bold text-[14px]">
                      {item.author.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-[15px] font-semibold text-fg">{item.author}</p>
                    <p className="text-[13px] text-muted">
                      {item.role} {item.company && `· ${item.company}`}
                    </p>
                  </div>
                </div>

                {testimonials.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={prev}
                      aria-label="Anterior"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-bg text-fg transition hover:bg-fg hover:text-bg active:scale-95"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <span className="text-[12px] font-mono text-muted px-1">
                      {current + 1} / {testimonials.length}
                    </span>
                    <button
                      type="button"
                      onClick={next}
                      aria-label="Próximo"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-bg text-fg transition hover:bg-fg hover:text-bg active:scale-95"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
