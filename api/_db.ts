import { neon } from "@neondatabase/serverless";

/**
 * Persistência de tráfego em Postgres (Neon).
 *
 * Sem `DATABASE_URL` a API continua a responder 204 e o site funciona
 * normalmente — só não há histórico. Nenhum IP é guardado: apenas país
 * (cabeçalho da Vercel), página, referrer, dispositivo e métricas anónimas.
 */

export type StoredEvent = {
  id: string;
  name: string;
  path: string;
  label: string;
  value: number | null;
  unit: string;
  sessionId: string;
  timestamp: number;
  viewport: string;
  connection: string;
  userAgent: string;
  referrer: string;
  country: string;
  device: string;
};

export type StoredLead = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  projectType: string;
  budget: string;
  timeline: string;
  message: string;
  source: string;
  country: string;
};

export type Breakdown = { label: string; value: number };

export type TrafficReport = {
  source: "database";
  days: number;
  since: string;
  generatedAt: number;
  totals: {
    pageviews: number;
    sessions: number;
    leads: number;
    ctaClicks: number;
    projectViews: number;
    conversion: number;
  };
  daily: { date: string; pageviews: number; sessions: number }[];
  topPages: Breakdown[];
  topProjects: Breakdown[];
  devices: Breakdown[];
  sources: Breakdown[];
  countries: Breakdown[];
  vitals: { lcp: number | null; cls: number | null; inp: number | null; fcp: number | null };
};

const DAY_MS = 86_400_000;

type Sql = ReturnType<typeof neon>;

let client: Sql | null = null;
let schemaReady: Promise<void> | null = null;

function connectionString() {
  return String(process.env.DATABASE_URL || "").trim();
}

export function hasDatabase() {
  return /^postgres(ql)?:\/\//i.test(connectionString());
}

function sqlClient(): Sql {
  if (!client) client = neon(connectionString());
  return client;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS analytics_events (
     id text PRIMARY KEY,
     name text NOT NULL,
     path text NOT NULL DEFAULT '/',
     label text,
     value double precision,
     unit text,
     session_id text,
     ts timestamptz NOT NULL,
     viewport text,
     connection text,
     user_agent text,
     referrer text,
     country text,
     device text,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS analytics_events_ts_idx ON analytics_events (ts)`,
  `CREATE INDEX IF NOT EXISTS analytics_events_name_ts_idx ON analytics_events (name, ts)`,
  `CREATE TABLE IF NOT EXISTS leads (
     id text PRIMARY KEY,
     created_at timestamptz NOT NULL,
     name text NOT NULL,
     email text NOT NULL,
     phone text,
     company text,
     project_type text,
     budget text,
     timeline text,
     message text NOT NULL,
     source text,
     country text,
     received_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS leads_created_at_idx ON leads (created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS password_resets (
     id text PRIMARY KEY,
     expires_at timestamptz NOT NULL,
     used_at timestamptz
   )`,
];

function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = sqlClient();
      for (const statement of SCHEMA) {
        // DDL fixo (sem input do utilizador), por isso não precisa de parâmetros.
        await sql.query(statement);
      }
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

/** Best-effort: uma falha na base nunca deve quebrar a visita ao site. */
export async function persistEvent(event: StoredEvent) {
  if (!hasDatabase()) return false;
  await ensureSchema();
  const sql = sqlClient();
  await sql`
    INSERT INTO analytics_events
      (id, name, path, label, value, unit, session_id, ts, viewport, connection, user_agent, referrer, country, device)
    VALUES
      (${event.id}, ${event.name}, ${event.path}, ${event.label || null}, ${event.value}, ${event.unit || null},
       ${event.sessionId || null}, ${new Date(event.timestamp).toISOString()}, ${event.viewport || null},
       ${event.connection || null}, ${event.userAgent || null}, ${event.referrer || null},
       ${event.country || null}, ${event.device || null})
    ON CONFLICT (id) DO NOTHING
  `;
  return true;
}

/** Guarda um contacto do site. Lança erro para o chamador decidir o fallback. */
export async function persistLead(lead: StoredLead) {
  if (!hasDatabase()) return false;
  await ensureSchema();
  const sql = sqlClient();
  await sql`
    INSERT INTO leads
      (id, created_at, name, email, phone, company, project_type, budget, timeline, message, source, country)
    VALUES
      (${lead.id}, ${lead.createdAt}, ${lead.name}, ${lead.email}, ${lead.phone || null},
       ${lead.company || null}, ${lead.projectType || null}, ${lead.budget || null},
       ${lead.timeline || null}, ${lead.message}, ${lead.source || null}, ${lead.country || null})
    ON CONFLICT (id) DO NOTHING
  `;
  return true;
}

export async function queryLeads(limit = 200): Promise<StoredLead[]> {  const sql = sqlClient();
  await ensureSchema();
  const max = Math.min(500, Math.max(1, Math.round(limit)));
  const rows = (await sql`
    SELECT id, created_at, name, email, phone, company, project_type, budget, timeline, message, source, country
    FROM leads
    ORDER BY created_at DESC
    LIMIT ${max}
  `) as Record<string, unknown>[];

  return rows.map((row) => ({
    id: String(row.id ?? ""),
    createdAt: new Date(String(row.created_at ?? Date.now())).toISOString(),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    phone: String(row.phone ?? ""),
    company: String(row.company ?? ""),
    projectType: String(row.project_type ?? ""),
    budget: String(row.budget ?? ""),
    timeline: String(row.timeline ?? ""),
    message: String(row.message ?? ""),
    source: String(row.source ?? "site"),
    country: String(row.country ?? ""),
  }));
}

export async function deleteLead(id: string) {
  if (!hasDatabase()) return false;
  await ensureSchema();
  const sql = sqlClient();
  await sql`DELETE FROM leads WHERE id = ${id}`;
  return true;
}

/** Guarda um token de reposição para garantir uso único. */
export async function storeReset(id: string, expiresAt: string) {
  if (!hasDatabase()) return false;
  await ensureSchema();
  const sql = sqlClient();
  await sql`INSERT INTO password_resets (id, expires_at) VALUES (${id}, ${expiresAt})`;
  return true;
}

/** Marca o token como usado. Devolve false se já foi usado ou expirou. */
export async function consumeReset(id: string) {
  if (!hasDatabase()) return false;
  await ensureSchema();
  const sql = sqlClient();
  const rows = (await sql`
    UPDATE password_resets
    SET used_at = now()
    WHERE id = ${id} AND used_at IS NULL AND expires_at > now()
    RETURNING id
  `) as Record<string, unknown>[];
  return rows.length > 0;
}

function num(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}function optionalNum(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

function rowsToBreakdown(rows: Record<string, unknown>[], labelKey = "label"): Breakdown[] {
  return rows.map((row) => ({
    label: String(row[labelKey] ?? "—").slice(0, 120) || "—",
    value: num(row.value),
  }));
}

export async function queryTraffic(days: number): Promise<TrafficReport> {
  const sql = sqlClient();
  await ensureSchema();

  const window = Math.min(90, Math.max(1, Math.round(days)));
  const since = new Date(Date.now() - (window - 1) * DAY_MS);
  since.setUTCHours(0, 0, 0, 0);
  const sinceIso = since.toISOString();

  const [totalsRows, dailyRows, pageRows, projectRows, deviceRows, sourceRows, countryRows, vitalRows] =
    (await Promise.all([
      sql`
        SELECT
          count(*) FILTER (WHERE name = 'pageview')::int AS pageviews,
          count(DISTINCT session_id) FILTER (WHERE name = 'pageview')::int AS sessions,
          (SELECT count(*)::int FROM leads WHERE created_at >= ${sinceIso}) AS leads,
          count(*) FILTER (WHERE name = 'cta_click')::int AS cta_clicks,
          count(*) FILTER (WHERE name = 'project_view')::int AS project_views
        FROM analytics_events
        WHERE ts >= ${sinceIso}
      `,
      sql`
        SELECT
          to_char(date_trunc('day', ts AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS date,
          count(*) FILTER (WHERE name = 'pageview')::int AS pageviews,
          count(DISTINCT session_id) FILTER (WHERE name = 'pageview')::int AS sessions
        FROM analytics_events
        WHERE ts >= ${sinceIso}
        GROUP BY 1
        ORDER BY 1
      `,
      sql`
        SELECT path AS label, count(*)::int AS value
        FROM analytics_events
        WHERE name = 'pageview' AND ts >= ${sinceIso}
        GROUP BY path
        ORDER BY value DESC
        LIMIT 6
      `,
      sql`
        SELECT coalesce(nullif(label, ''), '—') AS label, count(*)::int AS value
        FROM analytics_events
        WHERE name = 'project_view' AND ts >= ${sinceIso}
        GROUP BY 1
        ORDER BY value DESC
        LIMIT 6
      `,
      sql`
        SELECT coalesce(nullif(device, ''), 'desconhecido') AS label, count(*)::int AS value
        FROM analytics_events
        WHERE name = 'pageview' AND ts >= ${sinceIso}
        GROUP BY 1
        ORDER BY value DESC
      `,
      sql`
        SELECT coalesce(nullif(referrer, ''), 'direto') AS label, count(*)::int AS value
        FROM analytics_events
        WHERE name = 'pageview' AND ts >= ${sinceIso}
        GROUP BY 1
        ORDER BY value DESC
        LIMIT 8
      `,
      sql`
        SELECT coalesce(nullif(country, ''), '—') AS label, count(*)::int AS value
        FROM analytics_events
        WHERE name = 'pageview' AND ts >= ${sinceIso}
        GROUP BY 1
        ORDER BY value DESC
        LIMIT 6
      `,
      sql`
        SELECT
          percentile_cont(0.75) WITHIN GROUP (ORDER BY value) FILTER (WHERE name = 'web_vital_lcp') AS lcp,
          percentile_cont(0.75) WITHIN GROUP (ORDER BY value) FILTER (WHERE name = 'web_vital_cls') AS cls,
          percentile_cont(0.75) WITHIN GROUP (ORDER BY value) FILTER (WHERE name = 'web_vital_inp') AS inp,
          percentile_cont(0.75) WITHIN GROUP (ORDER BY value) FILTER (WHERE name = 'web_vital_fcp') AS fcp
        FROM analytics_events
        WHERE ts >= ${sinceIso} AND value IS NOT NULL
      `,
    ])) as [
      Record<string, unknown>[],
      Record<string, unknown>[],
      Record<string, unknown>[],
      Record<string, unknown>[],
      Record<string, unknown>[],
      Record<string, unknown>[],
      Record<string, unknown>[],
      Record<string, unknown>[],
    ];

  const totals = (totalsRows[0] || {}) as Record<string, unknown>;
  const pageviews = num(totals.pageviews);
  const leads = num(totals.leads);

  const byDate = new Map(
    dailyRows.map((row) => [String((row as Record<string, unknown>).date), row as Record<string, unknown>]),
  );
  const daily = Array.from({ length: window }, (_, index) => {
    const date = new Date(since.getTime() + index * DAY_MS).toISOString().slice(0, 10);
    const row = byDate.get(date);
    return {
      date,
      pageviews: num(row?.pageviews),
      sessions: num(row?.sessions),
    };
  });

  const vitalsRow = (vitalRows[0] || {}) as Record<string, unknown>;

  return {
    source: "database",
    days: window,
    since: sinceIso,
    generatedAt: Date.now(),
    totals: {
      pageviews,
      sessions: num(totals.sessions),
      leads,
      ctaClicks: num(totals.cta_clicks),
      projectViews: num(totals.project_views),
      conversion: pageviews > 0 ? Math.round((leads / pageviews) * 1000) / 10 : 0,
    },
    daily,
    topPages: rowsToBreakdown(pageRows as Record<string, unknown>[]),
    topProjects: rowsToBreakdown(projectRows as Record<string, unknown>[]),
    devices: rowsToBreakdown(deviceRows as Record<string, unknown>[]),
    sources: rowsToBreakdown(sourceRows as Record<string, unknown>[]),
    countries: rowsToBreakdown(countryRows as Record<string, unknown>[]),
    vitals: {
      lcp: optionalNum(vitalsRow.lcp),
      cls: optionalNum(vitalsRow.cls),
      inp: optionalNum(vitalsRow.inp),
      fcp: optionalNum(vitalsRow.fcp),
    },
  };
}
