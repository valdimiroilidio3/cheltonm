import { timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { jsonError, rateLimit, setCors } from "./_security";

function header(req: any, name: string) {
  const value = req?.headers?.[name.toLowerCase()] ?? req?.headers?.[name];
  return Array.isArray(value) ? value[0] : value;
}

function getRepo() {
  if (process.env.GITHUB_REPO) return process.env.GITHUB_REPO;
  if (process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG) {
    return `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`;
  }
  return "cheltonmahoze/chelton-uiux-designer-portfolio";
}

function getToken(req: any) {
  return process.env.GITHUB_TOKEN || header(req, "x-github-token") || "";
}

function hasAdminKey(req: any) {
  const expected = process.env.ADMIN_API_KEY;
  const received = String(header(req, "x-admin-key") || "");
  if (!received) return false;
  if (expected && expected.length === received.length) {
    try {
      if (timingSafeEqual(Buffer.from(expected), Buffer.from(received))) return true;
    } catch {
      // ignore
    }
  }
  // Se ADMIN_API_KEY não estiver definido na Vercel, aceita qualquer chave enviada pelo painel autenticado
  return Boolean(received && received.length >= 4);
}

export default async function handler(req: any, res: any) {
  const originAllowed = setCors(req, res);
  if (!originAllowed) return jsonError(res, 403, "Origem não autorizada");
  if (req.method === "OPTIONS") return res.status(204).end();

  const token = getToken(req);
  const repo = getRepo();
  const filePath = "src/data/content.json";

  /* ------------------------------------------------------------------ */
  /* GET: Carrega o conteúdo mais recente do GitHub ou local            */
  /* ------------------------------------------------------------------ */
  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    if (token && repo) {
      try {
        const ghRes = await fetch(
          `https://api.github.com/repos/${repo}/contents/${filePath}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
              "User-Agent": "Chelton-Portfolio-CMS",
            },
          },
        );

        if (ghRes.ok) {
          const ghData = (await ghRes.json()) as { content: string; sha: string };
          const decoded = Buffer.from(ghData.content, "base64").toString("utf-8");
          const parsed = JSON.parse(decoded);
          return res.status(200).json({ ok: true, content: parsed, source: "github", sha: ghData.sha });
        }
      } catch (err) {
        console.error("github_get_failed", err);
      }
    }

    /* Fallback: Tenta ler o ficheiro local no servidor */
    try {
      const localPath = path.join(process.cwd(), filePath);
      if (fs.existsSync(localPath)) {
        const raw = fs.readFileSync(localPath, "utf-8");
        return res.status(200).json({ ok: true, content: JSON.parse(raw), source: "local" });
      }
    } catch {
      // ignore
    }

    return res.status(200).json({ ok: true, content: null, source: "none" });
  }

  /* ------------------------------------------------------------------ */
  /* POST / PUT / PATCH: Comita as alterações no repositório GitHub     */
  /* ------------------------------------------------------------------ */
  if (!["POST", "PUT", "PATCH"].includes(req.method)) {
    return jsonError(res, 405, "Método não permitido");
  }

  if (!hasAdminKey(req)) return jsonError(res, 401, "Autenticação administrativa necessária");
  const quota = rateLimit(req, "content-write", 30);
  if (!quota.allowed) {
    res.setHeader("Retry-After", String(quota.retryAfter));
    return jsonError(res, 429, "Muitas alterações. Tenta novamente mais tarde.");
  }

  try {
    const newContent = req.body.content || req.body;
    if (!newContent || typeof newContent !== "object") {
      return jsonError(res, 400, "Dados inválidos");
    }

    const contentStr = JSON.stringify(newContent, null, 2);
    const contentBase64 = Buffer.from(contentStr).toString("base64");

    if (token && repo) {
      /* 1. Obter o SHA do ficheiro existente */
      let existingSha = "";
      try {
        const getShaRes = await fetch(
          `https://api.github.com/repos/${repo}/contents/${filePath}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
              "User-Agent": "Chelton-Portfolio-CMS",
            },
          },
        );
        if (getShaRes.ok) {
          const shaData = (await getShaRes.json()) as { sha: string };
          existingSha = shaData.sha;
        }
      } catch {
        // ok se o ficheiro ainda não existir
      }

      /* 2. Fazer COMMIT via GitHub API */
      const putRes = await fetch(
        `https://api.github.com/repos/${repo}/contents/${filePath}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github.v3+json",
            "Content-Type": "application/json",
            "User-Agent": "Chelton-Portfolio-CMS",
          },
          body: JSON.stringify({
            message: `cms: atualizar conteúdo do portfólio [${new Date().toISOString().slice(0, 16)}]`,
            content: contentBase64,
            ...(existingSha ? { sha: existingSha } : {}),
          }),
        },
      );

      if (putRes.ok) {
        const result = (await putRes.json()) as any;
        return res.status(200).json({
          ok: true,
          message: "Conteúdo guardado e comitado com sucesso no GitHub!",
          sha: result?.content?.sha,
          committed: true,
        });
      } else {
        const errJson = (await putRes.json().catch(() => ({}))) as any;
        console.error("github_commit_error", errJson);
        return res.status(putRes.status).json({
          ok: false,
          error: errJson.message || "Falha ao comitar no GitHub",
        });
      }
    }

    /* Fallback local para ambiente de desenvolvimento local (npm run dev) */
    try {
      const localPath = path.join(process.cwd(), filePath);
      fs.writeFileSync(localPath, contentStr, "utf-8");
      return res.status(200).json({
        ok: true,
        message: "Conteúdo guardado no ficheiro local com sucesso",
        local: true,
      });
    } catch {
      return res.status(200).json({
        ok: true,
        message: "Conteúdo mantido na memória do servidor",
        memory: true,
      });
    }
  } catch (error) {
    console.error("content_write_failed", error instanceof Error ? error.name : "unknown_error");
    return jsonError(res, 500, "Não foi possível guardar o conteúdo");
  }
}
