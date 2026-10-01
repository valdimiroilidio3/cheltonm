import { useEffect, useState } from "react";
import { cn } from "@/utils/cn";

/** Live local time in Lisbon — a small craft detail, updates each second. */
export function LiveClock({ className }: { className?: string }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const time = new Intl.DateTimeFormat("pt-PT", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Europe/Lisbon",
  }).format(now);

  return (
    <span className={cn("eyebrow tabular-nums", className)}>
      Coimbra · <time dateTime={now.toISOString()}>{time}</time>
    </span>
  );
}
