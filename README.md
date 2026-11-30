# cheltonm

## Favicon, app icons & PWA — implementação

### Diagnóstico inicial (auditoria)

| Item | Estado encontrado |
|---|---|
| Framework / routing | Nenhum — repositório vazio (apenas `README.md`) |
| Logótipo / símbolo oficial | **Não existe no repositório** |
| Favicon / app icons / manifest | Não existiam |
| Metadados SEO / PWA / service worker | Não existiam |
| Build / deploy / domínio | Não configurados |

**Causa raiz:** não havia qualquer implementação de ícones nem de metadados.
**Limitação assinalada (conforme §3 do briefing):** sem um ativo oficial de
marca no repositório, não foi inventado um logótipo definitivo. Os ícones
gerados são um **monograma placeholder** (quadrado escuro `#111827` + letra
"C" branca, derivada do nome do projeto) para que a infraestrutura fique
válida e testável. Para publicar a marca oficial, basta colocar o ficheiro
em `assets/brand-source.svg` (ou `.png`) e correr
`bash scripts/generate-icons.sh` — todos os rasters são regenerados.

### Ficheiros criados

| Ficheiro | Finalidade |
|---|---|
| `public/index.html` | Página + todos os metadados (favicon, Apple, PWA, OG/Twitter) |
| `public/favicon.svg` | Favicon vetorial (fonte para regeneração) |
| `public/favicon.ico` | ICO multi-tamanho 16/32/48 (legacy) |
| `public/favicon-16.png`, `public/favicon-32.png` | PNG fallback pequenos |
| `public/apple-touch-icon.png` | 180×180 — ecrã inicial iOS |
| `public/icon-192.png`, `public/icon-512.png` | PWA `any` |
| `public/icon-maskable-512.png` | PWA `maskable` (safe zone ~80%) |
| `public/manifest.webmanifest` | Identidade PWA |
| `scripts/generate-icons.sh` | Regenera todos os ícones a partir de `assets/` |
| `scripts/validate.py` | Validação automatizada (52 controlos) |

### Formatos e dimensões

- `favicon.ico`: 16×16, 32×32, 48×48 (verificado via cabeçalho ICO).
- `favicon.svg`: XML bem-formado, raiz `<svg>`, viewBox 512.
- `apple-touch-icon.png`: 180×180 PNG, sem máscara arredondada (o iOS aplica a sua).
- PWA: 192×192 e 512×512 `purpose:any` + 512×512 `purpose:maskable`.
- `theme_color` / `background_color`: `#111827`.

### Metadados configurados (`public/index.html`)

Favicon SVG + ICO + PNG 16/32, `apple-touch-icon`, `apple-mobile-web-app-*`,
`mobile-web-app-capable`, `application-name`, `theme-color`, manifest,
Open Graph e Twitter Card. Sem duplicações; sem service worker fictício
(não há PWA offline — apenas manifest + ícones para instalação).

### Testes executados (resultados reais)

```bash
bash scripts/generate-icons.sh   # gera todos os rasters
python3 scripts/validate.py      # 52 passed, 0 failed
identify public/*.png public/favicon.ico   # dimensões confirmadas
# Servidor HTTP local (raiz = public/): todos os URLs 200 com MIME correto
#   / → text/html · /favicon.ico → image/vnd.microsoft.icon
#   /favicon.svg → image/svg+xml · *.png → image/png
#   /manifest.webmanifest → application/manifest+json
```

### Deploy (Vercel)

Este é um site **estático** (sem build). O `vercel.json` na raiz define:

- `framework: null` + `buildCommand: null` — desativa o `vite build`
  (o projeto Vercel estava configurado como Vite e todos os deploys do Git
  falhavam com `vite build exited with 127`, deixando o site online num
  deploy antigo sem favicon);
- `outputDirectory: "public"` — serve `public/` como raiz web, por isso
  `/favicon.ico`, `/manifest.webmanifest`, etc. resolvem corretamente;
- headers de cache para ícones (1 dia) e manifest (1 hora).

Todos os caminhos são absolutos (`/favicon.ico`, …) e funcionam na raiz
do domínio. Após o merge para `main`, o Vercel faz deploy automático;
fazer hard-refresh (Ctrl+Shift+R) para ignorar o favicon em cache.

### Como testar

**iPhone/iPad (Safari):** abrir o site → Partilhar → *Adicionar ao ecrã
inicial* → confirmar ícone e nome "cheltonm".
**Android (Chrome):** abrir o site → menu ⋮ → *Instalar aplicação* →
confirmar ícone e nome.

### Validações pendentes (sem dispositivo físico)

- Comportamento real de "Adicionar ao ecrã inicial" no iOS.
- Prompt de instalação PWA no Android.
- Aparência em ecrãs com fundos claros/escuros e máscaras de fabricantes.

### Substituir pelo logótipo oficial

1. Guardar o símbolo oficial em `assets/brand-source.svg` (preferido) ou
   `assets/brand-source.png` (quadrado).
2. Correr `bash scripts/generate-icons.sh`.
3. Correr `python3 scripts/validate.py` (deve continuar 52/52).
4. Atualizar `theme_color`/`background_color` no manifest e no HTML se a
   marca usar outra cor.
