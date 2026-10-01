import { useState, useMemo } from "react";
import { Search, Check, ChevronDown, Sparkles } from "lucide-react";
import { INDUSTRIES, type IndustryCategory } from "@/data/industries";
import { cn } from "@/utils/cn";

interface IndustrySelectorProps {
  value: string;
  onChange: (category: IndustryCategory) => void;
  className?: string;
}

export function IndustrySelector({ value, onChange, className }: IndustrySelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = useMemo(
    () => INDUSTRIES.find((i) => i.id === value || i.name === value),
    [value]
  );

  const filtered = useMemo(() => {
    if (!query.trim()) return INDUSTRIES;
    const q = query.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return INDUSTRIES.filter((i) => {
      const nameMatch = i.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q);
      const groupMatch = i.group.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q);
      const featMatch = i.suggestedFeatures.some((f) => f.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q));
      const kwMatch = i.keywords?.some((k) => k.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q));
      return nameMatch || groupMatch || featMatch || kwMatch;
    });
  }, [query]);

  // Agrupar por setor
  const grouped = useMemo(() => {
    const map = new Map<string, IndustryCategory[]>();
    filtered.forEach((item) => {
      const list = map.get(item.group) || [];
      list.push(item);
      map.set(item.group, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className={cn("relative w-full", className)}>
      <label className="eyebrow mb-2.5 block text-muted">Nicho / Ramo de Negócio do Cliente</label>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        data-cursor="link"
        className="flex min-h-[46px] w-full items-center justify-between rounded-2xl border hairline bg-fg/[0.02] px-4 py-2.5 text-left text-[14.5px] transition-all hover:border-fg/30 hover:bg-fg/[0.04]"
      >
        <span className={cn("font-medium", selected ? "text-fg" : "text-muted")}>
          {selected ? selected.name : "Selecionar categoria (ex: Cafetaria, Stand Auto, Clínica...)"}
        </span>
        <ChevronDown size={16} className={cn("text-muted transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-[300] mt-2 max-h-[340px] overflow-hidden rounded-2xl border hairline bg-bg/95 p-3 text-fg shadow-2xl backdrop-blur-2xl">
          {/* Campo de Busca */}
          <div className="relative mb-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar nicho (ex: cafetaria, veterinária, stand, spa...)"
              className="w-full rounded-xl border hairline bg-fg/5 py-2 pl-9 pr-3 text-[13.5px] outline-none placeholder:text-muted/60 focus:border-fg"
              autoFocus
            />
          </div>

          {/* Lista por Grupos */}
          <div className="max-h-[250px] overflow-y-auto pr-1">
            {query.trim() && (
              <button
                type="button"
                onClick={() => {
                  onChange({
                    id: `custom-${query.toLowerCase().replace(/\s+/g, "-")}`,
                    name: query.trim(),
                    group: "Nicho Personalizado",
                    icon: "Sparkles",
                    suggestedFeatures: ["Design Personalizado", "Funcionalidades Sob Medida"],
                  });
                  setOpen(false);
                  setQuery("");
                }}
                className="mb-3 flex w-full items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 p-2.5 text-left text-[13px] font-medium text-blue-400 hover:bg-blue-500/20"
              >
                <Sparkles size={14} className="shrink-0 text-blue-400" />
                <span>Usar &quot;<strong>{query}</strong>&quot; como nicho personalizado</span>
              </button>
            )}

            {grouped.length === 0 ? (
              <p className="p-4 text-center text-[13px] text-muted">
                Nenhuma categoria predefinida encontrada. Clica na opção acima para usar &quot;{query}&quot;!
              </p>
            ) : (
              grouped.map(([group, items]) => (
                <div key={group} className="mb-3 last:mb-0">
                  <p className="eyebrow px-2 py-1 text-[10px] text-muted/80">{group}</p>
                  <div className="mt-1 grid gap-1">
                    {items.map((item) => {
                      const isSelected = selected?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onChange(item);
                            setOpen(false);
                            setQuery("");
                          }}
                          className={cn(
                            "flex items-center justify-between rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors",
                            isSelected
                              ? "bg-fg text-bg font-semibold"
                              : "hover:bg-fg/5 text-fg"
                          )}
                        >
                          <div>
                            <p className="font-medium leading-snug">{item.name}</p>
                            <p className="text-[11px] opacity-70">
                              Inclui: {item.suggestedFeatures.slice(0, 2).join(", ")}
                            </p>
                          </div>
                          {isSelected && <Check size={14} className="shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Sugestão de Recursos do Nicho Selecionado (Fundo branco, título verde, ícones azuis, texto preto intenso) */}
      {selected && (
        <div className="mt-3.5 rounded-2xl border border-zinc-200 bg-white p-4 text-[13px] shadow-md ring-1 ring-zinc-900/5 text-zinc-900">
          <div className="font-extrabold flex items-center gap-1.5 text-emerald-600 text-[13px] mb-2.5">
            <Sparkles size={15} className="text-emerald-600 shrink-0" />
            <span>Recomendado para {selected.name}:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {selected.suggestedFeatures.map((feat) => (
              <span
                key={feat}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-1.5 text-[12px] font-bold text-zinc-950 shadow-sm"
              >
                <Check size={14} className="text-blue-600 shrink-0" strokeWidth={3} />
                <span>{feat}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
