import { Check, Copy, Trash2, Upload } from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { formatBytes, formatDate, idbDel, idbSet, processImage, uid } from "../storage";
import { useCms } from "../store";
import type { MediaItem } from "../types";
import { dropMediaUrl, setMediaUrl, useMediaUrls } from "../useMediaUrls";
import { Badge, Btn, Empty, Modal, SearchInput } from "../ui";

export function MediaPanel() {
  const { content, addMedia, removeMedia } = useCms();
  const urls = useMediaUrls();
  const fileRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const upload = async (files: FileList) => {
    setBusy(true);
    for (const file of Array.from(files)) {
      try {
        const r = await processImage(file, 1600, 0.82);
        const id = uid();
        await idbSet(id, r.dataUrl);
        setMediaUrl(id, r.dataUrl);
        addMedia({
          id,
          key: id,
          name: file.name,
          type: file.type || "ficheiro",
          size: r.size,
          w: r.w,
          h: r.h,
          createdAt: Date.now(),
        });
      } catch {
        /* ficheiro ignorado */
      }
    }
    setBusy(false);
  };

  const list = content.media.filter((m) =>
    q ? m.name.toLowerCase().includes(q.toLowerCase()) : true,
  );
  const totalSize = content.media.reduce((s, m) => s + m.size, 0);

  return (
    <div className="p-5 md:p-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-zinc-900">Media</h1>
          <p className="text-[13px] text-zinc-500">
            {content.media.length} ficheiros · {formatBytes(totalSize)}
          </p>
        </div>
        <Btn variant="primary" onClick={() => fileRef.current?.click()} disabled={busy}>
          <Upload size={15} /> {busy ? "A carregar…" : "Carregar ficheiros"}
        </Btn>
      </header>

      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/*,.svg,.pdf"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void upload(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files.length) void upload(e.dataTransfer.files);
        }}
        className="mb-4 rounded-xl border-2 border-dashed border-zinc-200 px-4 py-6 text-center"
      >
        <p className="text-[13px] text-zinc-500">
          Arrasta ficheiros para aqui — as imagens são redimensionadas para 1600px e comprimidas
          automaticamente.
        </p>
      </div>

      <div className="mb-4 max-w-sm">
        <SearchInput value={q} onChange={setQ} placeholder="Procurar ficheiro…" />
      </div>

      {list.length === 0 ? (
        <Empty title="Biblioteca vazia" hint="Carrega imagens para as usares em projetos e páginas." />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {list.map((m) => (
            <motion.li
              key={m.id}
              layout
              className="group overflow-hidden rounded-xl border border-zinc-200 bg-white"
            >
              <button
                type="button"
                onClick={() => setPreview(m)}
                className="block w-full bg-zinc-100"
                aria-label={`Pré-visualizar ${m.name}`}
              >
                <span className="flex aspect-[4/3] items-center justify-center">
                  {urls[m.id] ? (
                    <img src={urls[m.id]} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <span className="text-[12px] text-zinc-400">…</span>
                  )}
                </span>
              </button>
              <div className="p-2.5">
                <p className="truncate text-[13px] font-medium text-zinc-800">{m.name}</p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {m.w > 0 ? `${m.w}×${m.h} · ` : ""}
                  {formatBytes(m.size)}
                </p>
                <div className="mt-2 flex gap-1">
                  <Btn
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      void navigator.clipboard.writeText(urls[m.id] ?? "");
                      setCopied(m.id);
                      window.setTimeout(() => setCopied(null), 1400);
                    }}
                  >
                    {copied === m.id ? <Check size={12} /> : <Copy size={12} />}
                    {copied === m.id ? "Copiado" : "URL"}
                  </Btn>
                  <Btn
                    variant="ghost"
                    size="sm"
                    aria-label="Eliminar"
                    onClick={async () => {
                      if (!confirm(`Eliminar ${m.name}?`)) return;
                      await idbDel(m.id);
                      dropMediaUrl(m.id);
                      removeMedia(m.id);
                    }}
                  >
                    <Trash2 size={13} />
                  </Btn>
                </div>
              </div>
            </motion.li>
          ))}
        </ul>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name ?? ""} wide>
        {preview && (
          <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
            <div className="overflow-hidden rounded-lg bg-zinc-100">
              {urls[preview.id] && <img src={urls[preview.id]} alt="" className="w-full" />}
            </div>
            <dl className="flex flex-col gap-3 text-[13px]">
              {[
                ["Nome", preview.name],
                ["Tipo", preview.type],
                ["Dimensões", preview.w ? `${preview.w} × ${preview.h}px` : "—"],
                ["Tamanho", formatBytes(preview.size)],
                ["Carregado", formatDate(preview.createdAt)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-zinc-100 pb-2">
                  <dt className="text-zinc-500">{k}</dt>
                  <dd className="text-right font-medium text-zinc-900">{v}</dd>
                </div>
              ))}
              <Badge tone="blue">Guardado localmente no navegador</Badge>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
