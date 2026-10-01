import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface TextScannerProps {
  text?: string;
  className?: string;
  inkColor?: string;
  accentColor?: string;
  duration?: number;
}

export function TextScanner({
  text = "SCANNER",
  className,
  inkColor = "#1F3BFF",
  accentColor = "#0066FF",
  duration = 2.6,
}: TextScannerProps) {
  const ink = inkColor;
  const accent = accentColor;

  const baseClass = cn(
    "relative inline-block font-black tracking-tight whitespace-pre select-none",
    className,
  );

  return (
    <motion.span
      className={baseClass}
      style={{
        backgroundImage: `linear-gradient(90deg, rgba(31,59,255,0.3) 0%, rgba(31,59,255,0.35) 35%, ${ink} 50%, rgba(31,59,255,0.35) 65%, rgba(31,59,255,0.3) 100%)`,
        backgroundSize: "220% 100%",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        WebkitTextFillColor: "transparent",
        color: "transparent",
      }}
      animate={{ backgroundPosition: ["100% 0", "0% 0"] }}
      transition={{
        duration,
        ease: "easeInOut",
        repeat: Infinity,
        repeatType: "reverse",
      }}
    >
      {text}
      {/* Laser scanner vertical bar sweeping 0% -> 100% -> 0% continuously */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute -top-4 -bottom-4 w-2 md:w-3 z-30 rounded-full"
        style={{
          background: accent,
          boxShadow: `0 0 14px ${accent}, 0 0 32px ${accent}, 0 0 55px ${accent}, 0 0 80px #1F3BFF`,
        }}
        animate={{ left: ["0%", "100%"], x: ["0%", "-100%"] }}
        transition={{
          duration,
          ease: "easeInOut",
          repeat: Infinity,
          repeatType: "reverse",
        }}
      />
    </motion.span>
  );
}

const TextScannerDemo = () => {
  return (
    <TextScanner
      text="SHADCNSPACE"
      className="text-2xl sm:text-3xl"
      accentColor="#1F3BFF"
    />
  );
};

export default TextScannerDemo;
