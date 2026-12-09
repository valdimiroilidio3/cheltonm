#!/usr/bin/env node
/**
 * Testes de segurança e regressão das correções aplicadas.
 * Compila os módulos TypeScript com esbuild e exercita as funções reais
 * usadas pelas funções serverless e pelo frontend.
 *
 * Executar: npm run test:security
 */
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const tests = [];
let failures = 0;

function test(name, fn) {
  tests.push({ name, fn });
}

async function loadModules() {
  const dir = await mkdtemp(path.join(tmpdir(), "chelton-security-"));
  try {
    await build({
      entryPoints: [
        "api/_security.ts",
        "api/_db.ts",
        "api/content.ts",
        "api/analytics.ts",
        "api/leads.ts",
        "api/password-reset.ts",
        "src/lib/safe-url.ts",
        "src/admin/storage.ts",
      ],
      bundle: true,
      platform: "node",
      format: "esm",
      target: "node22",
      outdir: dir,
      outExtension: { ".js": ".mjs" },
      logLevel: "silent",
    });

    const load = (relative) =>
      import(`${pathToFileURL(path.join(dir, `${relative}.mjs`)).href}?t=${Date.now()}`);

    return {
      dir,
      security: await load("api/_security"),
      db: await load("api/_db"),
      content: await load("api/content"),
      analytics: await load("api/analytics"),
      leads: await load("api/leads"),
      reset: await load("api/password-reset"),
      safeUrl: await load("src/lib/safe-url"),
      storage: await load("src/admin/storage"),
    };
  } catch (error) {
    await rm(dir, { recursive: true, force: true });
    throw error;
  }
}

function mockRes() {
  const res = {
    statusCode: 0,
    headers: {},
    body: undefined,
    ended: false,
  };
  res.setHeader = (name, value) => {
    res.headers[String(name).toLowerCase()] = value;
    return res;
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    res.ended = true;
    return res;
  };
  res.end = () => {
    res.ended = true;
    return res;
  };
  return res;
}

function withEnv(values, fn) {
  const previous = {};
  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  const restore = () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
  try {
    return Promise.resolve(fn()).finally(restore);
  } catch (error) {
    restore();
    throw error;
  }
}

const { dir, security, db, content, analytics, leads, reset, safeUrl, storage } = await loadModules();

/* ------------------------------------------------------------------ */
/* Sanitização de conteúdo                                             */
/* ------------------------------------------------------------------ */
test("publicContent remove dados privados e poluição de protótipo", () => {
  const input = JSON.parse(
    JSON.stringify({
      version: 1,
      site: { name: "Chelton", telegramToken: "123:secret", telegramChatId: "999" },
      projects: [{ id: "p1", title: "Projeto" }],
      auth: { passwordHash: "hash" },
      leads: [{ email: "cliente@example.com" }],
      events: [{ name: "pageview" }],
      activity: [{ text: "admin" }],
    }),
  );
  input.__proto__ = { polluted: true };

  const output = security.publicContent(input);
  assert.equal(output.site.name, "Chelton");
  assert.equal(output.projects[0].title, "Projeto");
  assert.equal(output.auth, undefined);
  assert.equal(output.leads, undefined);
  assert.equal(output.events, undefined);
  assert.equal(output.activity, undefined);
  assert.equal(output.site.telegramToken, undefined);
  assert.equal(output.site.telegramChatId, undefined);
  assert.equal(output.polluted, undefined);
  assert.equal({}.polluted, undefined);
});

test("sanitizeContentInput valida tipo, campos obrigatórios e tamanho", () => {
  assert.equal(security.sanitizeContentInput(null), null);
  assert.equal(security.sanitizeContentInput([]), null);
  assert.equal(security.sanitizeContentInput("texto"), null);
  assert.equal(security.sanitizeContentInput({ version: 1 }), null);

  const valid = security.sanitizeContentInput({
    version: 1,
    site: { name: "X", telegramToken: "secret" },
    projects: [],
    auth: { passwordHash: "h" },
  });
  assert.ok(valid);
  assert.ok(valid.bytes > 0);
  assert.equal(valid.content.auth, undefined);
  assert.equal(valid.content.site.telegramToken, undefined);

  const tooLarge = security.sanitizeContentInput({
    version: 1,
    site: { name: "X", padding: "x".repeat(2 * 1024 * 1024 + 100) },
  });
  assert.equal(tooLarge, null);
});

/* ------------------------------------------------------------------ */
/* Autorização administrativa                                          */
/* ------------------------------------------------------------------ */
test("checkAdminKey exige ADMIN_API_KEY forte e compara em tempo constante", async () => {
  const key = "k".repeat(64);
  await withEnv({ ADMIN_API_KEY: key }, () => {
    assert.deepEqual(security.checkAdminKey({ headers: { "x-admin-key": key } }), {
      ok: true,
      configured: true,
    });
    assert.deepEqual(security.checkAdminKey({ headers: { "x-admin-key": "wrong" } }), {
      ok: false,
      configured: true,
    });
    assert.deepEqual(security.checkAdminKey({ headers: {} }), {
      ok: false,
      configured: true,
    });
  });

  await withEnv({ ADMIN_API_KEY: undefined }, () => {
    assert.deepEqual(security.checkAdminKey({ headers: { "x-admin-key": key } }), {
      ok: false,
      configured: false,
    });
  });

  await withEnv({ ADMIN_API_KEY: "gere-uma-chave-com-32-ou-mais-caracteres" }, () => {
    assert.equal(security.adminKeyStatus().configured, false);
  });
});

test("allowedOrigin bloqueia origens desconhecidas em produção", async () => {
  await withEnv(
    {
      NODE_ENV: "production",
      VERCEL: undefined,
      ALLOWED_ORIGINS: "https://cheltonmahoze.vercel.app",
    },
    () => {
      assert.equal(
        security.allowedOrigin({ headers: { origin: "https://evil.example" } }),
        null,
      );
      assert.equal(
        security.allowedOrigin({ headers: { origin: "https://cheltonmahoze.vercel.app" } }),
        "https://cheltonmahoze.vercel.app",
      );
      assert.equal(security.sameOrigin({ headers: {} }), false);
    },
  );
});

/* ------------------------------------------------------------------ */
/* Rate limiting e validação                                           */
/* ------------------------------------------------------------------ */
test("rateLimit devolve remaining correto e bloqueia acima do limite", () => {
  const req = { headers: { "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 200)}` } };
  const first = security.rateLimit(req, "test", 2);
  const second = security.rateLimit(req, "test", 2);
  const third = security.rateLimit(req, "test", 2);

  assert.equal(first.allowed, true);
  assert.equal(first.remaining, 1);
  assert.equal(second.allowed, true);
  assert.equal(second.remaining, 0);
  assert.equal(third.allowed, false);
  assert.equal(third.remaining, 0);
  assert.ok(third.retryAfter >= 1);
});

test("clean, validLead e bodyTooLarge aplicam limites", () => {
  assert.equal(security.clean("  <b>Olá</b>\u0000  ", 50), "bOlá/b");
  assert.equal(security.validLead(security.cleanLead({ name: "A", email: "a@b.co", message: "" })), false);
  assert.equal(
    security.validLead(
      security.cleanLead({ name: "Ana", email: "ana@example.com", message: "Olá" }),
    ),
    true,
  );
  assert.equal(security.bodyTooLarge({ value: "x".repeat(40_000) }, 32_768), true);
});

test("safePath, safeSessionId, clampTimestamp e safeNumber limitam analytics", () => {
  assert.equal(security.safePath("/adminchelton/leads"), "/");
  assert.equal(security.safePath("//evil.example"), "/");
  assert.equal(security.safePath("/casos/estudo"), "/casos/estudo");
  assert.equal(security.safeSessionId("abc"), "");
  assert.equal(
    security.safeSessionId("550e8400-e29b-41d4-a716-446655440000"),
    "550e8400-e29b-41d4-a716-446655440000",
  );
  assert.ok(security.clampTimestamp(Date.now() + 10 * 86_400_000) <= Date.now() + 60_000);
  assert.ok(security.clampTimestamp(0) >= Date.now() - 86_400_000);
  assert.equal(security.safeNumber(Number.POSITIVE_INFINITY), undefined);
  assert.ok(security.safeNumber(1e18) <= 1e9);
});

/* ------------------------------------------------------------------ */
/* Integrações externas                                                */
/* ------------------------------------------------------------------ */
test("safeExternalUrl bloqueia http, credenciais e redes privadas em produção", async () => {
  await withEnv({ NODE_ENV: "production", VERCEL: undefined }, () => {
    assert.ok(security.safeExternalUrl("https://hooks.example.com/lead"));
    assert.equal(security.safeExternalUrl("http://hooks.example.com/lead"), null);
    assert.equal(security.safeExternalUrl("https://user:pass@hooks.example.com/lead"), null);
    assert.equal(security.safeExternalUrl("javascript:alert(1)"), null);
    assert.equal(security.safeExternalUrl("https://127.0.0.1/hook"), null);
    assert.equal(security.safeExternalUrl("https://localhost/hook"), null);
  });

  assert.ok(security.safeExternalUrl("http://localhost:3000/hook", { allowHttp: true }));
});

/* ------------------------------------------------------------------ */
/* Frontend: URLs e CSS                                                */
/* ------------------------------------------------------------------ */
test("safeHref bloqueia javascript/data e permite links legítimos", () => {
  assert.equal(safeUrl.safeHref("javascript:alert(1)"), "#");
  assert.equal(safeUrl.safeHref("data:text/html,<script>alert(1)</script>"), "#");
  assert.equal(safeUrl.safeHref("vbscript:msgbox(1)"), "#");
  assert.equal(safeUrl.safeHref("https://example.com"), "https://example.com");
  assert.equal(safeUrl.safeHref("mailto:hi@example.com"), "mailto:hi@example.com");
  assert.equal(safeUrl.safeHref("/casos/estudo"), "/casos/estudo");
  assert.equal(safeUrl.safeHref(""), "#");
  assert.equal(safeUrl.safeHref("javascript:alert(1)", "/fallback"), "/fallback");
});

test("safeImageSrc e sanitização de fontes bloqueiam CSS/HTML malicioso", () => {
  assert.equal(safeUrl.safeImageSrc("javascript:alert(1)"), "");
  assert.equal(safeUrl.safeImageSrc("data:text/html;base64,AAAA"), "");
  assert.equal(safeUrl.safeImageSrc("data:image/png;base64,AAAA"), "data:image/png;base64,AAAA");
  assert.equal(safeUrl.safeImageSrc("https://images.pexels.com/a.jpg"), "https://images.pexels.com/a.jpg");

  assert.equal(safeUrl.sanitizeFontFamily("Playfair Display"), "Playfair Display");
  assert.equal(safeUrl.sanitizeFontFamily("x';}</style>"), "Geist");
  assert.equal(safeUrl.sanitizeFontDataUrl("data:font/woff2;base64,AAAA"), "data:font/woff2;base64,AAAA");
  assert.equal(safeUrl.sanitizeFontDataUrl("data:text/html;base64,AAAA"), "");
});

/* ------------------------------------------------------------------ */
/* Autenticação local                                                  */
/* ------------------------------------------------------------------ */
test("createPasswordRecord usa salt único e verifyPassword valida", async () => {
  const recordA = await storage.createPasswordRecord("uma-palavra-passe-forte");
  const recordB = await storage.createPasswordRecord("uma-palavra-passe-forte");
  assert.equal(recordA.salt.length, 32);
  assert.notEqual(recordA.salt, recordB.salt);
  assert.notEqual(recordA.passwordHash, recordB.passwordHash);
  assert.equal(recordA.iterations, storage.PBKDF2_ITERATIONS);

  assert.equal(await storage.verifyPassword("uma-palavra-passe-forte", recordA), "ok");
  assert.equal(await storage.verifyPassword("errada", recordA), "fail");
});

test("verifyPassword reconhece hashes legados para migração", async () => {
  const legacy = await storage.legacySha256("teste-legado");
  assert.equal(
    await storage.verifyPassword("teste-legado", { passwordHash: legacy }),
    "legacy-sha256",
  );
});

test("sessão expira e lockout bloqueia após 5 tentativas", () => {
  const values = new Map();
  const previous = globalThis.sessionStorage;
  globalThis.sessionStorage = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
    clear: () => values.clear(),
    key: (index) => Array.from(values.keys())[index] ?? null,
    get length() {
      return values.size;
    },
  };

  try {
    storage.saveSession("session-test");
    assert.equal(storage.hasValidSession("session-test"), true);
    values.set("session-test", JSON.stringify({ at: 0, exp: Date.now() - 1 }));
    assert.equal(storage.hasValidSession("session-test"), false);

    storage.clearLoginFailures();
    for (let attempt = 0; attempt < 4; attempt += 1) storage.registerLoginFailure();
    assert.equal(storage.loginLockRemainingMs(), 0);
    storage.registerLoginFailure();
    assert.ok(storage.loginLockRemainingMs() > 0);
    storage.clearLoginFailures();
    assert.equal(storage.loginLockRemainingMs(), 0);
  } finally {
    globalThis.sessionStorage = previous;
  }
});

/* ------------------------------------------------------------------ */
/* Handlers serverless                                                 */
/* ------------------------------------------------------------------ */
test("content GET devolve conteúdo público sanitizado (ficheiro local temporário)", async () => {
  const temp = await mkdtemp(path.join(tmpdir(), "chelton-content-"));
  const previousCwd = process.cwd();
  try {
    await mkdir(path.join(temp, "src", "data"), { recursive: true });
    await writeFile(
      path.join(temp, "src", "data", "content.json"),
      JSON.stringify({
        version: 1,
        site: { name: "Público", telegramToken: "secret" },
        projects: [{ id: "p1" }],
        auth: { passwordHash: "hash" },
        leads: [{ email: "lead@example.com" }],
        events: [{ name: "pageview" }],
        activity: [{ text: "admin" }],
      }),
    );
    process.chdir(temp);
    const res = mockRes();
    await content.default({ method: "GET", headers: {} }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.content.site.name, "Público");
    assert.equal(res.body.content.site.telegramToken, undefined);
    assert.equal(res.body.content.auth, undefined);
    assert.equal(res.body.content.leads, undefined);
    assert.equal(res.body.content.events, undefined);
    assert.equal(res.body.content.activity, undefined);
  } finally {
    process.chdir(previousCwd);
    await rm(temp, { recursive: true, force: true });
  }
});

test("content POST exige chave, sanitiza e grava sem segredos (dev local)", async () => {
  const key = "s".repeat(64);
  const temp = await mkdtemp(path.join(tmpdir(), "chelton-content-"));
  const previousCwd = process.cwd();
  try {
    await mkdir(path.join(temp, "src", "data"), { recursive: true });
    process.chdir(temp);

    const unconfigured = mockRes();
    await withEnv({ ADMIN_API_KEY: undefined }, async () => {
      await content.default(
        { method: "POST", headers: { "x-admin-key": key }, body: { content: {} } },
        unconfigured,
      );
    });
    assert.equal(unconfigured.statusCode, 503);

    const unauthorized = mockRes();
    await withEnv({ ADMIN_API_KEY: key }, async () => {
      await content.default(
        { method: "POST", headers: { "x-admin-key": "wrong" }, body: { content: {} } },
        unauthorized,
      );
    });
    assert.equal(unauthorized.statusCode, 401);

    const res = mockRes();
    await withEnv({ ADMIN_API_KEY: key }, async () => {
      await content.default(
        {
          method: "POST",
          headers: { "x-admin-key": key },
          body: {
            content: {
              version: 1,
              site: { name: "Publicado", telegramToken: "secret" },
              projects: [],
              auth: { passwordHash: "nunca-publicar" },
              leads: [{ email: "privado@example.com" }],
            },
          },
        },
        res,
      );
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    const written = JSON.parse(
      await readFile(path.join(temp, "src", "data", "content.json"), "utf-8"),
    );
    assert.equal(written.site.name, "Publicado");
    assert.equal(written.site.telegramToken, undefined);
    assert.equal(written.auth, undefined);
    assert.equal(written.leads, undefined);
  } finally {
    process.chdir(previousCwd);
    await rm(temp, { recursive: true, force: true });
  }
});

test("analytics bloqueia eventos inválidos e rotas administrativas", async () => {
  await withEnv({ NODE_ENV: "test", VERCEL: undefined }, async () => {});

  const invalid = mockRes();
  await analytics.default(
    { method: "POST", headers: { origin: "http://localhost:5174" }, body: { name: "hack" } },
    invalid,
  );
  assert.equal(invalid.statusCode, 400);

  const adminPath = mockRes();
  await analytics.default(
    {
      method: "POST",
      headers: { origin: "http://localhost:5174" },
      body: { name: "pageview", path: "/adminchelton", sessionId: "abcdefgh" },
    },
    adminPath,
  );
  assert.equal(adminPath.statusCode, 204);
});

test("relatório de tráfego exige chave de administração válida", async () => {
  await withEnv({ NODE_ENV: "test", VERCEL: undefined, ADMIN_API_KEY: "" }, async () => {
    const res = mockRes();
    await analytics.default(
      { method: "GET", headers: { origin: "http://localhost:5174" }, query: {} },
      res,
    );
    assert.equal(res.statusCode, 503);
  });

  await withEnv(
    { NODE_ENV: "test", VERCEL: undefined, ADMIN_API_KEY: "a".repeat(64) },
    async () => {
      const res = mockRes();
      await analytics.default(
        { method: "GET", headers: { origin: "http://localhost:5174" }, query: {} },
        res,
      );
      assert.equal(res.statusCode, 401);
    },
  );
});

test("lista de contactos exige chave de administração", async () => {
  await withEnv({ NODE_ENV: "test", VERCEL: undefined, ADMIN_API_KEY: "" }, async () => {
    const res = mockRes();
    await leads.default(
      { method: "GET", headers: { origin: "http://localhost:5174" }, query: {} },
      res,
    );
    assert.equal(res.statusCode, 503);
  });

  await withEnv(
    { NODE_ENV: "test", VERCEL: undefined, ADMIN_API_KEY: "a".repeat(64) },
    async () => {
      const res = mockRes();
      await leads.default(
        { method: "GET", headers: { origin: "http://localhost:5174" }, query: {} },
        res,
      );
      assert.equal(res.statusCode, 401);
    },
  );

  await withEnv(
    { NODE_ENV: "test", VERCEL: undefined, ADMIN_API_KEY: "a".repeat(64) },
    async () => {
      const res = mockRes();
      await leads.default(
        {
          method: "DELETE",
          headers: { origin: "http://localhost:5174", "x-admin-key": "a".repeat(64) },
          query: {},
        },
        res,
      );
      assert.equal(res.statusCode, 400);
    },
  );
});

test("reposição de palavra-passe exige chave e token de uso único", async () => {
  const origin = "http://localhost:5174";

  await withEnv({ NODE_ENV: "test", VERCEL: undefined, ADMIN_API_KEY: "", DATABASE_URL: "" }, async () => {
    const res = mockRes();
    await reset.default({ method: "POST", headers: { origin }, body: {}, query: {} }, res);
    assert.equal(res.statusCode, 503);
  });

  await withEnv(
    { NODE_ENV: "test", VERCEL: undefined, ADMIN_API_KEY: "b".repeat(64), DATABASE_URL: "" },
    async () => {
      const denied = mockRes();
      await reset.default(
        { method: "POST", headers: { origin, "x-admin-key": "c".repeat(64) }, body: {}, query: {} },
        denied,
      );
      assert.equal(denied.statusCode, 401);

      const issued = mockRes();
      await reset.default(
        { method: "POST", headers: { origin, "x-admin-key": "b".repeat(64) }, body: {}, query: {} },
        issued,
      );
      assert.equal(issued.statusCode, 200);
      assert.equal(typeof issued.body.token, "string");

      const consumed = mockRes();
      await reset.default(
        { method: "POST", headers: { origin }, body: { token: issued.body.token }, query: {} },
        consumed,
      );
      assert.equal(consumed.statusCode, 200);

      const reused = mockRes();
      await reset.default(
        { method: "POST", headers: { origin }, body: { token: issued.body.token }, query: {} },
        reused,
      );
      assert.equal(reused.statusCode, 401);

      const tampered = mockRes();
      await reset.default(
        { method: "POST", headers: { origin }, body: { token: `${issued.body.token}x` }, query: {} },
        tampered,
      );
      assert.equal(tampered.statusCode, 401);
    },
  );
});

test("hasDatabase só aceita connection strings postgres", async () => {  await withEnv({ DATABASE_URL: "" }, async () => {
    assert.equal(db.hasDatabase(), false);
  });
  await withEnv({ DATABASE_URL: "https://example.com/db" }, async () => {
    assert.equal(db.hasDatabase(), false);
  });
  await withEnv({ DATABASE_URL: "postgres://user:pass@host/db" }, async () => {
    assert.equal(db.hasDatabase(), true);
  });
});

/* ------------------------------------------------------------------ */
/* Runner                                                              */
/* ------------------------------------------------------------------ */
for (const { name, fn } of tests) {
  try {
    await fn();
    console.log(`  ok   ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`  FAIL ${name}`);
    console.error(error instanceof Error ? error.stack : error);
  }
}

await rm(dir, { recursive: true, force: true });

if (failures > 0) {
  console.error(`\n${failures} teste(s) falharam.`);
  process.exit(1);
}
console.log(`\n${tests.length} testes de segurança passaram.`);
