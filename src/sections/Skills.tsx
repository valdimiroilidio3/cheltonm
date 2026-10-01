import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Reveal } from "@/components/Reveal";
import { Chars } from "@/components/SplitText";
import { SectionLabel } from "@/components/ui";
import { useCms } from "@/admin/store";
import { usePrefersReducedMotion } from "@/lib/hooks";
import { easeExpo, viewportOnce } from "@/lib/motion";

/** Row whose letters ripple upward on hover (CSS, fine pointer only). */
function Row({ item, index }: { item: string; index: number }) {
  return (
    <motion.li
      variants={{
        hidden: { opacity: 0, y: 14 },
        show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: easeExpo } },
      }}
      className="sweep-row group -mx-4 flex items-baseline justify-between px-4 py-4 md:py-5"
    >
      <span className="headline lift-chars text-[clamp(20px,2vw,30px)] transition-colors duration-300 group-hover:text-bg">
        {item.split("").map((ch, i) => (
          <span
            key={i}
            className="char"
            style={{ transitionDelay: `${i * 12}ms` }}
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </span>
      <span className="eyebrow text-muted transition-colors duration-300 group-hover:text-bg/70">
        {String(index + 1).padStart(2, "0")}
      </span>
    </motion.li>
  );
}

function List({ title, items, offset = 0 }: { title: string; items: readonly string[]; offset?: number }) {
  return (
    <div>
      <Reveal>
        <span className="eyebrow text-muted">{title}</span>
      </Reveal>
      <motion.ul
        className="mt-6 divide-y divide-black/10 border-y hairline"
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: offset } } }}
      >
        {items.map((item, i) => (
          <Row key={item} item={item} index={i} />
        ))}
      </motion.ul>
    </div>
  );
}

export function Skills() {
  const { content } = useCms();
  const site = content.site;
  const craftScale = content.design.fontSizeCraft ?? 1.0;
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["30%", reduce ? "30%" : "-30%"]);

  const craftFont = content.design.fontCraftFamily || content.design.fontHeading;
  const animMode = content.design.craftAnimation || "none";

  const getAnimationProps = () => {
    if (animMode === "pulse") {
      return { animate: { opacity: [0.15, 0.45, 0.15] }, transition: { duration: 3.5, repeat: Infinity, ease: "easeInOut" as const } };
    }
    if (animMode === "float") {
      return { animate: { translateY: ["-5%", "5%", "-5%"] }, transition: { duration: 5, repeat: Infinity, ease: "easeInOut" as const } };
    }
    if (animMode === "glow") {
      return { animate: { filter: ["drop-shadow(0 0 0px transparent)", "drop-shadow(0 0 20px rgba(16,185,129,0.5))", "drop-shadow(0 0 0px transparent)"] }, transition: { duration: 3, repeat: Infinity, ease: "easeInOut" as const } };
    }
    return {};
  };

  return (
    <section ref={ref} aria-labelledby="skills-title" className="relative overflow-hidden pb-28 md:pb-44">
      {/* Vertical outlined word drifting behind */}
      <motion.span
        aria-hidden
        {...getAnimationProps()}
        style={{
          y,
          fontSize: `calc(18vw * ${craftScale})`,
          fontFamily: craftFont ? `'${craftFont}', sans-serif` : undefined,
        }}
        className="text-outline pointer-events-none absolute right-[-2vw] top-0 z-0 hidden select-none font-medium leading-none tracking-[-0.05em] text-fg/25 [writing-mode:vertical-rl] lg:block transition-all duration-300"
      >
        {site.craftWatermark || "CRAFT"}
      </motion.span>

      <div className="gutter relative z-10">
        <div className="mx-auto max-w-[1400px]">
          <SectionLabel right={site.ui.capabilities}>{site.ui.whatIDo}</SectionLabel>
          <h2 id="skills-title" className="mt-10 md:mt-14">
            <Chars
              as="span"
              text={site.skills.headline || "Design, produto e desenvolvimento."}
              stagger={0.02}
              className="display-md block text-huge"
              lift
            />
          </h2>
          <p className="body-lg mt-8 max-w-[48ch] text-muted md:mt-10">
            {site.skills.description ||
              "Crio websites, interfaces e sistemas digitais que tornam ideias mais fáceis de compreender, utilizar e implementar."}
          </p>
          <div className="mt-12 grid gap-14 md:mt-20 md:grid-cols-12 md:gap-8">
            <div className="md:col-span-6 lg:col-span-5">
              <List title={site.ui.practice} items={site.skills.practice} />
            </div>
            <div className="md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-8">
              <List title={site.ui.tools} items={site.skills.tools} offset={0.1} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
