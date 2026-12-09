import { randomUUID } from "node:crypto";
import {
  auditLog,
  bodyTooLarge,
  cleanLead,
  fetchWithTimeout,
  hashedClient,
  isProduction,
  jsonError,
  rateLimit,
  safeExternalUrl,
  sameOrigin,
  setCors,
  validLead,
} from "./_security.js";
import { hasDatabase, persistEvent, persistLead } from "./_db.js";

type Delivery = { channel: string; ok: boolean };

/** País enviado pela Vercel; nunca guardamos o IP. */
function countryFrom(req: any) {
  const raw = String(req?.headers?.["x-vercel-ip-country"] || "").toUpperCase();
  return /^[A-Z]{2}$/.test(raw) ? raw : "";
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  const originAllowed = setCors(req, res);
  if (!originAllowed || !sameOrigin(req)) return jsonError(res, 403, "Origem não autorizada");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return jsonError(res, 405, "Método não permitido");

  const quota = rateLimit(req, "notify", 5);
  res.setHeader("X-RateLimit-Remaining", String(quota.remaining));
  if (!quota.allowed) {
    res.setHeader("Retry-After", String(quota.retryAfter));
    auditLog("lead_rate_limited", { client: hashedClient(req) });
    return jsonError(res, 429, "Muitas tentativas. Tenta novamente dentro de um minuto.");
  }

  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    if (bodyTooLarge(body, 32_768)) return jsonError(res, 413, "Pedido demasiado grande");

    /* Honeypot: silently accept so bots do not learn they were detected. */
    if (String(body.website || "").trim()) {
      auditLog("lead_honeypot", { client: hashedClient(req) });
      return res.status(200).json({ ok: true });
    }

    const lead = cleanLead(body.lead);
    if (!validLead(lead)) {
      return jsonError(res, 400, "Nome, email e mensagem válidos são obrigatórios");
    }

    const leadId = `lead_${randomUUID()}`;
    const createdAt = new Date().toISOString();
    const notificationText = [
      `Referência: ${leadId}`,
      `Recebido em: ${createdAt}`,
      "",
      `Nome: ${lead.name}`,
      `Email: ${lead.email}`,
      `Telefone/WhatsApp: ${lead.phone || "—"}`,
      `Empresa: ${lead.company || "—"}`,
      `Tipo de projeto: ${lead.projectType || "—"}`,
      `Orçamento: ${lead.budget || "—"}`,
      `Prazo: ${lead.timeline || "—"}`,
      "",
      "Mensagem:",
      lead.message,
    ].join("\n");

    const deliveries: Promise<Delivery>[] = [];

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (token && chatId) {
      deliveries.push(
        (async () => {
          try {
            const tgRes = await fetchWithTimeout(
              `https://api.telegram.org/bot${token}/sendMessage`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  chat_id: chatId,
                  text: `Novo contacto recebido no portfólio\n\n${notificationText}`,
                }),
              },
              8000,
            );
            return { channel: "telegram", ok: tgRes.ok };
          } catch {
            return { channel: "telegram", ok: false };
          }
        })(),
      );
    }

    const webhookUrl = safeExternalUrl(process.env.NOTIFICATION_WEBHOOK_URL, {
      allowHttp: !isProduction(),
    });
    if (webhookUrl) {
      deliveries.push(
        (async () => {
          try {
            const whRes = await fetchWithTimeout(
              webhookUrl,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ event: "lead_received", leadId, createdAt, lead }),
              },
              8000,
            );
            return { channel: "webhook", ok: whRes.ok };
          } catch {
            return { channel: "webhook", ok: false };
          }
        })(),
      );
    } else if (process.env.NOTIFICATION_WEBHOOK_URL) {
      auditLog("lead_webhook_invalid", { client: hashedClient(req) });
    }

    const storageUrl = safeExternalUrl(process.env.LEADS_STORAGE_WEBHOOK_URL, {
      allowHttp: !isProduction(),
    });
    if (storageUrl) {
      deliveries.push(
        (async () => {
          try {
            const storageRes = await fetchWithTimeout(
              storageUrl,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ leadId, createdAt, lead }),
              },
              8000,
            );
            return { channel: "storage", ok: storageRes.ok };
          } catch {
            return { channel: "storage", ok: false };
          }
        })(),
      );
    } else if (process.env.LEADS_STORAGE_WEBHOOK_URL) {
      auditLog("lead_storage_invalid", { client: hashedClient(req) });
    }

    const resendKey = process.env.RESEND_API_KEY;
    const to = process.env.LEAD_TO_EMAIL;
    const from = process.env.LEAD_FROM_EMAIL;
    if (resendKey && to && from) {
      deliveries.push(
        (async () => {
          try {
            const emailRes = await fetchWithTimeout(
              "https://api.resend.com/emails",
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${resendKey}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  from,
                  to: [to],
                  reply_to: lead.email,
                  subject: `[${leadId}] Novo contacto de ${lead.name}`,
                  text: notificationText,
                }),
              },
              8000,
            );
            return { channel: "email", ok: emailRes.ok };
          } catch {
            return { channel: "email", ok: false };
          }
        })(),
      );
    }

    /* Neon é o armazenamento durável: o contacto fica no painel mesmo que
       nenhum canal de notificação (Telegram/email/webhook) esteja configurado. */
    if (hasDatabase()) {
      deliveries.push(
        (async () => {
          try {
            await persistLead({
              id: leadId,
              createdAt,
              name: lead.name,
              email: lead.email,
              phone: lead.phone,
              company: lead.company,
              projectType: lead.projectType,
              budget: lead.budget,
              timeline: lead.timeline,
              message: lead.message,
              source: "site",
              country: countryFrom(req),
            });

            /* Métrica anónima para o dashboard: nunca inclui dados pessoais. */
            try {
              await persistEvent({
                id: randomUUID(),
                name: "lead_created",
                path: "/contacto",
                label: lead.projectType || "contacto",
                value: null,
                unit: "",
                sessionId: "",
                timestamp: Date.now(),
                viewport: "",
                connection: "",
                userAgent: String(req.headers?.["user-agent"] || "").slice(0, 180),
                referrer: "direto",
                country: countryFrom(req),
                device: "",
              });
            } catch {
              /* a métrica é best-effort; o contacto já está guardado */
            }

            return { channel: "database", ok: true };
          } catch {
            return { channel: "database", ok: false };
          }
        })(),
      );
    }

    if (deliveries.length === 0) {
      auditLog("lead_no_channel", { client: hashedClient(req) });
      return jsonError(res, 503, "O serviço de notificações está indisponível");
    }    const results = await Promise.allSettled(deliveries);
    const delivered = results
      .filter((item): item is PromiseFulfilledResult<Delivery> => item.status === "fulfilled")
      .map((item) => item.value)
      .filter((item) => item.ok);

    auditLog("lead_received", {
      leadId,
      channels: delivered.map((item) => item.channel),
      client: hashedClient(req),
    });

    if (delivered.length === 0) {
      return jsonError(res, 503, "O serviço de notificações está indisponível");
    }

    return res.status(200).json({ ok: true, message: "Lead recebido com sucesso", leadId });
  } catch (error) {
    console.error("notify_failed", error instanceof Error ? error.name : "unknown_error");
    return jsonError(res, 500, "Não foi possível processar o pedido");
  }
}
