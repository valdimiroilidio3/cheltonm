import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Reveal } from "@/components/Reveal";
import { Chars } from "@/components/SplitText";
import { SectionLabel } from "@/components/ui";
import { useSite } from "@/admin/store";
import { easeExpo, springs, viewportOnce } from "@/lib/motion";
import { cn } from "@/utils/cn";

/**
 * Working process as an accordion. Height + opacity, symmetric exit, icon
 * rotates with a spring, active number counts on the side.
 */
export function Process() {
  const site = useSite();
  const [open, setOpen] = useState(0);
  const steps = site.process.steps;

  return (
    <section aria-labelledby="process-title" className="gutter pb-28 md:pb-44">
      <div className="mx-auto max-w-[1400px]">
        <SectionLabel right={`(${String(steps.length).padStart(2, "0")})`}>{site.process.label}</SectionLabel>

        <div className="mt-10 grid gap-8 md:mt-14 md:grid-cols-12">
          <h2 id="process-title" className="md:col-span-5">
            <Chars as="span" text={site.process.title} stagger={0.02} className="display-md block text-huge" lift />
          </h2>
          <div className="hidden md:col-span-2 md:col-start-11 md:flex md:justify-end" aria-hidden>
            <span className="relative block h-[1em] w-[2ch] overflow-hidden text-[clamp(64px,7vw,120px)] font-medium leading-none tracking-[-0.05em] text-fg/50">
              {steps.map((s, i) => (
                <motion.span
                  key={s.index}
                  className="absolute inset-0"
                  animate={{ y: `${(i - Math.max(open, 0)) * 100}%` }}
                  transition={springs.soft}
                >
                  {s.index}
                </motion.span>
              ))}
            </span>
          </div>
        </div>

        <motion.ol
          className="mt-12 md:mt-20"
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
        >
          {steps.map((step, i) => {
            const isOpen = open === i;
            return (
              <motion.li
                key={step.index}
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: easeExpo } },
                }}
                className="border-t hairline last:border-b"
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  aria-controls={`process-panel-${i}`}
                  id={`process-button-${i}`}
                  data-cursor="link"
                  className="group grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 py-6 text-left md:grid-cols-12 md:gap-8 md:py-8"
                >
                  <span className="eyebrow text-muted md:col-span-1">{step.index}</span>
                  <motion.span
                    className={cn(
                      "display-md text-[clamp(30px,4.4vw,68px)] transition-colors duration-300 md:col-span-9",
                      isOpen ? "text-fg" : "text-fg/50 group-hover:text-fg",
                    )}
                    animate={{ x: isOpen ? 12 : 0 }}
                    transition={springs.soft}
                  >
                    {step.title}
                  </motion.span>
                  <span className="flex justify-end md:col-span-2">
                    <motion.span
                      className={cn(
                        "flex h-11 w-11 items-center justify-center rounded-full border transition-colors duration-300",
                        isOpen ? "border-fg bg-fg text-bg" : "hairline text-fg",
                      )}
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={springs.snappy}
                    >
                      <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden>
                        <path d="M7.5 1v13M1 7.5h13" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </motion.span>
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="panel"
                      id={`process-panel-${i}`}
                      role="region"
                      aria-labelledby={`process-button-${i}`}
                      className="overflow-hidden"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{
                        height: { duration: 0.34, ease: easeExpo },
                        opacity: { duration: 0.25, ease: "easeOut" },
                      }}
                    >
                      <div className="grid gap-5 pb-8 md:grid-cols-12 md:gap-8 md:pb-10">
                        <p className="body-lg max-w-[56ch] text-muted md:col-span-7 md:col-start-2">{step.text}</p>
                        <ul className="flex flex-wrap content-start gap-2 md:col-span-3 md:col-start-10" aria-label="Focos">
                          {step.tags.map((tag, t) => (
                            <motion.li
                              key={tag}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.4, ease: easeExpo, delay: 0.1 + t * 0.05 }}
                              className="eyebrow rounded-full border hairline px-3.5 py-2 text-muted"
                            >
                              {tag}
                            </motion.li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </motion.ol>

        <Reveal className="mt-10 md:mt-14">
          <p className="eyebrow text-muted">
            {site.process.footerNote || "Do primeiro rabisco ao último pixel — sem atalhos."}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
