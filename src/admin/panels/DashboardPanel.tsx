import {
  ArrowUpRight,
  Circle,
  CreditCard,
  FolderPlus,
  Inbox,
  Info,
  RefreshCw,
  Settings2,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SITE_URL } from "@/components/Seo";
import { cn } from "@/utils/cn";
import { ADMIN_BASE_PATH } from "../routes";
import { formatDate } from "../storage";
import { useCms } from "../store";
import { Badge, Card, Empty, StatCard } from "../ui";

const DAY = 86400000;

function Bars({
  data,
  emptyLabel,
  ariaLabel,
}: {
  data: { label: string; value: number }[];
  emptyLabel: string;
  ariaLabel: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (total === 0) {
    return (
      <div
        className="flex h-32 items-center justify-center rounded-lg border border-dashed border-zinc-200 px-4 text-center"
        role="img"
        aria-label={ariaLabel}
      >
        <p className="text-[13px] text-zinc-400">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <div className="flex h-32 items-end gap-1.5" role="img" aria-label={ariaLabel}>
      {data.map((d, i) => (
        <div key={`${d.label}-${i}`} className="flex flex-1 flex-col items-center gap-1.5">
          <motion.div
            className="w-full rounded-t bg-zinc-900"
            initial={{ height: 0 }}
            animate={{ height: `${(d.value / max) * 100}%` }}
            transition={{ type: "spring", stiffness: 200, damping: 26, delay: i * 0.03 }}
            style={{ minHeight: 2 }}
          />
          <span className="text-[10px] text-zinc-400">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function Split({ items }: { items: { label: string; value: number }[] }) {
  const total = Math.max(1, items.reduce((s, i) => s + i.value, 0));
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1 flex justify-between gap-3 text-[13px]">
            <span className="truncate text-zinc-600">{i.label}</span>
            <span className="font-medium tabular-nums text-zinc-900">
              {Math.round((i.value / total) * 100)}%
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100">
            <motion.div
              className="h-full rounded-full bg-zinc-900"
              initial={{ width: 0 }}
              animate={{ width: `${(i.value / total) * 100}%` }}
              transition={{ type: "spring", stiffness: 160, damping: 24 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function vitalTone(value: number | null, good: number, warn: number) {
  if (value === null) return "zinc" as const;
  if (value <= good) return "green" as const;
  if (value <= warn) return "amber" as const;
  return "red" as const;
}

function Vital({
  label,
  value,
  format,
  tone,
}: {
  label: string;
  value: number | null;
  format: (value: number) => string;
  tone: "zinc" | "green" | "amber" | "red";
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-3 py-2">
      <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-zinc-400">
        {label}
      </span>
      <Badge tone={tone}>{value === null ? "—" : format(value)}</Badge>
    </div>
  );
}

export function DashboardPanel() {
  const {
    content,
    patchSite,
    savedAt,
    hasUnsavedChanges,
    lastSaveSource,
    traffic,
    trafficStatus,
    trafficError,
    refreshTraffic,
  } = useCms();
  const ev = content.events;
  const [days, setDays] = useState(7);

  const real = trafficStatus === "ready" && traffic?.source === "database";

  const local = useMemo(() => {
    const views = ev.filter((e) => e.name === "pageview");
    const ctas = ev.filter((e) => e.name === "cta_click");
    const projectViews = ev.filter((e) => e.name === "project_view");
    const now = Date.now();

    const chart = Array.from({ length: 7 }, (_, i) => {
      const start = now - (6 - i) * DAY;
      const d = new Date(start);
      return {
        label: new Intl.DateTimeFormat("pt-PT", { weekday: "narrow" }).format(d),
        value: views.filter((e) => e.at >= start - DAY / 2 && e.at < start + DAY / 2).length,
      };
    });

    const byProject = new Map<string, number>();
    projectViews.forEach((e) =>
      byProject.set(e.label ?? "—", (byProject.get(e.label ?? "—") ?? 0) + 1),
    );

    const devices = [
      { label: "Desktop", value: views.filter((e) => e.device === "desktop").length },
      { label: "Mobile", value: views.filter((e) => e.device === "mobile").length },
    ].filter((item) => item.value > 0);

    const regions = new Map<string, number>();
    views.forEach((e) => regions.set(e.region, (regions.get(e.region) ?? 0) + 1));

    return {
      views: views.length,
      ctas: ctas.length,
      chart,
      topProjects: [...byProject.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
      devices,
      regions: [...regions.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([label, value]) => ({ label, value })),
      conversion: views.length ? ((content.leads.length / views.length) * 100).toFixed(1) : "0.0",
    };
  }, [ev, content.leads.length]);

  const chart = useMemo(() => {
    if (real && traffic) {
      return traffic.daily.map((d) => {
        const date = new Date(`${d.date}T12:00:00Z`);
        return {
          label:
            days <= 7
              ? new Intl.DateTimeFormat("pt-PT", { weekday: "narrow" }).format(date)
              : new Intl.DateTimeFormat("pt-PT", { day: "2-digit", month: "2-digit" }).format(date),
          value: d.pageviews,
        };
      });
    }
    return local.chart;
  }, [real, traffic, days, local.chart]);

  const views = real && traffic ? traffic.totals.pageviews : local.views;
  const leads = real && traffic ? traffic.totals.leads : content.leads.length;
  const ctas = real && traffic ? traffic.totals.ctaClicks : local.ctas;
  const conversion =
    real && traffic ? traffic.totals.conversion.toFixed(1) : local.conversion;

  const projects =
    real && traffic
      ? traffic.topProjects.map((p) => [p.label, p.value] as [string, number])
      : local.topProjects;

  const devices = real && traffic ? traffic.devices : local.devices;
  const geo = real && traffic ? traffic.countries : local.regions;

  const published = content.projects.filter((p) => p.status === "published").length;
  const newLeads = content.leads.filter((l) => l.stage === "new").length;
  const online = content.site.status === "online";

  const statusBadge = (() => {
    if (trafficStatus === "loading") return { tone: "blue" as const, label: "A atualizar" };
    if (real) return { tone: "green" as const, label: "Dados reais" };
    if (trafficStatus === "no-key") return { tone: "amber" as const, label: "Chave em falta" };
    if (trafficStatus === "unavailable") return { tone: "amber" as const, label: "Amostra local" };
    return { tone: "zinc" as const, label: "Amostra local" };
  })();

  const statusText =
    real && traffic
      ? `Tráfego agregado no servidor (Neon): ${traffic.totals.sessions} sessões distintas nos últimos ${days} dias. Sem cookies e sem guardar IP.`
      : trafficStatus === "no-key"
        ? "Define a chave de publicação em Definições para desbloquear o tráfego real de todos os visitantes."
        : trafficStatus === "unavailable"
          ? `${trafficError || "Tráfego real indisponível."} A mostrar apenas os eventos deste navegador.`
          : trafficStatus === "loading"
            ? "A carregar o tráfego real do servidor."
            : "As métricas abaixo são recolhidas apenas neste navegador. Visitas de outros dispositivos não aparecem aqui.";

  return (
    <div className="p-5 md:p-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-zinc-900">Visão geral</h1>
          <p className="text-[13px] text-zinc-500">
            Bem-vindo de volta, {content.site.name.split(" ")[0]}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-zinc-200 bg-white p-0.5">
            {[7, 30].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setDays(value);
                  void refreshTraffic(value);
                }}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors",
                  days === value
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-500 hover:text-zinc-900",
                )}
              >
                {value} dias
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void refreshTraffic(days)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13px] font-medium text-zinc-800 hover:bg-zinc-50 shadow-xs disabled:opacity-50"
            disabled={trafficStatus === "loading"}
          >
            <RefreshCw size={14} className={cn(trafficStatus === "loading" && "animate-spin")} />
            Atualizar
          </button>
          <a
            href={SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13px] font-medium text-zinc-800 hover:bg-zinc-50 shadow-xs"
          >
            <span>Ver site ao vivo</span> <ArrowUpRight size={14} />
          </a>
          <button
            type="button"
            onClick={() => patchSite({ status: online ? "maintenance" : "online" })}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors",
              online
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100",
            )}
          >
            <Circle size={8} className={cn("fill-current", online ? "text-emerald-500" : "text-amber-500")} />
            {online ? "Site online" : "Em manutenção"}
          </button>
        </div>
      </header>

      {/* Ações rápidas */}
      <div className="mb-6 flex flex-wrap items-center gap-2.5 rounded-xl border border-zinc-200 bg-white p-3 shadow-xs">
        <Link
          to={`${ADMIN_BASE_PATH}/projects`}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-3.5 py-2 text-[13px] font-medium text-white transition-transform active:scale-95 hover:bg-zinc-800"
        >
          <FolderPlus size={14} />
          Novo projeto
        </Link>
        <Link
          to={`${ADMIN_BASE_PATH}/pricing`}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-[13px] font-medium text-zinc-800 transition-colors hover:bg-zinc-100"
        >
          <CreditCard size={14} />
          Preços e pacotes
        </Link>
        <Link
          to={`${ADMIN_BASE_PATH}/leads`}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-[13px] font-medium text-zinc-800 transition-colors hover:bg-zinc-100"
        >
          <Inbox size={14} />
          Contactos
          {newLeads > 0 && (
            <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
              {newLeads}
            </span>
          )}
        </Link>
        <Link
          to={`${ADMIN_BASE_PATH}/settings`}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-[13px] font-medium text-zinc-800 transition-colors hover:bg-zinc-100"
        >
          <Settings2 size={14} />
          Definições
        </Link>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
        {real && traffic && (
          <span className="text-[11px] text-zinc-400">
            Atualizado {new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit" }).format(traffic.generatedAt)}
          </span>
        )}
      </div>
      <p className="mb-3 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-zinc-400">
        <Info size={13} className="mt-px shrink-0" />
        <span>{statusText}</span>
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Visualizações"
          value={views}
          sub={real ? `nos últimos ${days} dias` : "neste navegador"}
          accent
        />
        <StatCard
          label="Contactos"
          value={leads}
          sub={real ? `no período · ${newLeads} novos neste browser` : `${newLeads} novos`}
        />
        <StatCard
          label="Cliques no CTA"
          value={ctas}
          sub={real ? "no período" : "“Começar uma conversa”"}
        />
        <StatCard
          label="Conversão"
          value={`${conversion}%`}
          sub={real ? "contactos / visitas" : "visitas → contactos"}
        />
      </div>

      {real && traffic && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Vital
            label="LCP"
            value={traffic.vitals.lcp}
            format={(v) => `${(v / 1000).toFixed(2)} s`}
            tone={vitalTone(traffic.vitals.lcp, 2500, 4000)}
          />
          <Vital
            label="INP"
            value={traffic.vitals.inp}
            format={(v) => `${Math.round(v)} ms`}
            tone={vitalTone(traffic.vitals.inp, 200, 500)}
          />
          <Vital
            label="CLS"
            value={traffic.vitals.cls}
            format={(v) => v.toFixed(3)}
            tone={vitalTone(traffic.vitals.cls, 0.1, 0.25)}
          />
          <Vital
            label="FCP"
            value={traffic.vitals.fcp}
            format={(v) => `${(v / 1000).toFixed(2)} s`}
            tone={vitalTone(traffic.vitals.fcp, 1800, 3000)}
          />
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card
          title={`Últimos ${real ? days : 7} dias`}
          desc={real ? "Visualizações de página de todos os visitantes" : "Visualizações registadas neste navegador"}
          className="lg:col-span-2"
        >
          <Bars
            data={chart}
            emptyLabel={
              real
                ? "Sem visitas neste período. Os dados aparecem assim que o site receber tráfego."
                : "Sem visitas nos últimos 7 dias. Os dados aparecem assim que o site for visitado neste navegador."
            }
            ariaLabel={`Visualizações dos últimos ${real ? days : 7} dias`}
          />
        </Card>
        <Card title="Dispositivos">
          {devices.length === 0 ? (
            <p className="text-[13px] text-zinc-400">Sem dados ainda.</p>
          ) : (
            <Split items={devices} />
          )}
          <div className="mt-5">
            <p className="mb-2 text-[12px] font-medium uppercase tracking-[0.08em] text-zinc-400">
              {real ? "Países" : "Regiões (fuso horário)"}
            </p>
            {geo.length === 0 ? (
              <p className="text-[13px] text-zinc-400">Sem dados ainda.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {geo.map((item) => (
                  <li key={item.label} className="flex justify-between gap-3 text-[13px]">
                    <span className="truncate text-zinc-600">{item.label}</span>
                    <span className="tabular-nums text-zinc-900">{item.value}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Projetos mais vistos" desc={real ? "Eventos project_view no período" : undefined}>
          {projects.length === 0 ? (
            <Empty title="Sem visitas registadas" hint="Os dados aparecem à medida que o site é visitado." />
          ) : (
            <ul className="flex flex-col gap-2">
              {projects.map(([name, n], i) => (
                <li key={name} className="flex items-center gap-3 border-b border-zinc-100 pb-2 last:border-0">
                  <span className="font-mono text-[11px] text-zinc-400">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1 truncate text-[14px] text-zinc-800">{name}</span>
                  <span className="tabular-nums text-[13px] font-medium text-zinc-900">{n}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {real && traffic ? (
          <Card title="Páginas mais vistas" desc="Tráfego real no período selecionado">
            {traffic.topPages.length === 0 ? (
              <Empty title="Sem páginas registadas" hint="Os dados aparecem após as primeiras visitas." />
            ) : (
              <ul className="flex flex-col gap-2">
                {traffic.topPages.map((page, i) => (
                  <li key={page.label} className="flex items-center gap-3 border-b border-zinc-100 pb-2 last:border-0">
                    <span className="font-mono text-[11px] text-zinc-400">{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex-1 truncate font-mono text-[12px] text-zinc-700">{page.label}</span>
                    <span className="tabular-nums text-[13px] font-medium text-zinc-900">{page.value}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ) : (
          <Card title="Atividade recente">
            {content.activity.length === 0 ? (
              <Empty title="Sem atividade" hint="As alterações que fizeres no painel aparecem aqui." />
            ) : (
              <ul className="flex max-h-[260px] flex-col gap-2 overflow-y-auto">
                {content.activity.map((a) => (
                  <li key={a.id} className="flex items-baseline gap-3 border-b border-zinc-100 pb-2 last:border-0">
                    <span className="flex-1 text-[13px] text-zinc-700">{a.text}</span>
                    <span className="shrink-0 text-[11px] text-zinc-400">{formatDate(a.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>

      {real && traffic && (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card title="Origens de tráfego" desc="Referrer da primeira página vista">
            {traffic.sources.length === 0 ? (
              <p className="text-[13px] text-zinc-400">Sem dados ainda.</p>
            ) : (
              <Split items={traffic.sources} />
            )}
          </Card>
          <Card title="Atividade recente">
            {content.activity.length === 0 ? (
              <Empty title="Sem atividade" hint="As alterações que fizeres no painel aparecem aqui." />
            ) : (
              <ul className="flex max-h-[260px] flex-col gap-2 overflow-y-auto">
                {content.activity.map((a) => (
                  <li key={a.id} className="flex items-baseline gap-3 border-b border-zinc-100 pb-2 last:border-0">
                    <span className="flex-1 text-[13px] text-zinc-700">{a.text}</span>
                    <span className="shrink-0 text-[11px] text-zinc-400">{formatDate(a.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-[12px] uppercase tracking-[0.08em] text-zinc-400">Conteúdo</p>
          <p className="mt-2 text-[15px] text-zinc-900">
            {published} projetos publicados · {content.services.length} serviços
          </p>
          <Link to={`${ADMIN_BASE_PATH}/projects`} className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-zinc-900">
            Gerir projetos <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-[12px] uppercase tracking-[0.08em] text-zinc-400">Media</p>
          <p className="mt-2 text-[15px] text-zinc-900">{content.media.length} ficheiros</p>
          <Link to={`${ADMIN_BASE_PATH}/media`} className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-zinc-900">
            Abrir biblioteca <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="text-[12px] uppercase tracking-[0.08em] text-zinc-400">Publicação</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={online ? "green" : "amber"}>{online ? "Online" : "Manutenção"}</Badge>
            <Badge tone={hasUnsavedChanges ? "amber" : savedAt ? "green" : "zinc"}>
              {hasUnsavedChanges ? "Por publicar" : savedAt ? "Publicado" : "Sem publicação"}
            </Badge>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-zinc-500">
            {hasUnsavedChanges
              ? "As alterações estão guardadas apenas neste navegador."
              : savedAt
                ? `${lastSaveSource === "github" ? "Site atualizado" : "Guardado localmente"} · ${new Intl.DateTimeFormat(
                    "pt-PT",
                    { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" },
                  ).format(savedAt)}`
                : "Ainda não publicaste alterações."}
          </p>
          <a
            href={SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-zinc-900"
          >
            Abrir o site <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
