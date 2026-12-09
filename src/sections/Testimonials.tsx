import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SectionLabel } from "@/components/ui";
import { useTestimonials } from "@/admin/store";
import { safeImageSrc } from "@/lib/safe-url";
import { cn } from "@/utils/cn";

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

  const item = testimonials[current];

  return (
    <section
      id="testimonials"
      aria-label="Testemunhos de clientes"
      className="relative scroll-mt-16 border-y border-line/60 bg-fg/[0.02] py-24 md:py-36"
    >
      <div className="gutter">
        <div className="mx-auto max-w-[1400px]">
          <SectionLabel right="(Recomendações)">Depoimentos</SectionLabel>

          <div className="mt-12 grid gap-10 md:mt-20 md:grid-cols-12 md:gap-8">
            <div className="flex items-start justify-between md:col-span-3 md:flex-col md:justify-start">
              <div aria-hidden className="serif-display text-[90px] leading-[0.6] text-accent md:text-[140px]">
                “
              </div>
              <div className="text-right md:mt-10 md:text-left">
                <div className="flex items-center justify-end gap-1.5 md:justify-start" role="img" aria-label={`Avaliação ${item.rating || 5} de 5`}>
                  {Array.from({ length: item.rating || 5 }).map((_, i) => (
                    <span key={i} className="h-1.5 w-1.5 rounded-full bg-accent" />
                  ))}
                </div>
                <span className="eyebrow mt-4 block text-muted">
                  {String(current + 1).padStart(2, "0")} / {String(testimonials.length).padStart(2, "0")}
                </span>
              </div>
            </div>

            <div className="md:col-span-8 md:col-start-5">
              <motion.blockquote
                key={item.id}
                aria-live="polite"
                aria-atomic="true"
                aria-label={`Testemunho ${current + 1} de ${testimonials.length}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="serif-display text-[clamp(27px,3.5vw,54px)] leading-[1.1] tracking-[-0.02em] text-fg"
              >
                {item.quote}
              </motion.blockquote>

              <div className="mt-10 flex flex-col gap-6 border-t hairline pt-6 sm:flex-row sm:items-center sm:justify-between md:mt-14">
                <div className="flex items-center gap-4">
                  {item.avatar ? (
                    <img
                      src={safeImageSrc(item.avatar)}
                      alt={item.author}
                      className="h-11 w-11 rounded-full border border-line object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-fg text-[12px] font-semibold text-bg">
                      {item.author.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="text-[14.5px] font-medium text-fg">{item.author}</p>
                    <p className="text-[13px] text-muted">
                      {item.role} {item.company && `· ${item.company}`}
                    </p>
                  </div>
                </div>

                {testimonials.length > 1 && (
                  <div className="flex items-center gap-3">
                    <div className="mr-2 hidden items-center gap-1.5 sm:flex">
                      {testimonials.map((t, i) => (
                        <span
                          key={t.id}
                          className={cn(
                            "h-px transition-all duration-500",
                            i === current ? "w-6 bg-fg" : "w-3 bg-fg/20",
                          )}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => goTo(-1)}
                      aria-label="Testemunho anterior"
                      className="flex h-10 w-10 items-center justify-center rounded-full border hairline transition-colors hover:bg-fg hover:text-bg active:scale-95"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => goTo(1)}
                      aria-label="Testemunho seguinte"
                      className="flex h-10 w-10 items-center justify-center rounded-full border hairline transition-colors hover:bg-fg hover:text-bg active:scale-95"
                    >
                      <ChevronRight size={17} />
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
