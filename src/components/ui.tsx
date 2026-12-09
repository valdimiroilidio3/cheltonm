import { ArrowUpRight, ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/utils/cn";
import { safeHref } from "@/lib/safe-url";
import { Magnetic } from "./Magnetic";
import { springs } from "@/lib/motion";

const MotionLink = motion.create(Link);

/* ------------------------------------------------------------------ */
/* Primary pill button (magnetic)                                        */
/* ------------------------------------------------------------------ */
interface PillProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  children: ReactNode;
  to?: string;
  href?: string;
  tone?: "dark" | "light";
  external?: boolean;
  onClick?: () => void;
}

export function PillButton({
  children,
  to,
  href,
  tone = "dark",
  external,
  className,
  ...rest
}: PillProps) {
  const classes = cn(
    "group relative inline-flex min-h-[52px] items-center gap-3 rounded-full px-6 text-[15px] font-medium tracking-[-0.01em] transition-colors duration-500",
    tone === "dark"
      ? "bg-fg text-bg hover:bg-[#2a2a2a]"
      : "bg-bg text-fg hover:bg-white",
    className,
  );

  const content = (
    <>
      <span>{children}</span>
      <span className="relative flex h-5 w-5 items-center justify-center overflow-hidden">
        <motion.span
          className="absolute"
          variants={{ rest: { x: 0, y: 0 }, hover: { x: external ? 20 : 20, y: external ? -20 : 0 } }}
          transition={springs.snappy}
        >
          {external ? <ArrowUpRight size={18} strokeWidth={1.75} /> : <ArrowRight size={18} strokeWidth={1.75} />}
        </motion.span>
        <motion.span
          className="absolute"
          variants={{ rest: { x: -20, y: external ? 20 : 0 }, hover: { x: 0, y: 0 } }}
          transition={springs.snappy}
        >
          {external ? <ArrowUpRight size={18} strokeWidth={1.75} /> : <ArrowRight size={18} strokeWidth={1.75} />}
        </motion.span>
      </span>
    </>
  );

  const motionProps = { initial: "rest", whileHover: "hover", whileFocus: "hover", whileTap: { scale: 0.97 } } as const;

  if (!to && !href) {
    return (
      <Magnetic strength={0.25}>
        <motion.button
          type="button"
          className={classes}
          data-cursor="cta"
          onClick={rest.onClick as (() => void) | undefined}
          {...motionProps}
        >
          {content}
        </motion.button>
      </Magnetic>
    );
  }

  return (
    <Magnetic strength={0.25}>
      {to ? (
        <MotionLink to={to} className={classes} data-cursor="cta" {...motionProps}>
          {content}
        </MotionLink>
      ) : (
        <motion.a
          href={safeHref(href)}
          className={classes}
          data-cursor="cta"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          {...motionProps}
          {...(rest as object)}
        >
          {content}
        </motion.a>
      )}
    </Magnetic>
  );
}

/* ------------------------------------------------------------------ */
/* Text link with drawn underline + arrow                                */
/* ------------------------------------------------------------------ */
interface TextLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  children: ReactNode;
  to?: string;
  href?: string;
  external?: boolean;
  arrow?: boolean;
}

export function TextLink({ children, to, href, external, arrow = true, className, ...rest }: TextLinkProps) {
  const classes = cn(
    "group inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-medium tracking-[-0.01em]",
    className,
  );
  const inner = (
    <>
      <span className="u-line">{children}</span>
      {arrow && (
        <span className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
          {external ? <ArrowUpRight size={15} strokeWidth={1.75} /> : <ArrowRight size={15} strokeWidth={1.75} />}
        </span>
      )}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={classes} data-cursor="link">
        {inner}
      </Link>
    );
  }
  return (
    <a
      href={safeHref(href)}
      className={classes}
      data-cursor="link"
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    >
      {inner}
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* Section label row                                                     */
/* ------------------------------------------------------------------ */
export function SectionLabel({
  children,
  right,
  className,
}: {
  children: ReactNode;
  right?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between border-t hairline pt-4", className)}>
      <span className="eyebrow text-muted">{children}</span>
      {right && <span className="eyebrow text-muted">{right}</span>}
    </div>
  );
}
