import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const SITE_URL = "https://cheltonmahoze.vercel.app";
const DEFAULT_IMAGE = `${SITE_URL}/og-image.webp`;

const projectsData = [
  {
    slug: "orbita",
    title: "ORBITA — UI/UX Designer & Estúdio Digital",
    summary: "Website para um estúdio digital, com foco em posicionamento, apresentação de serviços e geração de contactos.",
    category: "Estúdio Digital / UI/UX",
    stack: ["Figma", "Next.js", "Tailwind CSS", "Framer Motion"],
    image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
    year: "2026",
  },
  {
    slug: "sidmissabeauty",
    title: "SIDMISSA BEAUTY — E-commerce & UI/UX Design",
    summary: "Experiência de e-commerce de beleza criada para apresentar produtos com clareza e tornar a compra mais simples.",
    category: "Beleza / E-commerce / UI/UX",
    stack: ["Figma", "Next.js", "Tailwind CSS", "Framer Motion"],
    image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80",
    year: "2025",
  },
  {
    slug: "lumera",
    title: "LUMERA — Energia Renovável & UI/UX",
    summary: "Website para uma marca de energia solar, desenvolvido para explicar um serviço técnico de forma simples.",
    category: "Energia Renovável / Experiência Digital",
    stack: ["Figma", "Next.js", "Tailwind CSS", "Framer Motion"],
    image: "https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=1200&q=80",
    year: "2025",
  },
  {
    slug: "walk",
    title: "WALK — Fintech & UI/UX Design",
    summary: "Conceito de produto financeiro para pagamentos internacionais, com uma interface focada em clareza e confiança.",
    category: "Fintech / Produto / UI/UX",
    stack: ["Figma", "React", "Tailwind CSS", "GSAP"],
    image: "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=1200&q=80",
    year: "2025",
  },
];

async function prerender() {
  const templatePath = path.resolve("dist/index.html");
  let template = "";
  try {
    template = await readFile(templatePath, "utf-8");
  } catch (err) {
    console.error("Dist index.html not found for prerendering.");
    return;
  }

  console.log("⚡ Executando Prerender SSG para rotas estáticas e Meta Tags Open Graph...");

  // Rotas para prerender
  const routes = [
    {
      route: "privacy",
      title: "Política de Privacidade — Chelton Mahoze",
      description: "Política de privacidade e proteção de dados do portfólio de Chelton Mahoze.",
      image: DEFAULT_IMAGE,
    },
    ...projectsData.map((p) => ({
      route: `work/${p.slug}`,
      title: `${p.title} — Chelton Mahoze`,
      description: p.summary,
      image: p.image,
      project: p,
    })),
  ];

  for (const item of routes) {
    const canonical = `${SITE_URL}/${item.route}`;
    const ogImage = item.image.startsWith("http") ? item.image : DEFAULT_IMAGE;

    let html = template;

    // Substitui Titulo
    html = html.replace(
      /<title>.*?<\/title>/gi,
      `<title>${item.title}</title>`
    );

    // Substitui Meta Description
    html = html.replace(
      /<meta\s+name="description"\s+content=".*?"\s*\/?>/gi,
      `<meta name="description" content="${item.description}" />`
    );

    // Substitui Open Graph tags
    html = html.replace(
      /<meta\s+property="og:title"\s+content=".*?"\s*\/?>/gi,
      `<meta property="og:title" content="${item.title}" />`
    );
    html = html.replace(
      /<meta\s+property="og:description"\s+content=".*?"\s*\/?>/gi,
      `<meta property="og:description" content="${item.description}" />`
    );
    html = html.replace(
      /<meta\s+property="og:url"\s+content=".*?"\s*\/?>/gi,
      `<meta property="og:url" content="${canonical}" />`
    );
    html = html.replace(
      /<meta\s+property="og:image"\s+content=".*?"\s*\/?>/gi,
      `<meta property="og:image" content="${ogImage}" />`
    );

    // Substitui Twitter tags
    html = html.replace(
      /<meta\s+name="twitter:title"\s+content=".*?"\s*\/?>/gi,
      `<meta name="twitter:title" content="${item.title}" />`
    );
    html = html.replace(
      /<meta\s+name="twitter:description"\s+content=".*?"\s*\/?>/gi,
      `<meta name="twitter:description" content="${item.description}" />`
    );
    html = html.replace(
      /<meta\s+name="twitter:image"\s+content=".*?"\s*\/?>/gi,
      `<meta name="twitter:image" content="${ogImage}" />`
    );

    // Substitui Canonical
    html = html.replace(
      /<link\s+rel="canonical"\s+href=".*?"\s*\/?>/gi,
      `<link rel="canonical" href="${canonical}" />`
    );

    const outDir = path.resolve(`dist/${item.route}`);
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(outDir, "index.html"), html, "utf-8");
    console.log(` ✓ SSG Prerendered: /${item.route}/index.html`);
  }

  console.log("✨ Prerender SSG concluído com sucesso!");
}

prerender();
