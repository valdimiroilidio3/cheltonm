import { CheckCheck, Copy, Download, Mail, MessageCircle, Plus, RefreshCw, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { cn } from "@/utils/cn";
import { formatDate, uid } from "../storage";
import { useCms } from "../store";
import type { Lead, LeadStage } from "../types";
import { Badge, Btn, Card, Empty, Field, Input, SearchInput, Textarea } from "../ui";

const STAGES: { id: LeadStage; label: string; tone: "blue" | "amber" | "green" | "zinc" }[] = [
  { id: "new", label: "Novo", tone: "blue" },
  { id: "contacted", label: "Contactado", tone: "amber" },
  { id: "negotiating", label: "Em negociação", tone: "amber" },
  { id: "won", label: "Fechado", tone: "green" },
  { id: "archived", label: "Arquivado", tone: "zinc" },
];

const stageInfo = (s: LeadStage) => STAGES.find((x) => x.id === s) ?? STAGES[0];

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function exportLeads(leads: Lead[]) {
  const header = [
    "Nome", "Email", "Telefone", "Empresa", "Projeto", "Orçamento", "Prazo",
    "Origem", "Estado", "Criado em", "Mensagem",
  ];
  const rows = leads.map((l) => [
    l.name, l.email, l.phone, l.company, l.projectType, l.budget, l.timeline,
    l.source, stageInfo(l.stage).label, new Date(l.createdAt).toISOString(), l.message,
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function LeadsPanel() {
  const { content, update, leadsStatus, refreshLeads } = useCms();
  const [filter, setFilter] = useState<"all" | LeadStage>("all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const setLead = (id: string, patch: Partial<Lead>) =>
    update({ leads: content.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)) });

  const list = useMemo(
    () =>
      content.leads
        .filter((l) => (filter === "all" ? true : l.stage === filter))
        .filter((l) =>
          q ? (l.name + l.email + l.company + l.message).toLowerCase().includes(q.toLowerCase()) : true,
        ),
    [content.leads, filter, q],
  );

  const active = content.leads.find((l) => l.id === openId) ?? null;
  const unread = content.leads.filter((l) => !l.read).length;
  const wa = (phone: string, name: string) =>
    `https://wa.me/${phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
      `Olá ${name}, obrigado pelo teu contacto através do portfólio!`,
    )}`;

  return (
    <div className="p-5 md:p-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-zinc-900">Contactos</h1>
          <p className="flex flex-wrap items-center gap-2 text-[13px] text-zinc-500">
            <span>
              {content.leads.length} contactos · {unread} por ler ·{" "}
              {leadsStatus === "ready"
                ? "sincronizados com o site"
                : leadsStatus === "loading"
                  ? "a sincronizar com o site…"
                  : leadsStatus === "no-key"
                    ? "chave em falta em Definições"
                    : "guardados neste navegador"}
            </span>
            <Badge tone={leadsStatus === "ready" ? "green" : leadsStatus === "loading" ? "blue" : "amber"}>
              {leadsStatus === "ready" ? "Neon" : leadsStatus === "loading" ? "A sincronizar" : "Local"}
            </Badge>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn size="sm" disabled={leadsStatus === "loading"} onClick={() => void refreshLeads()}>
            <RefreshCw size={14} className={cn(leadsStatus === "loading" && "animate-spin")} />
            Sincronizar
          </Btn>
          <Btn
            size="sm"
            disabled={unread === 0}
            onClick={() =>
              update({ leads: content.leads.map((l) => ({ ...l, read: true })) })
            }
          >
            <CheckCheck size={14} />
            Marcar tudo como lido
          </Btn>
          <Btn
            size="sm"
            disabled={list.length === 0}
            onClick={() => exportLeads(list)}
            title={`Exportar ${list.length} contacto(s) para CSV`}
          >
            <Download size={14} />
            Exportar CSV
          </Btn>
        </div>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="min-w-[220px] flex-1">
          <SearchInput value={q} onChange={setQ} placeholder="Procurar contacto…" />
        </div>
        <Btn size="sm" variant={filter === "all" ? "primary" : "default"} onClick={() => setFilter("all")}>
          Todos
        </Btn>
        {STAGES.map((s) => {
          const n = content.leads.filter((l) => l.stage === s.id).length;
          return (
            <Btn
              key={s.id}
              size="sm"
              variant={filter === s.id ? "primary" : "default"}
              onClick={() => setFilter(s.id)}
            >
              {s.label} {n > 0 && <span className="opacity-60">{n}</span>}
            </Btn>
          );
        })}
      </div>

      {list.length === 0 ? (
        <Empty
          title="Sem contactos"
          hint="Quando alguém submeter o formulário “Começar uma conversa”, aparece aqui."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {list.map((l) => {
                const info = stageInfo(l.stage);
                return (
                  <motion.li key={l.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenId(l.id);
                        if (!l.read) setLead(l.id, { read: true });
                      }}
                      className={cn(
                        "w-full rounded-xl border bg-white p-3.5 text-left transition-colors",
                        openId === l.id ? "border-zinc-900" : "border-zinc-200 hover:border-zinc-300",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        {!l.read && <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500" />}
                        <span className="truncate text-[15px] font-semibold text-zinc-900">{l.name}</span>
                        {l.company && <span className="truncate text-[13px] text-zinc-400">· {l.company}</span>}
                        <span className="ml-auto shrink-0 text-[12px] text-zinc-400">{formatDate(l.createdAt)}</span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[13px] text-zinc-600">{l.message || "—"}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <Badge tone={info.tone}>{info.label}</Badge>
                        {l.projectType && <Badge>{l.projectType}</Badge>}
                        {l.budget && <Badge>{l.budget}</Badge>}
                      </div>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>

          <div className="lg:sticky lg:top-4 lg:self-start">
            {active ? (
              <Card
                title={active.name}
                desc={active.email}
                right={
                  <Btn
                    variant="ghost"
                    size="sm"
                    aria-label="Eliminar"
                    onClick={() => {
                      if (!confirm("Eliminar este contacto?")) return;
                      update({ leads: content.leads.filter((l) => l.id !== active.id) });
                      setOpenId(null);
                    }}
                  >
                    <Trash2 size={14} />
                  </Btn>
                }
              >
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap gap-1.5">
                    {STAGES.map((s) => (
                      <Btn
                        key={s.id}
                        size="sm"
                        variant={active.stage === s.id ? "primary" : "default"}
                        onClick={() => setLead(active.id, { stage: s.id })}
                      >
                        {s.label}
                      </Btn>
                    ))}
                  </div>

                  <dl className="flex flex-col gap-2 text-[13px]">
                    {[
                      ["Projeto", active.projectType],
                      ["Orçamento", active.budget],
                      ["Prazo", active.timeline],
                      ["Telefone", active.phone],
                      ["Origem", active.source],
                    ]
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 border-b border-zinc-100 pb-2">
                          <dt className="text-zinc-500">{k}</dt>
                          <dd className="text-right font-medium text-zinc-900">{v}</dd>
                        </div>
                      ))}
                  </dl>

                  {active.message && (
                    <div className="rounded-lg bg-zinc-50 p-3 text-[13px] leading-relaxed text-zinc-700">
                      {active.message}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Btn
                      size="sm"
                      onClick={() =>
                        window.open(
                          `mailto:${active.email}?subject=${encodeURIComponent("Re: o teu projeto")}`,
                          "_blank",
                        )
                      }
                    >
                      <Mail size={13} /> Email
                    </Btn>
                    {active.phone && (
                      <Btn size="sm" onClick={() => window.open(wa(active.phone, active.name), "_blank", "noopener")}>
                        <MessageCircle size={13} /> WhatsApp
                      </Btn>
                    )}
                    <Btn
                      size="sm"
                      onClick={() => void navigator.clipboard.writeText(`${active.name} — ${active.email} ${active.phone}`)}
                    >
                      <Copy size={13} /> Copiar
                    </Btn>
                  </div>

                  <div>
                    <Field label="Notas">
                      <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Adicionar nota interna…" />
                    </Field>
                    <Btn
                      size="sm"
                      className="mt-2"
                      disabled={!note.trim()}
                      onClick={() => {
                        setLead(active.id, {
                          notes: [{ id: uid(), at: Date.now(), text: note.trim() }, ...active.notes],
                        });
                        setNote("");
                      }}
                    >
                      <Plus size={13} /> Guardar nota
                    </Btn>
                    <ul className="mt-3 flex flex-col gap-2">
                      {active.notes.map((n) => (
                        <li key={n.id} className="rounded-lg border border-zinc-200 p-2.5">
                          <p className="text-[13px] text-zinc-700">{n.text}</p>
                          <p className="mt-1 text-[11px] text-zinc-400">{formatDate(n.at)}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            ) : (
              <Card title="Detalhe">
                <p className="text-[13px] text-zinc-500">Seleciona um contacto para ver os detalhes.</p>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* Formulário manual — útil para registar contactos vindos de fora do site */
export function AddLeadCard() {
  const { addLead } = useCms();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  return (
    <Card title="Registar contacto manual">
      <div className="flex flex-col gap-3">
        <Input placeholder="Nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Textarea placeholder="Mensagem" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
        <Btn
          variant="primary"
          disabled={!form.name}
          onClick={() => {
            addLead({
              ...form,
              phone: "",
              company: "",
              projectType: "",
              budget: "",
              timeline: "",
              source: "manual",
            });
            setForm({ name: "", email: "", message: "" });
          }}
        >
          Adicionar
        </Btn>
      </div>
    </Card>
  );
}
