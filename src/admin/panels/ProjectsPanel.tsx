import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  GripVertical,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { cn } from "@/utils/cn";
import { slugify, uid } from "../storage";
import { useCms } from "../store";
import type { Block, BlockType, CmsProject, Status } from "../types";
import {
  Badge,
  Btn,
  Card,
  ColorInput,
  Empty,
  Field,
  ImagePicker,
  Input,
  LineList,
  SearchInput,
  Select,
  TagInput,
  Textarea,
  Toggle,
} from "../ui";

const emptyProject = (order: number): CmsProject => ({
  id: uid(),
  slug: "novo-projeto",
  index: String(order + 1).padStart(2, "0"),
  title: "Novo projeto",
  category: "Categoria",
  client: "",
  year: String(new Date().getFullYear()),
  url: "",
  repo: "",
  summary: "",
  description: "",
  layout: "full",
  objectPosition: "center 35%",
  tone: "light",
  featured: false,
  order,
  status: "draft",
  palette: [],
  tech: [],
  services: [],
  tags: [],
  cover: { src: "", alt: "", w: 1600, h: 900 },
  gallery: [],
  meta: { role: "", type: "", stack: [] },
  study: { overview: [], problem: [], approach: [], design: [], interaction: [], result: [] },
  blocks: [],
});

const BLOCK_LABELS: Record<BlockType, string> = {
  heading: "Título",
  text: "Texto",
  quote: "Citação",
  image: "Imagem",
  gallery: "Galeria",
  video: "Vídeo",
  metrics: "Métricas",
  compare: "Antes / Depois",
  cta: "CTA",
  spacer: "Espaço",
};

/* ------------------------------------------------------------------ */
/* Editor de blocos                                                     */
/* ------------------------------------------------------------------ */
function BlockEditor({
  blocks,
  onChange,
}: {
  blocks: Block[];
  onChange: (b: Block[]) => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const add = (type: BlockType) => {
    const base: Block = { id: uid(), type };
    if (type === "metrics") base.metrics = [{ value: "", label: "" }];
    if (type === "gallery") base.items = [{ src: "", alt: "" }];
    onChange([...blocks, base]);
  };
  const set = (id: string, patch: Partial<Block>) =>
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const drop = (target: number) => {
    if (dragIndex === null || dragIndex === target) return;
    const next = [...blocks];
    const [item] = next.splice(dragIndex, 1);
    next.splice(target, 0, item);
    onChange(next);
    setDragIndex(null);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {(Object.keys(BLOCK_LABELS) as BlockType[]).map((t) => (
          <Btn key={t} size="sm" onClick={() => add(t)}>
            <Plus size={13} /> {BLOCK_LABELS[t]}
          </Btn>
        ))}
      </div>

      {blocks.length === 0 ? (
        <Empty
          title="Case study por blocos vazio"
          hint="Adiciona blocos acima para montar a página. Se deixares vazio, é usada a estrutura clássica (Visão geral, Problema, …)."
        />
      ) : (
        <ol className="flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {blocks.map((b, i) => (
              <motion.li
                key={b.id}
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => drop(i)}
                className={cn(
                  "rounded-xl border bg-white",
                  dragIndex === i ? "border-zinc-900 opacity-60" : "border-zinc-200",
                )}
              >
                <header className="flex items-center gap-2 border-b border-zinc-100 px-3 py-2">
                  <GripVertical size={14} className="cursor-grab text-zinc-300" />
                  <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-zinc-500">
                    {String(i + 1).padStart(2, "0")} · {BLOCK_LABELS[b.type]}
                  </span>
                  <div className="ml-auto flex items-center gap-0.5">
                    <Btn variant="ghost" size="sm" onClick={() => move(i, -1)} aria-label="Subir">
                      <ArrowUp size={13} />
                    </Btn>
                    <Btn variant="ghost" size="sm" onClick={() => move(i, 1)} aria-label="Descer">
                      <ArrowDown size={13} />
                    </Btn>
                    <Btn
                      variant="ghost"
                      size="sm"
                      aria-label="Duplicar"
                      onClick={() => {
                        const next = [...blocks];
                        next.splice(i + 1, 0, { ...b, id: uid() });
                        onChange(next);
                      }}
                    >
                      <Copy size={13} />
                    </Btn>
                    <Btn
                      variant="ghost"
                      size="sm"
                      aria-label="Eliminar"
                      onClick={() => onChange(blocks.filter((x) => x.id !== b.id))}
                    >
                      <Trash2 size={13} />
                    </Btn>
                  </div>
                </header>

                <div className="flex flex-col gap-3 p-3">
                  {(b.type === "heading" || b.type === "cta") && (
                    <Input
                      value={b.title ?? ""}
                      onChange={(e) => set(b.id, { title: e.target.value })}
                      placeholder={b.type === "cta" ? "Texto do botão" : "Título da secção"}
                    />
                  )}
                  {b.type === "cta" && (
                    <Input
                      value={b.text ?? ""}
                      onChange={(e) => set(b.id, { text: e.target.value })}
                      placeholder="https://…"
                    />
                  )}
                  {(b.type === "text" || b.type === "quote") && (
                    <Textarea
                      value={b.text ?? ""}
                      onChange={(e) => set(b.id, { text: e.target.value })}
                      placeholder={b.type === "quote" ? "Citação" : "Parágrafo"}
                    />
                  )}
                  {b.type === "quote" && (
                    <Input
                      value={b.meta ?? ""}
                      onChange={(e) => set(b.id, { meta: e.target.value })}
                      placeholder="Autor / contexto"
                    />
                  )}
                  {(b.type === "image" || b.type === "video") && (
                    <>
                      {b.type === "image" ? (
                        <ImagePicker value={b.src ?? ""} onChange={(v) => set(b.id, { src: v })} />
                      ) : (
                        <Input
                          value={b.src ?? ""}
                          onChange={(e) => set(b.id, { src: e.target.value })}
                          placeholder="URL do vídeo (mp4)"
                        />
                      )}
                      <Input
                        value={b.alt ?? ""}
                        onChange={(e) => set(b.id, { alt: e.target.value })}
                        placeholder="Texto alternativo / legenda"
                      />
                      <Toggle
                        checked={!!b.wide}
                        onChange={(v) => set(b.id, { wide: v })}
                        label="Largura total"
                      />
                    </>
                  )}
                  {b.type === "gallery" && (
                    <div className="flex flex-col gap-3">
                      {(b.items ?? []).map((it, k) => (
                        <div key={k} className="flex gap-2">
                          <div className="flex-1">
                            <ImagePicker
                              value={it.src}
                              onChange={(v) =>
                                set(b.id, {
                                  items: (b.items ?? []).map((x, j) =>
                                    j === k ? { ...x, src: v } : x,
                                  ),
                                })
                              }
                            />
                          </div>
                          <Btn
                            variant="ghost"
                            size="sm"
                            className="self-start"
                            aria-label="Remover imagem"
                            onClick={() =>
                              set(b.id, { items: (b.items ?? []).filter((_, j) => j !== k) })
                            }
                          >
                            <Trash2 size={13} />
                          </Btn>
                        </div>
                      ))}
                      <Btn
                        size="sm"
                        className="self-start"
                        onClick={() => set(b.id, { items: [...(b.items ?? []), { src: "", alt: "" }] })}
                      >
                        + Imagem
                      </Btn>
                    </div>
                  )}
                  {b.type === "metrics" && (
                    <div className="flex flex-col gap-2">
                      {(b.metrics ?? []).map((m, k) => (
                        <div key={k} className="flex gap-2">
                          <Input
                            value={m.value}
                            onChange={(e) =>
                              set(b.id, {
                                metrics: (b.metrics ?? []).map((x, j) =>
                                  j === k ? { ...x, value: e.target.value } : x,
                                ),
                              })
                            }
                            placeholder="Valor"
                            className="w-32"
                          />
                          <Input
                            value={m.label}
                            onChange={(e) =>
                              set(b.id, {
                                metrics: (b.metrics ?? []).map((x, j) =>
                                  j === k ? { ...x, label: e.target.value } : x,
                                ),
                              })
                            }
                            placeholder="Etiqueta"
                          />
                          <Btn
                            variant="ghost"
                            size="sm"
                            aria-label="Remover métrica"
                            onClick={() =>
                              set(b.id, { metrics: (b.metrics ?? []).filter((_, j) => j !== k) })
                            }
                          >
                            <Trash2 size={13} />
                          </Btn>
                        </div>
                      ))}
                      <Btn
                        size="sm"
                        className="self-start"
                        onClick={() =>
                          set(b.id, { metrics: [...(b.metrics ?? []), { value: "", label: "" }] })
                        }
                      >
                        + Métrica
                      </Btn>
                    </div>
                  )}
                  {b.type === "compare" && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <ImagePicker
                        label="Antes"
                        value={b.before ?? ""}
                        onChange={(v) => set(b.id, { before: v })}
                      />
                      <ImagePicker
                        label="Depois"
                        value={b.after ?? ""}
                        onChange={(v) => set(b.id, { after: v })}
                      />
                    </div>
                  )}
                  {b.type === "spacer" && (
                    <p className="text-[13px] text-zinc-500">Espaço vertical entre secções.</p>
                  )}
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Editor de projeto                                                    */
/* ------------------------------------------------------------------ */
const TABS = ["Detalhes", "Media", "Case study", "Avançado"] as const;

function ProjectEditor({
  project,
  onClose,
}: {
  project: CmsProject;
  onClose: () => void;
}) {
  const { saveProject } = useCms();
  const [draft, setDraft] = useState<CmsProject>(project);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Detalhes");
  const set = (patch: Partial<CmsProject>) => setDraft((d) => ({ ...d, ...patch }));

  const save = () => {
    saveProject({ ...draft, slug: draft.slug || slugify(draft.title) });
    onClose();
  };

  return (
    <div className="flex h-full flex-col">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-white/90 px-5 py-3 backdrop-blur">
        <Btn variant="ghost" size="sm" onClick={onClose}>
          ← Voltar
        </Btn>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-zinc-900">{draft.title}</p>
          <p className="truncate text-[12px] text-zinc-500">/work/{draft.slug}</p>
        </div>
        {draft.url && (
          <Btn size="sm" onClick={() => window.open(draft.url, "_blank", "noopener")}>
            <ExternalLink size={13} /> Ver site
          </Btn>
        )}
        <Btn variant="primary" size="sm" onClick={save}>
          Guardar
        </Btn>
      </header>

      <nav className="flex gap-1 border-b border-zinc-200 px-5" aria-label="Separadores do projeto">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "relative px-3 py-3 text-[13px] font-medium transition-colors",
              tab === t ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-800",
            )}
          >
            {t}
            {tab === t && (
              <motion.span
                layoutId="proj-tab"
                className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-zinc-900"
                transition={{ type: "spring", stiffness: 400, damping: 34 }}
              />
            )}
          </button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto p-5">
        {tab === "Detalhes" && (
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="flex flex-col gap-4 lg:col-span-2">
              <Card title="Identificação">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nome">
                    <Input value={draft.title} onChange={(e) => set({ title: e.target.value })} />
                  </Field>
                  <Field label="Slug / URL" hint={`/work/${draft.slug}`}>
                    <Input
                      value={draft.slug}
                      onChange={(e) => set({ slug: slugify(e.target.value) })}
                    />
                  </Field>
                  <Field label="Categoria">
                    <Input value={draft.category} onChange={(e) => set({ category: e.target.value })} />
                  </Field>
                  <Field label="Cliente">
                    <Input value={draft.client} onChange={(e) => set({ client: e.target.value })} />
                  </Field>
                  <Field label="Ano">
                    <Input value={draft.year} onChange={(e) => set({ year: e.target.value })} />
                  </Field>
                  <Field label="Número (índice)">
                    <Input value={draft.index} onChange={(e) => set({ index: e.target.value })} />
                  </Field>
                  <Field label="Link do projeto">
                    <Input value={draft.url} onChange={(e) => set({ url: e.target.value })} />
                  </Field>
                  <Field label="Repositório GitHub">
                    <Input value={draft.repo} onChange={(e) => set({ repo: e.target.value })} />
                  </Field>
                </div>
              </Card>

              <Card title="Descrições">
                <div className="flex flex-col gap-4">
                  <Field label="Resumo curto" hint="Aparece no cartão da homepage">
                    <Textarea value={draft.summary} onChange={(e) => set({ summary: e.target.value })} />
                  </Field>
                  <Field label="Descrição completa">
                    <Textarea
                      value={draft.description}
                      onChange={(e) => set({ description: e.target.value })}
                      className="min-h-[140px]"
                    />
                  </Field>
                </div>
              </Card>

              <Card title="Classificação">
                <div className="flex flex-col gap-4">
                  <Field label="Tecnologias">
                    <TagInput values={draft.tech} onChange={(v) => set({ tech: v, meta: { ...draft.meta, stack: v } })} />
                  </Field>
                  <Field label="Serviços realizados">
                    <TagInput values={draft.services} onChange={(v) => set({ services: v })} />
                  </Field>
                  <Field label="Tags">
                    <TagInput values={draft.tags} onChange={(v) => set({ tags: v })} />
                  </Field>
                </div>
              </Card>
            </div>

            <div className="flex flex-col gap-4">
              <Card title="Publicação">
                <div className="flex flex-col gap-4">
                  <Field label="Estado">
                    <Select
                      value={draft.status}
                      onChange={(v) => set({ status: v as Status })}
                      options={[
                        { value: "published", label: "Publicado" },
                        { value: "draft", label: "Rascunho" },
                        { value: "archived", label: "Arquivado" },
                      ]}
                    />
                  </Field>
                  <Field label="Ordem de apresentação">
                    <Input
                      type="number"
                      value={draft.order}
                      onChange={(e) => set({ order: Number(e.target.value) })}
                    />
                  </Field>
                  <Toggle
                    checked={draft.featured}
                    onChange={(v) => set({ featured: v })}
                    label="Projeto em destaque"
                    hint="Aparece na seleção da homepage"
                  />
                </div>
              </Card>

              <Card title="Função">
                <div className="flex flex-col gap-4">
                  <Field label="Papel">
                    <Input
                      value={draft.meta.role}
                      onChange={(e) => set({ meta: { ...draft.meta, role: e.target.value } })}
                    />
                  </Field>
                  <Field label="Tipo">
                    <Input
                      value={draft.meta.type}
                      onChange={(e) => set({ meta: { ...draft.meta, type: e.target.value } })}
                    />
                  </Field>
                </div>
              </Card>
            </div>
          </div>
        )}

        {tab === "Media" && (
          <div className="flex flex-col gap-4">
            <Card title="Imagem de capa" desc="Usada na homepage, no índice e no topo do case study.">
              <div className="flex flex-col gap-4">
                <ImagePicker value={draft.cover.src} onChange={(v) => set({ cover: { ...draft.cover, src: v } })} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Texto alternativo">
                    <Input
                      value={draft.cover.alt}
                      onChange={(e) => set({ cover: { ...draft.cover, alt: e.target.value } })}
                    />
                  </Field>
                  <Field label="Enquadramento" hint="Ex.: center 30%">
                    <Input
                      value={draft.objectPosition}
                      onChange={(e) => set({ objectPosition: e.target.value })}
                    />
                  </Field>
                </div>
              </div>
            </Card>

            <Card
              title="Galeria"
              desc="Imagens usadas ao longo do case study clássico."
              right={
                <Btn
                  size="sm"
                  onClick={() =>
                    set({ gallery: [...draft.gallery, { src: "", alt: "", w: 1200, h: 900 }] })
                  }
                >
                  <Plus size={13} /> Imagem
                </Btn>
              }
            >
              {draft.gallery.length === 0 ? (
                <Empty title="Sem imagens na galeria" />
              ) : (
                <div className="flex flex-col gap-5">
                  {draft.gallery.map((g, i) => (
                    <div key={i} className="flex gap-3">
                      <div className="flex-1">
                        <ImagePicker
                          value={g.src}
                          onChange={(v) =>
                            set({
                              gallery: draft.gallery.map((x, j) => (j === i ? { ...x, src: v } : x)),
                            })
                          }
                        />
                        <Input
                          value={g.alt}
                          onChange={(e) =>
                            set({
                              gallery: draft.gallery.map((x, j) =>
                                j === i ? { ...x, alt: e.target.value } : x,
                              ),
                            })
                          }
                          placeholder="Texto alternativo"
                          className="mt-2"
                        />
                      </div>
                      <Btn
                        variant="ghost"
                        size="sm"
                        className="self-start"
                        aria-label="Remover"
                        onClick={() => set({ gallery: draft.gallery.filter((_, j) => j !== i) })}
                      >
                        <Trash2 size={14} />
                      </Btn>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title="Paleta" right={
              <Btn size="sm" onClick={() => set({ palette: [...draft.palette, { name: "Cor", hex: "#111111" }] })}>
                <Plus size={13} /> Cor
              </Btn>
            }>
              <div className="grid gap-3 sm:grid-cols-3">
                {draft.palette.map((c, i) => (
                  <div key={i} className="flex items-end gap-2">
                    <div className="flex-1">
                      <ColorInput
                        label={c.name || "Cor"}
                        value={c.hex}
                        onChange={(v) =>
                          set({ palette: draft.palette.map((x, j) => (j === i ? { ...x, hex: v } : x)) })
                        }
                      />
                      <Input
                        value={c.name}
                        onChange={(e) =>
                          set({
                            palette: draft.palette.map((x, j) =>
                              j === i ? { ...x, name: e.target.value } : x,
                            ),
                          })
                        }
                        placeholder="Nome"
                        className="mt-2"
                      />
                    </div>
                    <Btn
                      variant="ghost"
                      size="sm"
                      aria-label="Remover cor"
                      onClick={() => set({ palette: draft.palette.filter((_, j) => j !== i) })}
                    >
                      <Trash2 size={13} />
                    </Btn>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {tab === "Case study" && (
          <div className="flex flex-col gap-4">
            <Card
              title="Construtor por blocos"
              desc="Arrasta para reordenar. Se houver blocos, substituem a estrutura clássica no site."
            >
              <BlockEditor blocks={draft.blocks} onChange={(b) => set({ blocks: b })} />
            </Card>

            <Card title="Estrutura clássica" desc="Usada quando não existem blocos.">
              <div className="flex flex-col gap-5">
                {(
                  [
                    ["overview", "01 — Visão geral"],
                    ["problem", "02 — Problema"],
                    ["approach", "03 — Abordagem"],
                    ["design", "04 — Design"],
                    ["interaction", "05 — Interação"],
                    ["result", "06 — Resultado"],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key} label={label}>
                    <LineList
                      textarea
                      values={draft.study[key]}
                      onChange={(v) => set({ study: { ...draft.study, [key]: v } })}
                    />
                  </Field>
                ))}
              </div>
            </Card>
          </div>
        )}

        {tab === "Avançado" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Apresentação na homepage">
              <div className="flex flex-col gap-4">
                <Field label="Composição" hint="Define o layout editorial do cartão">
                  <Select
                    value={draft.layout}
                    onChange={(v) => set({ layout: v as CmsProject["layout"] })}
                    options={[
                      { value: "full", label: "Largura total" },
                      { value: "right", label: "Imagem à direita" },
                      { value: "left", label: "Imagem à esquerda" },
                      { value: "center", label: "Centrado" },
                    ]}
                  />
                </Field>
                <Field label="Tom da imagem" hint="Ajusta as sobreposições de texto">
                  <Select
                    value={draft.tone}
                    onChange={(v) => set({ tone: v as "dark" | "light" })}
                    options={[
                      { value: "light", label: "Clara" },
                      { value: "dark", label: "Escura" },
                    ]}
                  />
                </Field>
              </div>
            </Card>
            <Card title="Zona de risco">
              <p className="mb-3 text-[13px] text-zinc-500">
                O identificador interno é usado para ligar o projeto aos dados guardados.
              </p>
              <Field label="ID">
                <Input value={draft.id} readOnly className="font-mono text-[12px] text-zinc-500" />
              </Field>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Lista                                                                */
/* ------------------------------------------------------------------ */
export function ProjectsPanel() {
  const { content, update, saveProject, deleteProject } = useCms();
  const [editing, setEditing] = useState<CmsProject | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");

  const list = useMemo(() => {
    return content.projects
      .filter((p) => (filter === "all" ? true : p.status === filter))
      .filter((p) =>
        q ? (p.title + p.category + p.client).toLowerCase().includes(q.toLowerCase()) : true,
      )
      .sort((a, b) => a.order - b.order);
  }, [content.projects, filter, q]);

  if (editing) {
    return <ProjectEditor project={editing} onClose={() => setEditing(null)} />;
  }

  const currentMode = (content.design as any)?.workLayoutMode || "editorial";

  return (
    <div className="p-5 md:p-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-zinc-900">Projetos</h1>
          <p className="text-[13px] text-zinc-500">{content.projects.length} no total</p>
        </div>
        <Btn
          variant="primary"
          onClick={() => setEditing(emptyProject(content.projects.length))}
        >
          <Plus size={15} /> Novo projeto
        </Btn>
      </header>

      {/* Configuração da Forma de Representar os Trabalhos no Site */}
      <Card title="Modo de Representação dos Trabalhos no Portfolio" className="mb-6">
        <div className="flex flex-col gap-3">
          <p className="text-[13px] text-zinc-600">
            Escolhe como os teus trabalhos/projetos devem ser apresentados visualmente aos visitantes no site público:
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { id: "editorial", label: "Editorial", desc: "Layout assimétrico estilo Apple" },
              { id: "grid", label: "Quadrados", desc: "Grelha tipo página de produtos" },
              { id: "carousel", label: "Carrossel", desc: "Carrossel interativo 3D" },
              { id: "list", label: "Fileira / Lista", desc: "Linhas limpas (Com/Sem imagem)" },
              { id: "bento", label: "Bento Grid", desc: "Cards modernos em bento box" },
            ].map((m) => {
              const active = currentMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    update({ design: { ...content.design, workLayoutMode: m.id } as any }, `Alterou modo de exibição para ${m.label}`)
                  }
                  className={cn(
                    "flex flex-col justify-between rounded-xl border p-3 text-left transition-all",
                    active
                      ? "border-zinc-900 bg-zinc-900 text-white shadow-md ring-2 ring-zinc-900/20"
                      : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300 hover:bg-zinc-50"
                  )}
                >
                  <span className="text-[13.5px] font-semibold">{m.label}</span>
                  <span className={cn("mt-1.5 text-[11px] leading-tight", active ? "text-zinc-300" : "text-zinc-500")}>
                    {m.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="min-w-[220px] flex-1">
          <SearchInput value={q} onChange={setQ} placeholder="Procurar projeto…" />
        </div>
        {(["all", "published", "draft", "archived"] as const).map((f) => (
          <Btn
            key={f}
            size="sm"
            variant={filter === f ? "primary" : "default"}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "Todos" : f === "published" ? "Publicados" : f === "draft" ? "Rascunhos" : "Arquivados"}
          </Btn>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty title="Nenhum projeto encontrado" hint="Ajusta os filtros ou cria um novo projeto." />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {list.map((p) => (
            <motion.li
              key={p.id}
              layout
              className="group flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-3 transition-colors hover:border-zinc-300"
            >
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                {p.cover.src && (
                  <img
                    src={p.cover.src}
                    alt=""
                    className="h-full w-full object-cover"
                    style={{ objectPosition: p.objectPosition }}
                    loading="lazy"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] text-zinc-400">{p.index}</span>
                  <h3 className="truncate text-[15px] font-semibold text-zinc-900">{p.title}</h3>
                  {p.featured && <Star size={13} className="fill-amber-400 text-amber-400" />}
                  <Badge tone={p.status === "published" ? "green" : p.status === "draft" ? "amber" : "zinc"}>
                    {p.status === "published" ? "Publicado" : p.status === "draft" ? "Rascunho" : "Arquivado"}
                  </Badge>
                </div>
                <p className="truncate text-[13px] text-zinc-500">
                  {p.category} · {p.year}
                  {p.client ? ` · ${p.client}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Btn size="sm" onClick={() => setEditing(p)}>
                  <Pencil size={13} /> Editar
                </Btn>
                <Btn
                  variant="ghost"
                  size="sm"
                  aria-label="Duplicar"
                  onClick={() =>
                    saveProject({
                      ...p,
                      id: uid(),
                      slug: `${p.slug}-copia`,
                      title: `${p.title} (cópia)`,
                      status: "draft",
                      order: content.projects.length,
                    })
                  }
                >
                  <Copy size={14} />
                </Btn>
                <Btn
                  variant="ghost"
                  size="sm"
                  aria-label="Eliminar"
                  onClick={() => {
                    if (confirm(`Eliminar "${p.title}"? Esta ação não pode ser anulada.`)) {
                      deleteProject(p.id);
                    }
                  }}
                >
                  <Trash2 size={14} />
                </Btn>
              </div>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}
