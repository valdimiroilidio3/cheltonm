import { Eye, EyeOff, GripVertical, Plus, Star, Trash2, Upload } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { uid } from "../storage";
import { useCms } from "../store";
import type { EducationItem, ExperienceItem, NavItem, PricingPackage, Service } from "../types";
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
  PdfPicker,
  Select,
  TagInput,
  Textarea,
  Toggle,
} from "../ui";

function Head({ title, desc }: { title: string; desc?: string }) {
  return (
    <header className="mb-6">
      <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-zinc-900">{title}</h1>
      {desc && <p className="text-[13px] text-zinc-500">{desc}</p>}
    </header>
  );
}

const Wrap = ({ children }: { children: React.ReactNode }) => (
  <div className="p-5 md:p-8">{children}</div>
);

/* ================================================================== */
/* Homepage                                                            */
/* ================================================================== */
export function HomepagePanel() {
  const { content, patchSite, saveProject } = useCms();
  const s = content.site;

  return (
    <Wrap>
      <Head title="Homepage" desc="Tudo o que aparece na página inicial." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Hero">
          <div className="flex flex-col gap-4">
            <Field label="Saudação">
              <Input value={s.hero.greeting} onChange={(e) => patchSite({ hero: { ...s.hero, greeting: e.target.value } })} />
            </Field>
            <Field label="Título" hint="Uma linha por campo — cada linha é uma linha do título gigante">
              <LineList
                values={s.hero.headline}
                onChange={(v) => patchSite({ hero: { ...s.hero, headline: v } })}
              />
            </Field>
            <Field label="Descrição">
              <Textarea value={s.hero.sub} onChange={(e) => patchSite({ hero: { ...s.hero, sub: e.target.value } })} />
            </Field>
            <Field label="Metadata">
              <Input value={s.hero.meta} onChange={(e) => patchSite({ hero: { ...s.hero, meta: e.target.value } })} />
            </Field>
            <div className="mt-2 rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 flex flex-col gap-4">
              <p className="text-[13px] font-semibold text-zinc-900 flex items-center gap-1.5">
                <span>💻</span> Wallpaper & Média para PC / Desktop
              </p>
              <ImagePicker
                label="Imagem de fundo (PC / Desktop)"
                value={s.hero.image}
                onChange={(v) => patchSite({ hero: { ...s.hero, image: v } })}
              />
              <Field label="Vídeo de fundo PC (MP4 / WebM / YouTube / Vimeo)" hint="Substitui a imagem PC se preenchido">
                <Input
                  value={s.hero.video || ""}
                  placeholder="https://exemplo.com/video.mp4 ou https://youtube.com/watch?v=..."
                  onChange={(e) => patchSite({ hero: { ...s.hero, video: e.target.value } })}
                />
              </Field>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 flex flex-col gap-4">
              <p className="text-[13px] font-semibold text-zinc-900 flex items-center gap-1.5">
                <span>📱</span> Wallpaper & Média para Telemóvel / Mobile
              </p>
              <ImagePicker
                label="Imagem de fundo (Mobile)"
                value={s.hero.imageMobile || ""}
                onChange={(v) => patchSite({ hero: { ...s.hero, imageMobile: v } })}
              />
              <Field label="Vídeo de fundo Mobile (Opcional)" hint="Se vazio, utiliza o vídeo PC ou a imagem de fundo Mobile">
                <Input
                  value={s.hero.videoMobile || ""}
                  placeholder="https://exemplo.com/video-mobile.mp4"
                  onChange={(e) => patchSite({ hero: { ...s.hero, videoMobile: e.target.value } })}
                />
              </Field>
            </div>
            <Toggle
              checked={s.hero.videoMuted !== false}
              onChange={(v) => patchSite({ hero: { ...s.hero, videoMuted: v } })}
              label="Vídeo sem som (Muted)"
              hint="Recomendado manter ativado para permitir reprodução automática nos navegadores"
            />
            <Toggle
              checked={s.hero.grayscale === true}
              onChange={(v) => patchSite({ hero: { ...s.hero, grayscale: v } })}
              label="Filtro Preto & Branco (Grayscale)"
              hint="Desativado para manter cores reais, vivas e alta definição de imagem/vídeo"
            />
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card title="Intro editorial">
            <div className="flex flex-col gap-4">
              <Field label="Frase de abertura">
                <Textarea value={s.intro.statement} onChange={(e) => patchSite({ intro: { ...s.intro, statement: e.target.value } })} />
              </Field>
              <Field label="Etiqueta do trabalho">
                <Input value={s.intro.workLabel} onChange={(e) => patchSite({ intro: { ...s.intro, workLabel: e.target.value } })} />
              </Field>
              <Field label="Título do trabalho">
                <Input value={s.intro.workTitle} onChange={(e) => patchSite({ intro: { ...s.intro, workTitle: e.target.value } })} />
              </Field>
            </div>
          </Card>

          <Card title="Estatísticas" right={
            <Btn size="sm" onClick={() => patchSite({ stats: [...s.stats, { value: "", label: "" }] })}>
              <Plus size={13} /> Adicionar
            </Btn>
          }>
            <div className="flex flex-col gap-2">
              {s.stats.map((st, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    value={st.value}
                    onChange={(e) => patchSite({ stats: s.stats.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })}
                    className="w-24"
                    placeholder="12"
                  />
                  <Input
                    value={st.label}
                    onChange={(e) => patchSite({ stats: s.stats.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })}
                    placeholder="Projetos"
                  />
                  <Btn variant="ghost" size="sm" aria-label="Remover" onClick={() => patchSite({ stats: s.stats.filter((_, j) => j !== i) })}>
                    <Trash2 size={13} />
                  </Btn>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Projetos em destaque" desc="Selecionados para a homepage.">
            <ul className="flex flex-col gap-1">
              {content.projects.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-zinc-50">
                  <label className="flex flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={p.featured}
                      onChange={(e) => saveProject({ ...p, featured: e.target.checked })}
                      className="h-4 w-4 accent-zinc-900"
                    />
                    <span className="text-[14px] text-zinc-800">{p.title}</span>
                  </label>
                  <Badge tone={p.status === "published" ? "green" : "amber"}>
                    {p.status === "published" ? "Publicado" : "Rascunho"}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Textos Decorativos & Marcas d'Água" desc="Altera os textos gigantes e marcas d'água no fundo do site.">
          <div className="flex flex-col gap-4">
            <Field label="Texto vertical de fundo (CRAFT)" hint="Palavra vertical em marca d'água na secção de competências">
              <Input
                value={s.craftWatermark || "CRAFT"}
                onChange={(e) => patchSite({ craftWatermark: e.target.value })}
                placeholder="CRAFT"
              />
            </Field>
            <Field label="Texto Gigante do Rodapé (CHELTON MAHOZE)" hint="Texto gigante animado no fundo da página">
              <Input
                value={s.giantFooterText || s.name}
                onChange={(e) => patchSite({ giantFooterText: e.target.value })}
                placeholder="CHELTON MAHOZE"
              />
            </Field>
          </div>
        </Card>

        <Card title="Faixas animadas (marquee)">
          <div className="flex flex-col gap-4">
            <Field label="Faixa de competências">
              <LineList values={s.marquee.craft} onChange={(v) => patchSite({ marquee: { ...s.marquee, craft: v } })} />
            </Field>
            <Field label="Faixa do contacto">
              <LineList values={s.marquee.cta} onChange={(v) => patchSite({ marquee: { ...s.marquee, cta: v } })} />
            </Field>
          </div>
        </Card>
      </div>

      <div className="mt-4">
        <Card title="Contacto">
          <div className="flex flex-col gap-4">
            <Field label="Título" hint="Duas linhas">
              <LineList values={s.contact.headline} onChange={(v) => patchSite({ contact: { ...s.contact, headline: v } })} />
            </Field>
            <Field label="Texto">
              <Textarea value={s.contact.text} onChange={(e) => patchSite({ contact: { ...s.contact, text: e.target.value } })} />
            </Field>
            <Field label="Texto do botão">
              <Input value={s.contact.cta} onChange={(e) => patchSite({ contact: { ...s.contact, cta: e.target.value } })} />
            </Field>
            <Field label="Marca d'água de fundo" hint="Texto decorativo grande no fundo escuro (ex: VAMOS)">
              <Input
                value={s.contact.watermark || ""}
                placeholder="VAMOS"
                onChange={(e) => patchSite({ contact: { ...s.contact, watermark: e.target.value } })}
              />
            </Field>
          </div>
        </Card>
      </div>
    </Wrap>
  );
}

/* ================================================================== */
/* Navegação                                                           */
/* ================================================================== */
export function NavigationPanel() {
  const { content, patchSite } = useCms();
  const s = content.site;
  const [drag, setDrag] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= s.nav.length || from === to) return;
    const next = [...s.nav];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    patchSite({ nav: next });
  };
  const set = (i: number, patch: Partial<NavItem>) =>
    patchSite({ nav: s.nav.map((n, j) => (j === i ? { ...n, ...patch } : n)) });

  return (
    <Wrap>
      <Head title="Navegação" desc="Ordem, nomes e visibilidade dos links." />
      <Card
        title="Menu principal"
        right={
          <Btn size="sm" onClick={() => patchSite({ nav: [...s.nav, { id: uid(), label: "Novo", target: "work", visible: true }] })}>
            <Plus size={13} /> Link
          </Btn>
        }
      >
        <ul className="flex flex-col gap-2">
          {s.nav.map((n, i) => (
            <motion.li
              key={n.id}
              layout
              draggable
              onDragStart={() => setDrag(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (drag !== null) move(drag, i);
                setDrag(null);
              }}
              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white p-2"
            >
              <GripVertical size={15} className="cursor-grab text-zinc-300" />
              <Input value={n.label} onChange={(e) => set(i, { label: e.target.value })} className="flex-1" />
              <Select
                value={n.target}
                onChange={(v) => set(i, { target: v })}
                className="w-40"
                options={[
                  { value: "work", label: "Trabalho" },
                  { value: "about", label: "Sobre" },
                  { value: "contact", label: "Contacto" },
                ]}
              />
              <Btn variant="ghost" size="sm" aria-label="Visibilidade" onClick={() => set(i, { visible: !n.visible })}>
                {n.visible ? <Eye size={15} /> : <EyeOff size={15} className="text-zinc-400" />}
              </Btn>
              <Btn variant="ghost" size="sm" aria-label="Remover" onClick={() => patchSite({ nav: s.nav.filter((_, j) => j !== i) })}>
                <Trash2 size={14} />
              </Btn>
            </motion.li>
          ))}
        </ul>
      </Card>
    </Wrap>
  );
}

/* ================================================================== */
/* Sobre + skills                                                      */
/* ================================================================== */
export function AboutPanel() {
  const { content, patchSite } = useCms();
  const s = content.site;

  return (
    <Wrap>
      <Head title="Sobre mim" desc="Apresentação, biografia e competências." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Identidade">
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome">
                <Input value={s.name} onChange={(e) => patchSite({ name: e.target.value })} />
              </Field>
              <Field label="Cargo">
                <Input value={s.role} onChange={(e) => patchSite({ role: e.target.value })} />
              </Field>
              <Field label="Nacionalidade">
                <Input value={s.nationality} onChange={(e) => patchSite({ nationality: e.target.value })} />
              </Field>
              <Field label="Localização">
                <Input value={s.base} onChange={(e) => patchSite({ base: e.target.value })} />
              </Field>
              <Field label="Rota">
                <Input value={s.route} onChange={(e) => patchSite({ route: e.target.value })} />
              </Field>
              <Field label="Coordenadas">
                <Input value={s.coordinates} onChange={(e) => patchSite({ coordinates: e.target.value })} />
              </Field>
            </div>
            <ImagePicker
              label="Fotografia"
              ratio="1 / 1"
              value={s.photo}
              onChange={(v) => patchSite({ photo: v })}
            />
          </div>
        </Card>

        <Card title="Texto de apresentação">
          <div className="flex flex-col gap-4">
            <Field label="Título" hint="Duas linhas">
              <LineList values={s.about.headline} onChange={(v) => patchSite({ about: { ...s.about, headline: v } })} />
            </Field>
            <Field label="Declaração principal">
              <Textarea
                value={s.about.statement}
                onChange={(e) => patchSite({ about: { ...s.about, statement: e.target.value } })}
                className="min-h-[140px]"
              />
            </Field>
            <Field label="Nota complementar">
              <Textarea value={s.about.note} onChange={(e) => patchSite({ about: { ...s.about, note: e.target.value } })} />
            </Field>
          </div>
        </Card>

        <Card title="Currículo (CV em PDF)" className="lg:col-span-2">
          <div className="flex flex-col gap-4">
            <PdfPicker
              url={s.cvUrl}
              fileName={s.cvFileName}
              onChange={(url, name) => patchSite({ cvUrl: url, cvFileName: name })}
              label="Upload do Ficheiro CV em PDF"
            />
            <Field label="Nome do ficheiro para transferência (personalizado)">
              <Input
                value={s.cvFileName || "Chelton_Mahoze_CV.pdf"}
                placeholder="Chelton_Mahoze_CV.pdf"
                onChange={(e) => patchSite({ cvFileName: e.target.value })}
              />
            </Field>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Competências & Textos de Fundo">
          <Field label="Título da secção (headline)">
            <Input
              value={s.skills.headline || ""}
              placeholder="Design, produto e desenvolvimento."
              onChange={(e) => patchSite({ skills: { ...s.skills, headline: e.target.value } })}
            />
          </Field>
          <div className="mt-4">
            <Field label="Descrição da secção">
              <Textarea
                value={s.skills.description || ""}
                placeholder="Crio websites, interfaces e sistemas digitais..."
                onChange={(e) => patchSite({ skills: { ...s.skills, description: e.target.value } })}
              />
            </Field>
          </div>
          <div className="mt-4 border-t border-zinc-200/80 pt-4">
            <Field label="Prática">
              <TagInput values={s.skills.practice} onChange={(v) => patchSite({ skills: { ...s.skills, practice: v } })} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Ferramentas">
              <TagInput values={s.skills.tools} onChange={(v) => patchSite({ skills: { ...s.skills, tools: v } })} />
            </Field>
          </div>
          <div className="mt-4 border-t border-zinc-200/80 pt-4 flex flex-col gap-3">
            <Field label="Texto vertical de fundo 'CRAFT'" hint="Marca d'água na secção de competências">
              <Input
                value={s.craftWatermark || "CRAFT"}
                onChange={(e) => patchSite({ craftWatermark: e.target.value })}
                placeholder="CRAFT"
              />
            </Field>
            <Field label="Texto Gigante do Rodapé 'CHELTON MAHOZE'" hint="Texto animado gigante no rodapé">
              <Input
                value={s.giantFooterText || s.name}
                onChange={(e) => patchSite({ giantFooterText: e.target.value })}
                placeholder="CHELTON MAHOZE"
              />
            </Field>
          </div>
        </Card>

        <Card title="Princípios" desc="Os três blocos da secção de filosofia.">
          <div className="flex flex-col gap-5">
            {s.principles.map((p, i) => (
              <div key={i} className="rounded-lg border border-zinc-200 p-3">
                <div className="grid gap-3 sm:grid-cols-[80px_1fr]">
                  <Field label="Nº">
                    <Input
                      value={p.index}
                      onChange={(e) => patchSite({ principles: s.principles.map((x, j) => (j === i ? { ...x, index: e.target.value } : x)) })}
                    />
                  </Field>
                  <Field label="Título">
                    <Input
                      value={p.title}
                      onChange={(e) => patchSite({ principles: s.principles.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })}
                    />
                  </Field>
                </div>
                <div className="mt-3 flex flex-col gap-3">
                  <Input
                    value={p.text}
                    onChange={(e) => patchSite({ principles: s.principles.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })}
                    placeholder="Frase curta"
                  />
                  <Textarea
                    value={p.detail}
                    onChange={(e) => patchSite({ principles: s.principles.map((x, j) => (j === i ? { ...x, detail: e.target.value } : x)) })}
                    placeholder="Detalhe"
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-4">
        <Card title="Processo" desc="Os passos do acordeão “Como trabalho”.">
          <Field label="Nota de fecho do processo" hint="Texto pequeno que aparece no rodapé desta secção">
            <Input
              value={s.process.footerNote || ""}
              placeholder="Do primeiro rabisco ao último pixel — sem atalhos."
              onChange={(e) => patchSite({ process: { ...s.process, footerNote: e.target.value } })}
            />
          </Field>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {s.process.steps.map((st, i) => (
              <div key={i} className="rounded-lg border border-zinc-200 p-3">
                <div className="flex gap-2">
                  <Input
                    value={st.index}
                    onChange={(e) => patchSite({ process: { ...s.process, steps: s.process.steps.map((x, j) => (j === i ? { ...x, index: e.target.value } : x)) } })}
                    className="w-20"
                  />
                  <Input
                    value={st.title}
                    onChange={(e) => patchSite({ process: { ...s.process, steps: s.process.steps.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) } })}
                  />
                </div>
                <Textarea
                  value={st.text}
                  onChange={(e) => patchSite({ process: { ...s.process, steps: s.process.steps.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) } })}
                  className="mt-2"
                />
                <div className="mt-2">
                  <TagInput
                    values={st.tags}
                    onChange={(v) => patchSite({ process: { ...s.process, steps: s.process.steps.map((x, j) => (j === i ? { ...x, tags: v } : x)) } })}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </Wrap>
  );
}

/* ================================================================== */
/* Serviços                                                            */
/* ================================================================== */
export function ServicesPanel() {
  const { content, update } = useCms();
  const list = [...content.services].sort((a, b) => a.order - b.order);
  const set = (id: string, patch: Partial<Service>) =>
    update({ services: content.services.map((x) => (x.id === id ? { ...x, ...patch } : x)) });

  return (
    <Wrap>
      <Head title="Serviços" desc="O que ofereces e por que preço." />
      <div className="mb-4 flex justify-end">
        <Btn
          variant="primary"
          onClick={() =>
            update({
              services: [
                ...content.services,
                { id: uid(), name: "Novo serviço", description: "", icon: "Layers", price: "", order: content.services.length, visible: true },
              ],
            })
          }
        >
          <Plus size={15} /> Novo serviço
        </Btn>
      </div>
      {list.length === 0 ? (
        <Empty title="Sem serviços" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((sv) => (
            <Card
              key={sv.id}
              title={sv.name || "Sem nome"}
              right={
                <div className="flex gap-1">
                  <Btn variant="ghost" size="sm" aria-label="Visibilidade" onClick={() => set(sv.id, { visible: !sv.visible })}>
                    {sv.visible ? <Eye size={15} /> : <EyeOff size={15} className="text-zinc-400" />}
                  </Btn>
                  <Btn
                    variant="ghost"
                    size="sm"
                    aria-label="Remover"
                    onClick={() => update({ services: content.services.filter((x) => x.id !== sv.id) })}
                  >
                    <Trash2 size={14} />
                  </Btn>
                </div>
              }
            >
              <div className="flex flex-col gap-3">
                <Field label="Nome">
                  <Input value={sv.name} onChange={(e) => set(sv.id, { name: e.target.value })} />
                </Field>
                <Field label="Descrição">
                  <Textarea value={sv.description} onChange={(e) => set(sv.id, { description: e.target.value })} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Preço inicial">
                    <Input value={sv.price} onChange={(e) => set(sv.id, { price: e.target.value })} placeholder="desde 900 €" />
                  </Field>
                  <Field label="Ordem">
                    <Input type="number" value={sv.order} onChange={(e) => set(sv.id, { order: Number(e.target.value) })} />
                  </Field>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Wrap>
  );
}

/* ================================================================== */
/* Experiência                                                         */
/* ================================================================== */
export function ExperiencePanel() {
  const { content, update } = useCms();
  const setExp = (id: string, patch: Partial<ExperienceItem>) =>
    update({ experience: content.experience.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const setEdu = (id: string, patch: Partial<EducationItem>) =>
    update({ education: content.education.map((x) => (x.id === id ? { ...x, ...patch } : x)) });

  return (
    <Wrap>
      <Head title="Experiência" desc="Percurso profissional e formação." />
      <Card
        title="Experiência"
        right={
          <Btn
            size="sm"
            onClick={() =>
              update({
                experience: [
                  { id: uid(), year: String(new Date().getFullYear()), role: "", company: "", description: "", current: false },
                  ...content.experience,
                ],
              })
            }
          >
            <Plus size={13} /> Adicionar
          </Btn>
        }
      >
        <div className="flex flex-col gap-3">
          {content.experience.map((x) => (
            <div key={x.id} className="rounded-lg border border-zinc-200 p-3">
              <div className="grid gap-3 sm:grid-cols-[100px_1fr_1fr_auto]">
                <Input value={x.year} onChange={(e) => setExp(x.id, { year: e.target.value })} placeholder="2026" />
                <Input value={x.role} onChange={(e) => setExp(x.id, { role: e.target.value })} placeholder="Função" />
                <Input value={x.company} onChange={(e) => setExp(x.id, { company: e.target.value })} placeholder="Empresa" />
                <Btn variant="ghost" size="sm" aria-label="Remover" onClick={() => update({ experience: content.experience.filter((e) => e.id !== x.id) })}>
                  <Trash2 size={14} />
                </Btn>
              </div>
              <Textarea value={x.description} onChange={(e) => setExp(x.id, { description: e.target.value })} className="mt-2" placeholder="Descrição" />
              <Toggle checked={x.current} onChange={(v) => setExp(x.id, { current: v })} label="Posição atual" />
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-4">
        <Card
          title="Formação"
          right={
            <Btn size="sm" onClick={() => update({ education: [...content.education, { id: uid(), year: "", title: "", place: "" }] })}>
              <Plus size={13} /> Adicionar
            </Btn>
          }
        >
          <div className="flex flex-col gap-2">
            {content.education.map((x) => (
              <div key={x.id} className="grid gap-2 sm:grid-cols-[100px_1fr_1fr_auto]">
                <Input value={x.year} onChange={(e) => setEdu(x.id, { year: e.target.value })} placeholder="2024" />
                <Input value={x.title} onChange={(e) => setEdu(x.id, { title: e.target.value })} placeholder="Curso" />
                <Input value={x.place} onChange={(e) => setEdu(x.id, { place: e.target.value })} placeholder="Instituição" />
                <Btn variant="ghost" size="sm" aria-label="Remover" onClick={() => update({ education: content.education.filter((e) => e.id !== x.id) })}>
                  <Trash2 size={14} />
                </Btn>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </Wrap>
  );
}

/* ================================================================== */
/* SEO                                                                 */
/* ================================================================== */
export function SeoPanel() {
  const { content, update } = useCms();
  const page = content.seo[0];
  const set = (patch: Partial<typeof page>) => update({ seo: [{ ...page, ...patch }, ...content.seo.slice(1)] });

  return (
    <Wrap>
      <Head title="SEO" desc="Como o site aparece na pesquisa e nas partilhas." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Meta dados">
          <div className="flex flex-col gap-4">
            <Field label="Meta title" hint={`${page.title.length}/60 caracteres`}>
              <Input value={page.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <Field label="Meta description" hint={`${page.description.length}/160 caracteres`}>
              <Textarea value={page.description} onChange={(e) => set({ description: e.target.value })} />
            </Field>
            <Field label="Palavras-chave">
              <Input value={page.keywords} onChange={(e) => set({ keywords: e.target.value })} />
            </Field>
            <ImagePicker label="Imagem Open Graph" value={page.ogImage} onChange={(v) => set({ ogImage: v })} />
          </div>
        </Card>

        <Card title="Pré-visualização" desc="Aproximação ao resultado na pesquisa Google.">
          <div className="rounded-lg border border-zinc-200 p-4">
            <p className="text-[12px] text-zinc-500">cheltonmahoze.com</p>
            <p className="mt-1 text-[18px] leading-snug text-[#1a0dab]">
              {page.title || "Sem título"}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-600">
              {page.description || "Sem descrição."}
            </p>
          </div>
          <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200">
            <div className="aspect-[1200/630] bg-zinc-100">
              {page.ogImage && <img src={page.ogImage} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="p-3">
              <p className="text-[11px] uppercase tracking-wide text-zinc-400">Partilha social</p>
              <p className="truncate text-[14px] font-medium text-zinc-900">{page.title}</p>
            </div>
          </div>
        </Card>
      </div>
    </Wrap>
  );
}

/* ================================================================== */
/* Design system                                                       */
/* ================================================================== */
export function DesignPanel() {
  const { content, update } = useCms();
  const d = content.design || ({} as any);
  const set = (patch: Partial<typeof d>) => update({ design: { ...d, ...patch } });

  return (
    <Wrap>
      <Head title="Design system" desc="Cores, formas e movimento — aplicados ao site em tempo real." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Cores" className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <ColorInput label="Fundo" value={d.bg} onChange={(v) => set({ bg: v })} />
            <ColorInput label="Texto" value={d.fg} onChange={(v) => set({ fg: v })} />
            <ColorInput label="Secundário" value={d.muted} onChange={(v) => set({ muted: v })} />
            <ColorInput label="Acento" value={d.accent} onChange={(v) => set({ accent: v })} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { name: "Papel", bg: "#F5F5F2", fg: "#111111", muted: "#6f6f6f", accent: "#1F3BFF" },
              { name: "Neve", bg: "#FFFFFF", fg: "#0A0A0A", muted: "#737373", accent: "#000000" },
              { name: "Areia", bg: "#EFE9E1", fg: "#1A1614", muted: "#7A6F66", accent: "#C2410C" },
              { name: "Noite", bg: "#0E0E0E", fg: "#F5F5F2", muted: "#8A8A8A", accent: "#C6F24E" },
            ].map((p) => (
              <Btn key={p.name} size="sm" onClick={() => set(p)}>
                <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: p.accent }} />
                {p.name}
              </Btn>
            ))}
          </div>
        </Card>

        <Card title="Forma">
          <Field label={`Raio dos cantos — ${d.radius}px`}>
            <input
              type="range"
              min={0}
              max={24}
              value={d.radius}
              onChange={(e) => set({ radius: Number(e.target.value) })}
              className="w-full accent-zinc-900"
            />
          </Field>
          <div className="mt-4 flex gap-2">
            {[0, 4, 8, 16].map((r) => (
              <Btn key={r} size="sm" variant={d.radius === r ? "primary" : "default"} onClick={() => set({ radius: r })}>
                {r}px
              </Btn>
            ))}
          </div>
        </Card>

        <Card title="Modo de Exibição dos Trabalhos" className="lg:col-span-3">
          <Field label="Como representar os projetos no site" hint="Escolhe o estilo visual padrão para a secção de trabalho">
            <Select
              value={d.workLayoutMode || "editorial"}
              onChange={(v) => set({ workLayoutMode: v })}
              options={[
                { value: "editorial", label: "Editorial Assimétrico (Assinatura Chelton)" },
                { value: "grid", label: "Quadrados / Product Cards (Estilo E-commerce)" },
                { value: "carousel", label: "Carrossel 3D Horizontal (Slider Interativo)" },
                { value: "list", label: "Fileira / Lista Minimalista (Com/Sem Imagem)" },
                { value: "bento", label: "Bento Box / Dynamic Cards Grid" },
              ]}
            />
          </Field>
        </Card>

        <Card title="Tipografia & Fontes Personalizadas" className="lg:col-span-3">
          <div className="flex flex-col gap-5">
            {/* Font Upload Box */}
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-[13.5px] font-semibold text-zinc-900 mb-1">
                Upload de Fonte Personalizada (.woff / .woff2 / .ttf / .otf)
              </p>
              <p className="text-[12px] text-zinc-500 mb-3">
                Carrega qualquer ficheiro de fonte do teu computador para aplicar no site inteiro ou em partes específicas.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-3.5 py-2 text-[13px] font-medium text-white cursor-pointer hover:bg-zinc-800 transition-colors">
                  <Upload size={14} /> Carregar Ficheiro de Fonte
                  <input
                    type="file"
                    accept=".woff,.woff2,.ttf,.otf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const fontName = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_");
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const dataUrl = ev.target?.result as string;
                        set({ customFontName: fontName, customFontDataUrl: dataUrl, fontHeading: fontName });
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>

                {d.customFontName && (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[12px] text-emerald-800 font-medium">
                    <span>⭐ Fonte enviada: <strong>{d.customFontName}</strong></span>
                    <button
                      type="button"
                      onClick={() => set({ customFontName: undefined, customFontDataUrl: undefined })}
                      className="ml-1 text-emerald-700 hover:text-red-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Font Selector Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(() => {
                const fontOpts = [
                  ...(d.customFontName ? [{ value: d.customFontName, label: `⭐ ${d.customFontName} (Upload)` }] : []),
                  { value: "Geist", label: "Geist (Moderno Clean)" },
                  { value: "Syne", label: "Syne (Artístico & Avant-Garde)" },
                  { value: "Outfit", label: "Outfit (Futurista)" },
                  { value: "Playfair Display", label: "Playfair Display (Serif Luxo)" },
                  { value: "Space Grotesk", label: "Space Grotesk (Tech Geométrico)" },
                  { value: "Bebas Neue", label: "Bebas Neue (Caixa Alta)" },
                  { value: "Cinzel", label: "Cinzel (Clássico)" },
                  { value: "system-ui", label: "System UI" },
                  { value: "Georgia", label: "Georgia (Serif)" },
                ];
                return (
                  <>
                    <Field label="Fonte dos Títulos">
                      <Select value={d.fontHeading} onChange={(v) => set({ fontHeading: v })} options={fontOpts} />
                    </Field>

                    <Field label="Fonte do Corpo">
                      <Select value={d.fontBody} onChange={(v) => set({ fontBody: v })} options={fontOpts} />
                    </Field>

                    <Field label="Fonte da Marca d'Água (CRAFT)">
                      <Select value={d.fontCraftFamily || d.fontHeading} onChange={(v) => set({ fontCraftFamily: v })} options={fontOpts} />
                    </Field>

                    <Field label="Fonte do Rodapé (CHELTON)">
                      <Select value={d.fontGiantFooterFamily || d.fontHeading} onChange={(v) => set({ fontGiantFooterFamily: v })} options={fontOpts} />
                    </Field>
                  </>
                );
              })()}
            </div>

            {/* Animations Grid */}
            <div className="mt-2 border-t border-zinc-200/80 pt-4">
              <p className="text-[13.5px] font-semibold text-zinc-900 mb-3">
                Animações dos Textos em Destaque
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Animação da Marca d'Água (CRAFT)">
                  <Select
                    value={d.craftAnimation || "none"}
                    onChange={(v) => set({ craftAnimation: v as any })}
                    options={[
                      { value: "none", label: "Deslize com Scroll (Padrão)" },
                      { value: "pulse", label: "Pulso de Opacidade" },
                      { value: "float", label: "Flutuação Vertical Contínua" },
                      { value: "glow", label: "Brilho & Iluminação" },
                    ]}
                  />
                </Field>

                <Field label="Animação do Rodapé (CHELTON MAHOZE)">
                  <Select
                    value={d.footerGiantAnimation || "none"}
                    onChange={(v) => set({ footerGiantAnimation: v as any })}
                    options={[
                      { value: "none", label: "Subida com Scroll (Padrão)" },
                      { value: "pulse", label: "Pulso Suave" },
                      { value: "float", label: "Flutuação Suave" },
                      { value: "glow", label: "Brilho & Sombra de Luz" },
                    ]}
                  />
                </Field>
              </div>
            </div>
          </div>
        </Card>

        <Card title="Ajuste Detalhado da Hero — Tamanhos de Texto" className="lg:col-span-3">
          <p className="text-[13px] text-zinc-500 mb-4">
            Controle individualmente o tamanho de cada elemento de texto da secção Hero.
          </p>

          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
            {/* 1. Saudação */}
            <Field label={`1. Saudação — ${(d.fontSizeHeroGreeting ?? 1.0).toFixed(2)}x`}>
              <input
                type="range"
                min={0.7}
                max={2.0}
                step={0.05}
                value={d.fontSizeHeroGreeting ?? 1.0}
                onChange={(e) => set({ fontSizeHeroGreeting: parseFloat(e.target.value) })}
                className="w-full accent-zinc-900"
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {[0.8, 1.0, 1.25, 1.5].map((v) => (
                  <Btn
                    key={v}
                    size="sm"
                    variant={(d.fontSizeHeroGreeting ?? 1.0) === v ? "primary" : "default"}
                    onClick={() => set({ fontSizeHeroGreeting: v })}
                  >
                    {v}x
                  </Btn>
                ))}
              </div>
            </Field>

            {/* 2. Título Principal */}
            <Field label={`2. Título Principal — ${(d.fontSizeHeroHeadline ?? 1.0).toFixed(2)}x`}>
              <input
                type="range"
                min={0.7}
                max={2.2}
                step={0.05}
                value={d.fontSizeHeroHeadline ?? 1.0}
                onChange={(e) => set({ fontSizeHeroHeadline: parseFloat(e.target.value) })}
                className="w-full accent-zinc-900"
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {[0.8, 1.0, 1.25, 1.5, 1.8].map((v) => (
                  <Btn
                    key={v}
                    size="sm"
                    variant={(d.fontSizeHeroHeadline ?? 1.0) === v ? "primary" : "default"}
                    onClick={() => set({ fontSizeHeroHeadline: v })}
                  >
                    {v}x
                  </Btn>
                ))}
              </div>
            </Field>

            {/* 3. Descrição / Subtítulo */}
            <Field label={`3. Descrição / Subtítulo — ${(d.fontSizeHeroSub ?? 1.0).toFixed(2)}x`}>
              <input
                type="range"
                min={0.7}
                max={2.0}
                step={0.05}
                value={d.fontSizeHeroSub ?? 1.0}
                onChange={(e) => set({ fontSizeHeroSub: parseFloat(e.target.value) })}
                className="w-full accent-zinc-900"
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {[0.8, 1.0, 1.2, 1.4].map((v) => (
                  <Btn
                    key={v}
                    size="sm"
                    variant={(d.fontSizeHeroSub ?? 1.0) === v ? "primary" : "default"}
                    onClick={() => set({ fontSizeHeroSub: v })}
                  >
                    {v}x
                  </Btn>
                ))}
              </div>
            </Field>

            {/* 4. Metadata / Localização */}
            <Field label={`4. Metadata / Localização — ${(d.fontSizeHeroMeta ?? 1.0).toFixed(2)}x`}>
              <input
                type="range"
                min={0.7}
                max={2.0}
                step={0.05}
                value={d.fontSizeHeroMeta ?? 1.0}
                onChange={(e) => set({ fontSizeHeroMeta: parseFloat(e.target.value) })}
                className="w-full accent-zinc-900"
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {[0.8, 1.0, 1.25, 1.5].map((v) => (
                  <Btn
                    key={v}
                    size="sm"
                    variant={(d.fontSizeHeroMeta ?? 1.0) === v ? "primary" : "default"}
                    onClick={() => set({ fontSizeHeroMeta: v })}
                  >
                    {v}x
                  </Btn>
                ))}
              </div>
            </Field>

            {/* 5. Texto de Rolagem */}
            <Field label={`5. Texto de Rolagem (Scroll) — ${(d.fontSizeHeroScroll ?? 1.0).toFixed(2)}x`}>
              <input
                type="range"
                min={0.7}
                max={2.0}
                step={0.05}
                value={d.fontSizeHeroScroll ?? 1.0}
                onChange={(e) => set({ fontSizeHeroScroll: parseFloat(e.target.value) })}
                className="w-full accent-zinc-900"
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {[0.8, 1.0, 1.25, 1.5].map((v) => (
                  <Btn
                    key={v}
                    size="sm"
                    variant={(d.fontSizeHeroScroll ?? 1.0) === v ? "primary" : "default"}
                    onClick={() => set({ fontSizeHeroScroll: v })}
                  >
                    {v}x
                  </Btn>
                ))}
              </div>
            </Field>

            {/* 6. Texto do Resto do Site */}
            <Field label={`6. Resto do Site (Geral) — ${(d.fontSizeGlobal ?? 1.0).toFixed(2)}x`}>
              <input
                type="range"
                min={0.85}
                max={1.5}
                step={0.05}
                value={d.fontSizeGlobal ?? 1.0}
                onChange={(e) => set({ fontSizeGlobal: parseFloat(e.target.value) })}
                className="w-full accent-zinc-900"
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {[0.9, 1.0, 1.15, 1.3].map((v) => (
                  <Btn
                    key={v}
                    size="sm"
                    variant={(d.fontSizeGlobal ?? 1.0) === v ? "primary" : "default"}
                    onClick={() => set({ fontSizeGlobal: v })}
                  >
                    {v}x
                  </Btn>
                ))}
              </div>
            </Field>
            {/* 7. Texto Vertical CRAFT */}
            <Field label={`7. Marca d'Água CRAFT — ${(d.fontSizeCraft ?? 1.0).toFixed(2)}x`}>
              <input
                type="range"
                min={0.6}
                max={2.5}
                step={0.05}
                value={d.fontSizeCraft ?? 1.0}
                onChange={(e) => set({ fontSizeCraft: parseFloat(e.target.value) })}
                className="w-full accent-zinc-900"
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {[0.8, 1.0, 1.3, 1.6, 2.0].map((v) => (
                  <Btn
                    key={v}
                    size="sm"
                    variant={(d.fontSizeCraft ?? 1.0) === v ? "primary" : "default"}
                    onClick={() => set({ fontSizeCraft: v })}
                  >
                    {v}x
                  </Btn>
                ))}
              </div>
            </Field>

            {/* 8. Texto Gigante Rodapé */}
            <Field label={`8. Rodapé CHELTON MAHOZE — ${(d.fontSizeGiantFooter ?? 1.0).toFixed(2)}x`}>
              <input
                type="range"
                min={0.6}
                max={2.5}
                step={0.05}
                value={d.fontSizeGiantFooter ?? 1.0}
                onChange={(e) => set({ fontSizeGiantFooter: parseFloat(e.target.value) })}
                className="w-full accent-zinc-900"
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {[0.8, 1.0, 1.3, 1.6, 2.0].map((v) => (
                  <Btn
                    key={v}
                    size="sm"
                    variant={(d.fontSizeGiantFooter ?? 1.0) === v ? "primary" : "default"}
                    onClick={() => set({ fontSizeGiantFooter: v })}
                  >
                    {v}x
                  </Btn>
                ))}
              </div>
            </Field>
          </div>

          <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-900 p-6 text-white overflow-hidden relative">
            <span
              className="block font-mono uppercase tracking-[0.14em] text-white/70 mb-2"
              style={{ fontSize: `${11 * (d.fontSizeHeroGreeting ?? 1.0)}px` }}
            >
              OLÁ, SOU O CHELTON MAHOZE
            </span>
            <h2
              className="font-medium tracking-[-0.045em] leading-[0.9] uppercase text-white mb-4"
              style={{ fontSize: `${38 * (d.fontSizeHeroHeadline ?? 1.0)}px` }}
            >
              UI/UX & DIGITAL DESIGNER
            </h2>
            <p
              className="text-white/80 max-w-lg mb-4"
              style={{ fontSize: `${15 * (d.fontSizeHeroSub ?? 1.0)}px` }}
            >
              Com 3+ anos de experiência a desenhar interfaces e marcas digitais.
            </p>
            <div className="flex justify-between items-center border-t border-white/10 pt-3">
              <span
                className="font-mono text-white/60 uppercase"
                style={{ fontSize: `${11 * (d.fontSizeHeroMeta ?? 1.0)}px` }}
              >
                MAPUTO & LISBOA
              </span>
              <span
                className="font-mono text-white/60 uppercase"
                style={{ fontSize: `${11 * (d.fontSizeHeroScroll ?? 1.0)}px` }}
              >
                ROLA PARA EXPLORAR ↓
              </span>
            </div>
          </div>
        </Card>

        <Card title="Movimento">
          <Toggle checked={d.animations} onChange={(v) => set({ animations: v })} label="Animações" hint="Desligar torna o site estático" />
          <Toggle checked={d.pageTransitions} onChange={(v) => set({ pageTransitions: v })} label="Transições de página" />
          <Toggle checked={d.cursorEffects} onChange={(v) => set({ cursorEffects: v })} label="Cursor personalizado" />
          <Toggle checked={d.grain} onChange={(v) => set({ grain: v })} label="Grão de filme" />
        </Card>
      </div>
    </Wrap>
  );
}

/* ================================================================== */
/* Testemunhos & Recomendações                                        */
/* ================================================================== */
export function TestimonialsPanel() {
  const { content, saveTestimonial, deleteTestimonial } = useCms();
  const list = content.testimonials ?? [];

  const add = () => {
    saveTestimonial({
      id: uid(),
      author: "Novo Cliente",
      role: "Cargo / Função",
      company: "Empresa",
      avatar: "",
      quote: "Escreva aqui o depoimento ou recomendação do cliente...",
      rating: 5,
      order: list.length + 1,
      visible: true,
    });
  };

  return (
    <Wrap>
      <Head title="Testemunhos & Recomendações" desc="Gerencie depoimentos e avaliações dos seus clientes." />
      <div className="mb-4 flex items-center justify-between">
        <span className="text-[13px] font-medium text-zinc-500">
          {list.length} {list.length === 1 ? "testemunho configurado" : "testemunhos configurados"}
        </span>
        <Btn onClick={add}>
          <Plus size={14} /> Adicionar testemunho
        </Btn>
      </div>

      {list.length === 0 ? (
        <Empty
          title="Nenhum testemunho"
          hint="Adicione depoimentos para aumentar a autoridade do seu portfólio."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((t) => (
            <Card
              key={t.id}
              title={t.author || "Sem nome"}
              right={
                <div className="flex items-center gap-1">
                  <Btn variant="ghost" size="sm" onClick={() => saveTestimonial({ ...t, visible: !t.visible })}>
                    {t.visible ? <Eye size={15} /> : <EyeOff size={15} className="text-zinc-400" />}
                  </Btn>
                  <Btn variant="ghost" size="sm" onClick={() => deleteTestimonial(t.id)}>
                    <Trash2 size={14} />
                  </Btn>
                </div>
              }
            >
              <div className="flex flex-col gap-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Nome do Autor">
                    <Input value={t.author} onChange={(e) => saveTestimonial({ ...t, author: e.target.value })} />
                  </Field>
                  <Field label="Cargo / Função">
                    <Input value={t.role} onChange={(e) => saveTestimonial({ ...t, role: e.target.value })} />
                  </Field>
                  <Field label="Empresa">
                    <Input value={t.company} onChange={(e) => saveTestimonial({ ...t, company: e.target.value })} />
                  </Field>
                  <Field label="Classificação (Estrelas)">
                    <Select
                      value={String(t.rating || 5)}
                      onChange={(v) => saveTestimonial({ ...t, rating: Number(v) })}
                      options={[
                        { value: "5", label: "⭐⭐⭐⭐⭐ (5 estrelas)" },
                        { value: "4", label: "⭐⭐⭐⭐ (4 estrelas)" },
                        { value: "3", label: "⭐⭐⭐ (3 estrelas)" },
                      ]}
                    />
                  </Field>
                </div>
                <ImagePicker
                  label="Foto / Avatar do Autor"
                  ratio="1 / 1"
                  value={t.avatar}
                  onChange={(v) => saveTestimonial({ ...t, avatar: v })}
                />
                <Field label="Depoimento / Recomendação">
                  <Textarea
                    value={t.quote}
                    onChange={(e) => saveTestimonial({ ...t, quote: e.target.value })}
                    className="min-h-[100px]"
                  />
                </Field>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Wrap>
  );
}
/* ================================================================== */
/* Pricing / Pacotes                                                   */
/* ================================================================== */
export function PricingPanel() {
  const { content, update } = useCms();
  const packages = (content.pricing ?? []).sort((a, b) => a.order - b.order);

  const save = (pkg: PricingPackage) => {
    const next = packages.some((p) => p.id === pkg.id)
      ? packages.map((p) => (p.id === pkg.id ? pkg : p))
      : [...packages, pkg];
    update({ pricing: next }, `Pacote "${pkg.name}" atualizado`);
  };

  const remove = (id: string) => {
    update({ pricing: packages.filter((p) => p.id !== id) }, "Pacote removido");
  };

  const add = () => {
    const pkg: PricingPackage = {
      id: uid(),
      name: "Novo Pacote",
      badge: "Novo",
      popular: false,
      scope: "Orçamento personalizado",
      desc: "Descrição do pacote...",
      features: ["Característica 1"],
      cta: "Pedir orçamento",
      accentColor: "from-blue-500/20 to-indigo-500/0",
      order: packages.length,
      visible: true,
    };
    update({ pricing: [...packages, pkg] }, "Novo pacote criado");
  };

  return (
    <Wrap>
      <Head title="Pricing / Pacotes" desc="Gere os pacotes de serviços que aparecem na secção de preços." />
      <div className="mb-4 flex items-center justify-between">
        <span className="text-[13px] font-medium text-zinc-500">
          {packages.length} {packages.length === 1 ? "pacote" : "pacotes"} configurados
        </span>
        <Btn onClick={add}>
          <Plus size={14} /> Adicionar pacote
        </Btn>
      </div>

      {packages.length === 0 ? (
        <Empty title="Nenhum pacote" hint="Adicione pacotes para mostrar na secção de preços." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {packages.map((pkg) => (
            <Card
              key={pkg.id}
              title={pkg.name || "Sem nome"}
              right={
                <div className="flex items-center gap-1">
                  <Btn variant="ghost" size="sm" onClick={() => save({ ...pkg, popular: !pkg.popular })} title={pkg.popular ? "Retirar destaque" : "Marcar como popular"}>
                    <Star size={15} className={pkg.popular ? "text-amber-400 fill-amber-400" : ""} />
                  </Btn>
                  <Btn variant="ghost" size="sm" onClick={() => save({ ...pkg, visible: !pkg.visible })}>
                    {pkg.visible ? <Eye size={15} /> : <EyeOff size={15} className="text-zinc-400" />}
                  </Btn>
                  <Btn variant="ghost" size="sm" onClick={() => remove(pkg.id)}>
                    <Trash2 size={14} />
                  </Btn>
                </div>
              }
            >
              <div className="flex flex-col gap-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Nome do pacote">
                    <Input value={pkg.name} onChange={(e) => save({ ...pkg, name: e.target.value })} />
                  </Field>
                  <Field label="Badge / Rótulo">
                    <Input value={pkg.badge} onChange={(e) => save({ ...pkg, badge: e.target.value })} />
                  </Field>
                </div>
                <Field label="Descrição curta">
                  <Textarea value={pkg.desc} onChange={(e) => save({ ...pkg, desc: e.target.value })} />
                </Field>
                <Field label="Âmbito / Preço (ex: desde 900€ ou Orçamento personalizado)">
                  <Input value={pkg.scope} onChange={(e) => save({ ...pkg, scope: e.target.value })} />
                </Field>
                <Field label="Texto do botão (CTA)">
                  <Input value={pkg.cta} onChange={(e) => save({ ...pkg, cta: e.target.value })} />
                </Field>
                <Field label="Características incluidas" hint="Uma por linha">
                  <LineList
                    values={pkg.features}
                    onChange={(v) => save({ ...pkg, features: v })}
                  />
                </Field>
                <Field label="Ordem de apresentação" hint="Número — menor aparece primeiro">
                  <Input
                    type="number"
                    value={String(pkg.order)}
                    onChange={(e) => save({ ...pkg, order: Number(e.target.value) })}
                  />
                </Field>
              </div>
            </Card>
          ))}
        </div>
      )}
    </Wrap>
  );
}
