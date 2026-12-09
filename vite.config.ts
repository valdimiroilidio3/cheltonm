import { createHash, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { publicContent, sanitizeContentInput } from "./api/_security";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONTENT_FILE = path.resolve(__dirname, "src/data/content.json");
const MAX_BODY = 2 * 1024 * 1024;
const PLACEHOLDER_KEY = /gere-uma-chave|changeme|placeholder|your[-_ ]?key/i;

function sameKey(expected: string, received: string) {
  if (expected.length < 32 || PLACEHOLDER_KEY.test(expected)) return false;
  if (!received) return false;
  const a = createHash("sha256").update(expected).digest();
  const b = createHash("sha256").update(received).digest();
  return timingSafeEqual(a, b);
}

/**
 * Em desenvolvimento o Vite não serve as funções de `api/`, por isso o botão
 * "Publicar" falhava silenciosamente com 404. Este middleware replica o
 * contrato de `/api/content` (GET/POST), aplica a mesma autorização e a mesma
 * sanitização da função serverless, e escreve no ficheiro local.
 * Só existe em `vite dev`; em produção vale a função serverless.
 */
function devContentApi(adminKey: string): Plugin {
  const json = (res: any, status: number, payload: unknown) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(payload));
  };

  return {
    name: "dev-content-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/api/content", (req, res) => {
        if (req.method === "GET") {
          try {
            const raw = fs.readFileSync(CONTENT_FILE, "utf-8");
            return json(res, 200, { ok: true, content: publicContent(JSON.parse(raw)), source: "local" });
          } catch {
            return json(res, 200, { ok: true, content: null, source: "none" });
          }
        }

        if (!["POST", "PUT", "PATCH"].includes(req.method ?? "")) {
          return json(res, 405, { ok: false, error: "Método não permitido" });
        }

        if (adminKey.length < 32 || PLACEHOLDER_KEY.test(adminKey)) {
          return json(res, 503, {
            ok: false,
            error:
              "Publicação não configurada. Define ADMIN_API_KEY (32+ caracteres) no .env.local.",
          });
        }

        const key = String(req.headers["x-admin-key"] ?? "");
        if (!key || !sameKey(adminKey, key)) {
          return json(res, 401, { ok: false, error: "Autenticação administrativa necessária" });
        }

        const chunks: Buffer[] = [];
        let size = 0;
        let tooLarge = false;

        req.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BODY) {
            tooLarge = true;
            return;
          }
          chunks.push(chunk);
        });

        req.on("end", () => {
          if (tooLarge) {
            return json(res, 413, {
              ok: false,
              error: "Conteúdo demasiado grande para o ambiente de desenvolvimento (máx. 2 MB).",
            });
          }

          try {
            const body = JSON.parse(Buffer.concat(chunks).toString("utf-8") || "{}");
            const sanitized = sanitizeContentInput(body?.content ?? body);
            if (!sanitized) {
              return json(res, 400, { ok: false, error: "Dados inválidos" });
            }

            fs.writeFileSync(CONTENT_FILE, JSON.stringify(sanitized.content, null, 2), "utf-8");
            return json(res, 200, {
              ok: true,
              message: "Conteúdo guardado em src/data/content.json.",
              source: "local",
              local: true,
            });
          } catch {
            return json(res, 400, { ok: false, error: "Não foi possível ler o conteúdo enviado." });
          }
        });

        req.on("error", () => {
          if (!res.writableEnded) {
            json(res, 500, { ok: false, error: "Falha ao receber o conteúdo." });
          }
        });
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const adminKey = env.ADMIN_API_KEY || process.env.ADMIN_API_KEY || "";

  return {
    plugins: [react(), tailwindcss(), devContentApi(adminKey)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
    build: {
      rollupOptions: {
        output: {
          /* Vendor em chunks próprios: o código da aplicação pode mudar
             sem invalidar as bibliotecas em cache. */
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            if (/node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) {
              return "react";
            }
            if (/node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) {
              return "motion";
            }
            if (/node_modules[\\/](gsap|@gsap)[\\/]/.test(id)) {
              return "gsap";
            }
            if (id.includes("lucide-react")) {
              return "icons";
            }
          },
        },
      },
    },
  };
});
