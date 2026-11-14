import { createContext, useContext, useState, type ReactNode } from "react";

export type CurrencyCode = "EUR" | "BRL" | "USD" | "MZN" | "GBP";

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  rate: number; // 1 EUR = rate * Currency
  name: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  EUR: { code: "EUR", symbol: "€", rate: 1.0, name: "Euro (€)" },
  BRL: { code: "BRL", symbol: "R$", rate: 6.15, name: "Real (R$)" },
  USD: { code: "USD", symbol: "$", rate: 1.08, name: "Dólar ($)" },
  MZN: { code: "MZN", symbol: "MT", rate: 70.0, name: "Metical (MT)" },
  GBP: { code: "GBP", symbol: "£", rate: 0.84, name: "Libra (£)" },
};

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  formatPrice: (amountEUR: number) => string;
  formatRange: (minEUR: number, maxEUR: number) => string;
  convert: (amountEUR: number) => number;
}

const CurrencyContext = createContext<CurrencyContextType | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("chelton_currency") as CurrencyCode;
      if (saved && CURRENCIES[saved]) return saved;
    }
    return "EUR";
  });

  const setCurrency = (c: CurrencyCode) => {
    setCurrencyState(c);
    if (typeof window !== "undefined") {
      localStorage.setItem("chelton_currency", c);
    }
  };

  const convert = (amountEUR: number): number => {
    const config = CURRENCIES[currency] || CURRENCIES.EUR;
    return amountEUR * config.rate;
  };

  const formatPrice = (amountEUR: number): string => {
    const config = CURRENCIES[currency] || CURRENCIES.EUR;
    const val = amountEUR * config.rate;

    if (currency === "BRL") {
      return `R$ ${val.toFixed(2).replace(".", ",")}`;
    }
    if (currency === "MZN") {
      return `${Math.round(val).toLocaleString("pt-PT")} MT`;
    }
    if (currency === "USD") {
      return `$${val.toFixed(2)}`;
    }
    if (currency === "GBP") {
      return `£${val.toFixed(2)}`;
    }
    // EUR
    return `${val.toFixed(2).replace(".", ",")} €`;
  };

  const formatRange = (minEUR: number, maxEUR: number): string => {
    const config = CURRENCIES[currency] || CURRENCIES.EUR;
    const minVal = minEUR * config.rate;
    const maxVal = maxEUR * config.rate;

    if (currency === "BRL") {
      return `R$ ${Math.round(minVal)} – R$ ${Math.round(maxVal)}`;
    }
    if (currency === "MZN") {
      return `${Math.round(minVal).toLocaleString("pt-PT")} – ${Math.round(maxVal).toLocaleString("pt-PT")} MT`;
    }
    if (currency === "USD") {
      return `$${Math.round(minVal)} – $${Math.round(maxVal)}`;
    }
    if (currency === "GBP") {
      return `£${Math.round(minVal)} – £${Math.round(maxVal)}`;
    }
    // EUR
    return `${minEUR} – ${maxEUR} €`;
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        formatPrice,
        formatRange,
        convert,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return ctx;
}

export function CurrencySelector({ className }: { className?: string }) {
  const { currency, setCurrency } = useCurrency();

  return (
    <div className={`inline-flex max-w-full items-center gap-1 rounded-full border border-fg/10 bg-fg/[0.04] p-1 text-[12px] font-medium backdrop-blur-md ${className || ""}`}>
      {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => {
        const active = currency === c;
        return (
          <button
            key={c}
            type="button"
            onClick={() => setCurrency(c)}
            className={`shrink-0 whitespace-nowrap rounded-full px-2 py-1 transition-all duration-200 sm:px-2.5 ${
              active
                ? "bg-fg text-bg shadow-sm font-semibold"
                : "text-muted hover:text-fg"
            }`}
          >
            {c}
            <span className="hidden sm:inline"> ({CURRENCIES[c].symbol})</span>
          </button>
        );
      })}
    </div>
  );
}
