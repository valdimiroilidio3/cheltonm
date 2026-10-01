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
        backgroundImage: `linear-gradient(90deg, rgba(31,59,255,0.25) 0%, rgba(31,59,255,0.45) 35%, ${ink} 50%, rgba(31,59,255,0.45) 65%, rgba(31,59,255,0.25) 100%)`,
        backgroundSize: "200% 100%",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        WebkitTextFillColor: "transparent",
        color: "transparent",
      }}
      animate={{ backgroundPosition: ["100% 0", "0% 0", "100% 0"] }}
      transition={{
        duration: duration * 2,
        ease: "easeInOut",
        repeat: Infinity,
      }}
    >
      {text}
      {/* Laser scanner vertical bar sweeping 0% -> 100% -> 0% continuously in a smooth infinite loop */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute -top-4 -bottom-4 w-1.5 md:w-2.5 z-30 rounded-full"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${accent} 15%, #FFFFFF 50%, ${accent} 85%, transparent 100%)`,
          boxShadow: `0 0 14px ${accent}, 0 0 32px ${accent}, 0 0 55px ${accent}, 0 0 80px #1F3BFF`,
        }}
        animate={{
          left: ["0%", "100%", "0%"],
          translateX: ["0%", "-100%", "0%"],
          opacity: [0.85, 1, 0.85],
        }}
        transition={{
          duration: duration * 2,
          ease: "easeInOut",
          repeat: Infinity,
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
