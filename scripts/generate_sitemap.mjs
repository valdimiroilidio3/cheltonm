import { mkdir, writeFile } from "node:fs/promises";

const site = "https://cheltonmahoze.vercel.app";
const routes = [
  { path: "/", changefreq: "monthly", priority: "1.0" },
  { path: "/work/orbita", changefreq: "yearly", priority: "0.8" },
  { path: "/work/sidmissabeauty", changefreq: "yearly", priority: "0.8" },
  { path: "/work/lumera", changefreq: "yearly", priority: "0.8" },
  { path: "/work/walk", changefreq: "yearly", priority: "0.8" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(({ path, changefreq, priority }) => `  <url><loc>${site}${path}</loc><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`).join("\n")}
</urlset>
`;

await mkdir("public", { recursive: true });
await writeFile("public/sitemap.xml", xml, "utf8");
console.log(`Generated sitemap with ${routes.length} public routes.`);
