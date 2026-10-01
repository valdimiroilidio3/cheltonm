import { Check, Download, Eye, EyeOff, Plus, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { uid } from "../storage";
import { useCms } from "../store";
import type { SocialItem } from "../types";
import { Badge, Btn, Card, Field, ImagePicker, Input, Toggle } from "../ui";

function usage() {
  try {
    let total = 0;
    for (const k in localStorage) {
      if (Object.prototype.hasOwnProperty.call(localStorage, k)) {
        total += (localStorage.getItem(k)?.length ?? 0) * 2;
      }
    }
    return total;
  } catch {
    return 0;
  }
}

export function SettingsPanel() {
  const { content, patchSite, update, exportJson, importJson, resetAll, setPassword, logout, savedAt } =
    useCms();
  const s = content.site;
  const fileRef = useRef<HTMLInputElement>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState("");

  const setSocial = (id: string, patch: Partial<SocialItem>) =>
    patchSite({ socials: s.socials.map((x) => (x.id === id ? { ...x, ...patch } : x)) });

  const used = usage();
  const pct = Math.min(100, (used / (5 * 1024 * 1024)) * 100);

  return (
    <div className="p-5 md:p-8">
      <header className="mb-6">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-zinc-900">Definições</h1>
        <p className="text-[13px] text-zinc-500">
          Perfil, ligações, segurança e dados.
          {savedAt > 0 && <span className="ml-2 text-emerald-600">Guardado automaticamente</span>}
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Perfil público">
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome do portfólio">
                <Input value={s.name} onChange={(e) => patchSite({ name: e.target.value })} />
              </Field>
              <Field label="Cargo">
                <Input value={s.roleLong} onChange={(e) => patchSite({ roleLong: e.target.value })} />
              </Field>
              <Field label="Email">
                <Input value={s.email} onChange={(e) => patchSite({ email: e.target.value })} />
              </Field>
              <Field label="WhatsApp" hint="Com indicativo, ex.: +351912345678">
                <Input value={s.whatsapp} onChange={(e) => patchSite({ whatsapp: e.target.value })} />
              </Field>
            </div>
            <ImagePicker label="Favicon / logo" ratio="1 / 1" value={s.logo} onChange={(v) => patchSite({ logo: v })} />
            <Field label="Copyright">
              <Input value={s.copyright} onChange={(e) => patchSite({ copyright: e.target.value })} />
            </Field>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card title="Disponibilidade">
            <Toggle
              checked={s.availabilityOpen}
              onChange={(v) => patchSite({ availabilityOpen: v })}
              label="Disponível para projetos"
              hint="Mostra o indicador verde no site"
            />
            <div className="mt-3">
              <Field label="Mensagem de disponibilidade">
                <Input value={s.availability} onChange={(e) => patchSite({ availability: e.target.value })} />
              </Field>
            </div>
          </Card>

          <Card
            title="Redes sociais"
            right={
              <Btn
                size="sm"
                onClick={() =>
                  patchSite({ socials: [...s.socials, { id: uid(), label: "Rede", href: "", handle: "", visible: true }] })
                }
              >
                <Plus size={13} /> Adicionar
              </Btn>
            }
          >
            <div className="flex flex-col gap-3">
              {s.socials.map((so) => (
                <div key={so.id} className="rounded-lg border border-zinc-200 p-2.5">
                  <div className="flex gap-2">
                    <Input value={so.label} onChange={(e) => setSocial(so.id, { label: e.target.value })} className="w-32" />
                    <Input value={so.handle} onChange={(e) => setSocial(so.id, { handle: e.target.value })} placeholder="@handle" />
                    <Btn variant="ghost" size="sm" aria-label="Visibilidade" onClick={() => setSocial(so.id, { visible: !so.visible })}>
                      {so.visible ? <Eye size={15} /> : <EyeOff size={15} className="text-zinc-400" />}
                    </Btn>
                    <Btn
                      variant="ghost"
                      size="sm"
                      aria-label="Remover"
                      onClick={() => patchSite({ socials: s.socials.filter((x) => x.id !== so.id) })}
                    >
                      <Trash2 size={14} />
                    </Btn>
                  </div>
                  <Input value={so.href} onChange={(e) => setSocial(so.id, { href: e.target.value })} placeholder="https://…" className="mt-2" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Segurança" desc="Acesso ao painel de administração.">
          <div className="flex flex-col gap-4">
            <Field label="Nova palavra-passe">
              <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" />
            </Field>
            <Field label="Confirmar">
              <Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="••••••••" />
            </Field>
            <div className="flex flex-wrap items-center gap-2">
              <Btn
                variant="primary"
                disabled={pw.length < 4 || pw !== pw2}
                onClick={async () => {
                  await setPassword(pw);
                  setPw("");
                  setPw2("");
                  setMsg("Palavra-passe atualizada.");
                  window.setTimeout(() => setMsg(""), 2500);
                }}
              >
                Atualizar
              </Btn>
              <Btn onClick={logout}>Terminar sessão</Btn>
              {pw && pw !== pw2 && <span className="text-[13px] text-red-600">Não coincidem</span>}
              {msg && (
                <span className="inline-flex items-center gap-1 text-[13px] text-emerald-600">
                  <Check size={14} /> {msg}
                </span>
              )}
            </div>
            <div className="rounded-lg bg-amber-50 p-3 text-[12px] leading-relaxed text-amber-800">
              O painel corre inteiramente no teu navegador. A palavra-passe protege o acesso neste
              dispositivo — para um portfólio publicado, coloca o painel atrás de autenticação no
              servidor antes de o expor.
            </div>
          </div>
        </Card>

        <Card title="Dados" desc="Cópia de segurança e restauro.">
          <div className="flex flex-col gap-4">
            <div>
              <div className="mb-1.5 flex justify-between text-[13px]">
                <span className="text-zinc-600">Armazenamento local</span>
                <span className="tabular-nums text-zinc-900">{pct.toFixed(0)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                <div className="h-full rounded-full bg-zinc-900" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 text-[12px] text-zinc-400">
                {(used / 1024).toFixed(0)} KB de ~5 MB. As imagens da biblioteca ficam em IndexedDB,
                fora deste limite.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Btn
                onClick={() => {
                  const blob = new Blob([exportJson()], { type: "application/json" });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = `portfolio-${new Date().toISOString().slice(0, 10)}.json`;
                  a.click();
                  URL.revokeObjectURL(a.href);
                }}
              >
                <Download size={14} /> Exportar JSON
              </Btn>
              <Btn onClick={() => fileRef.current?.click()}>
                <Upload size={14} /> Importar
              </Btn>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const ok = importJson(await f.text());
                  setMsg(ok ? "Conteúdo importado." : "Ficheiro inválido.");
                  window.setTimeout(() => setMsg(""), 2500);
                  e.target.value = "";
                }}
              />
              <Btn
                variant="danger"
                onClick={() => {
                  if (confirm("Repor todo o conteúdo original? As tuas alterações serão perdidas.")) resetAll();
                }}
              >
                Repor conteúdo
              </Btn>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge tone="blue">Versão {content.version}</Badge>
              <Badge>{content.projects.length} projetos</Badge>
              <Badge>{content.leads.length} leads</Badge>
              <Badge>{content.events.length} eventos</Badge>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="📩 Notificações Telegram (Leads Instantâneos)" desc="Recebe no teu telemóvel assim que um cliente preencher o formulário de contacto.">
          <div className="flex flex-col gap-4">
            <Field label="Telegram Bot Token" hint="Criado via @BotFather no Telegram">
              <Input
                value={s.telegramToken || ""}
                onChange={(e) => patchSite({ telegramToken: e.target.value })}
                placeholder="ex: 7890123456:AAFd..."
              />
            </Field>
            <Field label="Telegram Chat ID" hint="Obtido via @userinfobot ou envio para o bot">
              <Input
                value={s.telegramChatId || ""}
                onChange={(e) => patchSite({ telegramChatId: e.target.value })}
                placeholder="ex: 123456789"
              />
            </Field>
            <div className="rounded-lg bg-zinc-50 border border-zinc-200/80 p-3 text-[12px] leading-relaxed text-zinc-600">
              💡 <strong>Como ativar:</strong> Cria um bot com o <code>@BotFather</code> no Telegram e copia o Token. Depois, envia uma mensagem ao bot e insere o teu Chat ID. Assim que alguém submeter um projeto, recebes notificação em segundos!
            </div>
          </div>
        </Card>

        <Card title="💬 Widget Flutuante de Agendamento & WhatsApp" desc="Configurações do botão flutuante no canto inferior do site.">
          <div className="flex flex-col gap-4">
            <Toggle
              checked={s.widgetEnabled !== false}
              onChange={(v) => patchSite({ widgetEnabled: v })}
              label="Exibir Widget Flutuante no Site"
              hint="Permite que os clientes falem diretamente no WhatsApp com 1 clique"
            />
            <Field label="Mensagem Padrão do WhatsApp" hint="Pré-preenchida quando o visitante clica no botão">
              <Input
                value={s.whatsappMsg || ""}
                onChange={(e) => patchSite({ whatsappMsg: e.target.value })}
                placeholder="Olá Chelton! Vi o teu portfólio..."
              />
            </Field>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="🚀 Backend & Sincronização GitHub (Deploy Automático)" desc="Guarda alterações diretamente no repositório GitHub para atualizar o site de todos os visitantes na Vercel.">
          <div className="flex flex-col gap-4">
            <Field label="GitHub Personal Access Token (PAT)" hint="Cria em github.com/settings/tokens (Permissão: Contents read/write)">
              <Input
                type="password"
                value={localStorage.getItem("chelton-gh-token") || ""}
                onChange={(e) => {
                  localStorage.setItem("chelton-gh-token", e.target.value.trim());
                  window.dispatchEvent(new Event("storage"));
                }}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
              />
            </Field>
            <Field label="Repositório GitHub (owner/repo)" hint="Nome do teu repositório na GitHub">
              <Input
                value={localStorage.getItem("chelton-gh-repo") || "cheltonmahoze/chelton-uiux-designer-portfolio"}
                onChange={(e) => {
                  localStorage.setItem("chelton-gh-repo", e.target.value.trim());
                  window.dispatchEvent(new Event("storage"));
                }}
                placeholder="cheltonmahoze/chelton-uiux-designer-portfolio"
              />
            </Field>
            <div className="rounded-lg bg-zinc-50 border border-zinc-200/80 p-3 text-[12px] leading-relaxed text-zinc-600">
              ⚡ <strong>Como funciona:</strong> Sempre que fazes uma alteração no painel, o backend Serverless envia um commit automático para o repositório no GitHub. A Vercel deteta o commit e faz a atualização do site automaticamente para todos os visitantes!
            </div>
          </div>
        </Card>

        <Card title="Integrações" desc="Serviços externos ligados ao portfólio.">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-3">
              <div>
                <p className="text-[14px] font-medium text-zinc-900">GitHub Backend</p>
                <p className="text-[12px] text-zinc-500">{localStorage.getItem("chelton-gh-token") ? "Ativo (Commits)" : "Configurado via ENV"}</p>
              </div>
              <Badge tone="green">Ativo</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-3">
              <div>
                <p className="text-[14px] font-medium text-zinc-900">WhatsApp</p>
                <p className="text-[12px] text-zinc-500">{s.whatsapp || "Por configurar"}</p>
              </div>
              <Badge tone={s.whatsapp ? "green" : "zinc"}>{s.whatsapp ? "Ativo" : "Inativo"}</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-3">
              <div>
                <p className="text-[14px] font-medium text-zinc-900">Telegram Bot</p>
                <p className="text-[12px] text-zinc-500">{s.telegramToken ? "Configurado" : "Pendente"}</p>
              </div>
              <Badge tone={s.telegramToken ? "green" : "zinc"}>{s.telegramToken ? "Ativo" : "Inativo"}</Badge>
            </div>
          </div>
          <Btn
            className="mt-3"
            size="sm"
            variant="ghost"
            onClick={() => update({ events: [] }, "Estatísticas limpas")}
          >
            Limpar estatísticas
          </Btn>
        </Card>
      </div>
    </div>
  );
}
