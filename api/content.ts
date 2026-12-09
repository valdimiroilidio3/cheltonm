import fs from "node:fs";
import path from "node:path";
import {
  auditLog,
  checkAdminKey,
  fetchWithTimeout,
  hashedClient,
  isProduction,
  jsonError,
  publicContent,
  rateLimit,
  sanitizeContentInput,
  setCors,
} from "./_security.js";

const FILE_PATH = "src/data/content.json";
const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const GITHUB_API = "https://api.github.com";

function getRepo() {
  const configured =
    process.env.GITHUB_REPO ||
    (process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG
      ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`
      : "");
  if (configured && REPO_PATTERN.test(configured)) return configured;
  return "";
}

function githubHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "Chelton-Portfolio-CMS",
  };
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");

  const originAllowed = setCors(req, res);
  if (!originAllowed) return jsonError(res, 403, "Origem não autorizada");
  if (req.method === "OPTIONS") return res.status(204).end();

  const token = process.env.GITHUB_TOKEN || "";
  const repo = getRepo();

  /* ------------------------------------------------------------------ */
  /* GET: public content only. Private CMS data never leaves the server. */
  /* ------------------------------------------------------------------ */
  if (req.method === "GET") {
    if (token && repo) {
      try {
        const ghRes = await fetchWithTimeout(
          `${GITHUB_API}/repos/${repo}/contents/${FILE_PATH}`,
          { headers: githubHeaders(token) },
          8000,
        );

        if (ghRes.ok) {
          const ghData = (await ghRes.json()) as { content: string; sha: string };
          const decoded = Buffer.from(ghData.content, "base64").toString("utf-8");
          const parsed = JSON.parse(decoded);
          return res.status(200).json({
            ok: true,
            content: publicContent(parsed),
            source: "github",
            sha: ghData.sha,
          });
        }
        auditLog("content_get_github_failed", { status: ghRes.status });
      } catch (error) {
        auditLog("content_get_github_error", {
          error: error instanceof Error ? error.name : "unknown_error",
        });
      }
    }

    /* Fallback: local file in development / preview environments. */
    try {
      const localPath = path.join(process.cwd(), FILE_PATH);
      if (fs.existsSync(localPath)) {
        const raw = fs.readFileSync(localPath, "utf-8");
        return res.status(200).json({ ok: true, content: publicContent(JSON.parse(raw)), source: "local" });
      }
    } catch {
      // ignore and return an empty payload
    }

    return res.status(200).json({ ok: true, content: null, source: "none" });
  }

  /* ------------------------------------------------------------------ */
  /* POST / PUT / PATCH: authenticated publish                           */
  /* ------------------------------------------------------------------ */
  if (!["POST", "PUT", "PATCH"].includes(req.method)) {
    return jsonError(res, 405, "Método não permitido");
  }

  const auth = checkAdminKey(req);
  if (!auth.configured) {
    auditLog("content_publish_misconfigured", { client: hashedClient(req) });
    return jsonError(
      res,
      503,
      "Publicação não configurada no servidor. Define ADMIN_API_KEY (32+ caracteres) nas variáveis de ambiente.",
    );
  }
  if (!auth.ok) {
    auditLog("content_publish_unauthorized", { client: hashedClient(req) });
    return jsonError(res, 401, "Autenticação administrativa necessária");
  }

  const quota = rateLimit(req, "content-write", 30);
  res.setHeader("X-RateLimit-Remaining", String(quota.remaining));
  if (!quota.allowed) {
    res.setHeader("Retry-After", String(quota.retryAfter));
    auditLog("content_publish_rate_limited", { client: hashedClient(req) });
    return jsonError(res, 429, "Muitas alterações. Tenta novamente mais tarde.");
  }

  try {
    const raw = req.body?.content ?? req.body;
    const sanitized = sanitizeContentInput(raw);
    if (!sanitized) {
      return jsonError(res, 400, "Conteúdo inválido ou demasiado grande (máx. 2 MB).");
    }
    const { content: newContent, bytes } = sanitized;
    const contentStr = JSON.stringify(newContent, null, 2);
    const contentBase64 = Buffer.from(contentStr).toString("base64");

    if (token && repo) {
      /* 1. Get the current file SHA. A missing file is acceptable. */
      let existingSha = "";
      try {
        const getShaRes = await fetchWithTimeout(
          `${GITHUB_API}/repos/${repo}/contents/${FILE_PATH}`,
          { headers: githubHeaders(token) },
          8000,
        );
        if (getShaRes.ok) {
          const shaData = (await getShaRes.json()) as { sha: string };
          existingSha = shaData.sha;
        }
      } catch {
        // First commit: the file may not exist yet.
      }

      /* 2. Commit via the GitHub API. */
      const putRes = await fetchWithTimeout(
        `${GITHUB_API}/repos/${repo}/contents/${FILE_PATH}`,
        {
          method: "PUT",
          headers: {
            ...githubHeaders(token),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: `cms: atualizar conteúdo do portfólio [${new Date().toISOString().slice(0, 16)}]`,
            content: contentBase64,
            ...(existingSha ? { sha: existingSha } : {}),
          }),
        },
        10000,
      );

      if (putRes.ok) {
        const result = (await putRes.json()) as { content?: { sha?: string } };
        auditLog("content_published", {
          source: "github",
          bytes,
          sha: result?.content?.sha?.slice(0, 10),
          client: hashedClient(req),
        });
        return res.status(200).json({
          ok: true,
          message: "Conteúdo guardado e comitado com sucesso no GitHub!",
          sha: result?.content?.sha,
          committed: true,
        });
      }

      auditLog("content_publish_github_failed", { status: putRes.status });
      return jsonError(res, 502, "O GitHub recusou a publicação. Verifica o token e as permissões.");
    }

    /* Local fallback is dev-only. In production a silent "ok" would lie. */
    if (isProduction()) {
      auditLog("content_publish_misconfigured", { reason: "github_env_missing" });
      return jsonError(
        res,
        503,
        "Publicação GitHub não configurada no servidor (GITHUB_TOKEN / GITHUB_REPO).",
      );
    }

    try {
      const localPath = path.join(process.cwd(), FILE_PATH);
      fs.writeFileSync(localPath, contentStr, "utf-8");
      auditLog("content_published", { source: "local", bytes, client: hashedClient(req) });
      return res.status(200).json({
        ok: true,
        message: "Conteúdo guardado no ficheiro local com sucesso",
        source: "local",
        local: true,
      });
    } catch {
      return jsonError(res, 500, "Não foi possível guardar o conteúdo localmente");
    }
  } catch (error) {
    console.error("content_write_failed", error instanceof Error ? error.name : "unknown_error");
    return jsonError(res, 500, "Não foi possível guardar o conteúdo");
  }
}
