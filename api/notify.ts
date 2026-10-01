import { cleanLead, jsonError, rateLimit, sameOrigin, setCors, validLead } from "./_security";
import { randomUUID } from "node:crypto";

export default async function handler(req: any, res: any) {
  const originAllowed = setCors(req, res);
  if (!originAllowed || !sameOrigin(req)) return jsonError(res, 403, "Origem não autorizada");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return jsonError(res, 405, "Método não permitido");

  const quota = rateLimit(req, "notify", 5);
  res.setHeader("X-RateLimit-Remaining", String(Math.max(0, 5 - quota.retryAfter)));
  if (!quota.allowed) {
    res.setHeader("Retry-After", String(quota.retryAfter));
    return jsonError(res, 429, "Muitas tentativas. Tenta novamente dentro de um minuto.");
  }

  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    if (String(body.website || "").trim()) return res.status(200).json({ ok: true });

    const lead = cleanLead(body.lead);
    if (!validLead(lead)) return jsonError(res, 400, "Nome, email e mensagem válidos são obrigatórios");
    const leadId = `lead_${randomUUID()}`;
    const createdAt = new Date().toISOString();

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    let sentTelegram = false;
    let sentWebhook = false;
    let sentEmail = false;
    let storedExternally = false;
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

    if (token && chatId) {
      const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: `Novo contacto recebido no portfólio\n\n${notificationText}` }),
      });
      sentTelegram = tgRes.ok;
    }

    const webhookUrl = process.env.NOTIFICATION_WEBHOOK_URL;
    if (webhookUrl) {
      const parsed = new URL(webhookUrl);
      if (!["https:", "http:"].includes(parsed.protocol)) throw new Error("Webhook inválido");
      const whRes = await fetch(parsed, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "lead_received", leadId, createdAt, lead }),
      });
      sentWebhook = whRes.ok;
    }

    const storageUrl = process.env.LEADS_STORAGE_WEBHOOK_URL;
    if (storageUrl) {
      const parsed = new URL(storageUrl);
      if (!["https:", "http:"].includes(parsed.protocol)) throw new Error("Storage webhook inválido");
      const storageRes = await fetch(parsed, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, createdAt, lead }),
      });
      storedExternally = storageRes.ok;
    }

    const resendKey = process.env.RESEND_API_KEY;
    const to = process.env.LEAD_TO_EMAIL;
    const from = process.env.LEAD_FROM_EMAIL;
    if (resendKey && to && from) {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [to],
          reply_to: lead.email,
          subject: `[${leadId}] Novo contacto de ${lead.name}`,
          text: notificationText,
        }),
      });
      sentEmail = emailRes.ok;
    }

    if (!sentTelegram && !sentWebhook && !sentEmail && !storedExternally) return jsonError(res, 503, "O serviço de notificações está indisponível");
    return res.status(200).json({ ok: true, message: "Lead recebido com sucesso", leadId });
  } catch (error) {
    console.error("notify_failed", error instanceof Error ? error.name : "unknown_error");
    return jsonError(res, 500, "Não foi possível processar o pedido");
  }
}
