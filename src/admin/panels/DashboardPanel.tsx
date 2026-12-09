import {
  ArrowUpRight,
  Circle,
  CreditCard,
  FolderPlus,
  Inbox,
  Info,
  Settings2,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { SITE_URL } from "@/components/Seo";
import { cn } from "@/utils/cn";
import { ADMIN_BASE_PATH } from "../routes";
import { formatDate } from "../storage";
import { useCms } from "../store";
import { Badge, Card, Empty, StatCard } from "../ui";

const DAY = 86400000;

function Bars({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (total === 0) {
    return (
      <div
        className="flex h-32 items-center justify-center rounded-lg border border-dashed border-zinc-200 px-4 text-center"
        role="img"
        aria-label="Sem visualizações nos últimos 7 dias"
      >
        <p className="text-[13px] text-zinc-400">
          Sem visitas nos últimos 7 dias. Os dados aparecem assim que o site for visitado neste
          navegador.
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex h-32 items-end gap-1.5"
      role="img"
      aria-label={`Visualizações dos últimos 7 dias: ${data
        .map((d) => `${d.label} ${d.value}`)
        .join(", ")}`}
    >
      {data.map((d, i) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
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
          <div className="mb-1 flex justify-between text-[13px]">
            <span className="text-zinc-600">{i.label}</span>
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

export function DashboardPanel() {
  const { content, patchSite, savedAt, hasUnsavedChanges, lastSaveSource } = useCms();
  const ev = content.events;

  const stats = useMemo(() => {
    const views = ev.filter((e) => e.name === "pageview");
    const ctas = ev.filter((e) => e.name === "cta_click");
    const projectViews = ev.filter((e) => e.name === "project_view");
    const now = Date.now();

    const days = Array.from({ length: 7 }, (_, i) => {
      const start = now - (6 - i) * DAY;
      const d = new Date(start);
      return {
        label: new Intl.DateTimeFormat("pt-PT", { weekday: "narrow" }).format(d),
        value: views.filter((e) => e.at >= start - DAY / 2 && e.at < start + DAY / 2).length,
      };
    });

    const byProject = new Map<string, number>();
    projectViews.forEach((e) => byProject.set(e.label ?? "—", (byProject.get(e.label ?? "—") ?? 0) + 1));

    const devices = [
      { label: "Desktop", value: views.filter((e) => e.device === "desktop").length },
      { label: "Mobile", value: views.filter((e) => e.device === "mobile").length },
    ];

    const regions = new Map<string, number>();
    views.forEach((e) => regions.set(e.region, (regions.get(e.region) ?? 0) + 1));

    return {
      views: views.length,
      ctas: ctas.length,
      days,
      topProjects: [...byProject.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
      devices,
      regions: [...regions.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4),
      conversion: views.length ? ((content.leads.length / views.length) * 100).toFixed(1) : "0.0",
    };
  }, [ev, content.leads.length]);

  const published = content.projects.filter((p) => p.status === "published").length;
  const newLeads = content.leads.filter((l) => l.stage === "new").length;
  const online = content.site.status === "online";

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

      <p className="mb-3 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-zinc-400">
        <Info size={13} className="mt-px shrink-0" />
        <span>
          As métricas abaixo são recolhidas apenas neste navegador. Visitas de outros
          dispositivos e visitantes reais não aparecem aqui.
        </span>
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Visualizações" value={stats.views} sub="neste navegador" accent />
        <StatCard label="Contactos" value={content.leads.length} sub={`${newLeads} novos`} />
        <StatCard label="Cliques no CTA" value={stats.ctas} sub="“Começar uma conversa”" />
        <StatCard label="Conversão" value={`${stats.conversion}%`} sub="visitas → contactos" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card
          title="Últimos 7 dias"
          desc="Visualizações de página registadas neste navegador"
          className="lg:col-span-2"
        >
          <Bars data={stats.days} />
        </Card>
        <Card title="Dispositivos">
          <Split items={stats.devices} />
          <div className="mt-5">
            <p className="mb-2 text-[12px] font-medium uppercase tracking-[0.08em] text-zinc-400">
              Regiões
            </p>
            {stats.regions.length === 0 ? (
              <p className="text-[13px] text-zinc-400">Sem dados ainda.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {stats.regions.map(([r, n]) => (
                  <li key={r} className="flex justify-between text-[13px]">
                    <span className="truncate text-zinc-600">{r}</span>
                    <span className="tabular-nums text-zinc-900">{n}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Projetos mais vistos">
          {stats.topProjects.length === 0 ? (
            <Empty title="Sem visitas registadas" hint="Os dados aparecem à medida que o site é visitado." />
          ) : (
            <ul className="flex flex-col gap-2">
              {stats.topProjects.map(([name, n], i) => (
                <li key={name} className="flex items-center gap-3 border-b border-zinc-100 pb-2 last:border-0">
                  <span className="font-mono text-[11px] text-zinc-400">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1 truncate text-[14px] text-zinc-800">{name}</span>
                  <span className="tabular-nums text-[13px] font-medium text-zinc-900">{n}</span>
                </li>
              ))}
            </ul>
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
