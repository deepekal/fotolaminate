import { query } from "@server/lib/db";
import { buildEnquiryEmail, type EnquiryInput, type EnquiryRecord } from "@/lib/enquiries";

export type MailjetConfig = { apiKey: string; secretKey: string; to: string[]; fromEmail: string; fromName: string };

/** Mailjet settings from the server .env, or null when the API keys are not set. */
export function mailjetConfig(): MailjetConfig | null {
  const apiKey = process.env.MAILJET_API_KEY?.trim() ?? "";
  const secretKey = process.env.MAILJET_SECRET_KEY?.trim() ?? "";
  if (!apiKey || !secretKey) return null;
  const recipients = (process.env.CONTACT_TO_EMAIL ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return {
    apiKey,
    secretKey,
    // CONTACT_TO_EMAIL may list several addresses, separated by commas.
    to: recipients.length ? recipients : ["codalam@yahoo.co.in"],
    fromEmail: process.env.CONTACT_FROM_EMAIL?.trim() || "enquiry@fotolaminate.com",
    fromName: process.env.CONTACT_FROM_NAME?.trim() || "Foto Laminate Website",
  };
}

export async function sendEnquiryEmail(
  e: EnquiryInput & { created_at?: string },
  cfg: MailjetConfig,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const mail = buildEnquiryEmail(e);
  try {
    const res = await fetch("https://api.mailjet.com/v3.1/send", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Basic ${Buffer.from(`${cfg.apiKey}:${cfg.secretKey}`).toString("base64")}`,
      },
      body: JSON.stringify({
        Messages: [
          {
            From: { Email: cfg.fromEmail, Name: cfg.fromName },
            To: cfg.to.map((Email) => ({ Email })),
            ReplyTo: { Email: e.email, Name: e.name },
            Subject: mail.subject,
            TextPart: mail.text,
            HTMLPart: mail.html,
            CustomID: "enquiry",
          },
        ],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = await res.text().catch(() => "");
    if (!res.ok) return { ok: false, error: `Mailjet ${res.status}: ${body.slice(0, 300)}` };
    // v3.1 reports each message's outcome in Messages[].Status.
    let status: unknown;
    try {
      status = (JSON.parse(body) as { Messages?: { Status?: string }[] }).Messages?.[0]?.Status;
    } catch {
      status = undefined;
    }
    if (status !== undefined && status !== "success") return { ok: false, error: `Mailjet status ${String(status)}: ${body.slice(0, 300)}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Email send failed" };
  }
}

/** Email a saved enquiry (or mark it not_configured) and store the outcome on its row. */
export async function deliverEnquiry(row: EnquiryRecord): Promise<EnquiryRecord> {
  const cfg = mailjetConfig();
  const result = cfg ? await sendEnquiryEmail(row, cfg) : null;
  const status = !result ? "not_configured" : result.ok ? "sent" : "failed";
  const error = result && !result.ok ? result.error : null;
  const r = await query<EnquiryRecord>(
    `update public.enquiries
        set email_status = $2, email_error = $3,
            email_sent_at = case when $2 = 'sent' then now() else email_sent_at end
      where id = $1 returning *`,
    [row.id, status, error],
  );
  return r.rows[0] ?? { ...row, email_status: status, email_error: error };
}
