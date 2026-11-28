// Contact-form enquiries: shared types, validation and the notification email.

export type EnquiryInput = {
  name: string;
  phone: string;
  email: string;
  subject: string;
  machine_type: string | null;
  message: string | null;
  page_url: string | null;
};

export type EmailStatus = "pending" | "sent" | "failed" | "not_configured";

export type EnquiryRecord = EnquiryInput & {
  id: string;
  ip: string | null;
  user_agent: string | null;
  email_status: EmailStatus;
  email_error: string | null;
  email_sent_at: string | null;
  is_read: boolean;
  created_at: string;
};

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

function str(v: unknown) {
  return typeof v === "string" ? v.trim() : "";
}

/** Single-line fields: collapse newlines, tabs and control characters to one space. */
function line(v: unknown) {
  // eslint-disable-next-line no-control-regex -- stripping control characters is the point
  return str(v).replace(/[\s\u0000-\u001f\u007f]+/g, " ");
}

export function validateEnquiry(
  body: unknown,
): { ok: true; value: EnquiryInput } | { ok: false; error: string } {
  const b = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const name = line(b.name);
  const phone = line(b.phone);
  const email = str(b.email);
  const subject = line(b.subject);
  const machineType = line(b.machine_type || b.machineType);
  const message = str(b.message);
  const pageUrl = str(b.page_url);

  if (!name) return { ok: false, error: "Please enter your name." };
  if (name.length > 100) return { ok: false, error: "Name is too long." };
  if (!phone) return { ok: false, error: "Please enter your phone number." };
  const digits = phone.replace(/[\s\-().]/g, "");
  if (phone.length > 20 || !/^\+?\d{7,15}$/.test(digits)) return { ok: false, error: "Please enter a valid phone number." };
  if (!email) return { ok: false, error: "Please enter your email address." };
  if (email.length > 255 || !EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (!subject) return { ok: false, error: "Please enter a subject." };
  if (subject.length > 150) return { ok: false, error: "Subject is too long." };
  if (machineType.length > 150) return { ok: false, error: "Machine type is too long." };
  if (message.length > 2000) return { ok: false, error: "Message is too long (2000 characters max)." };

  return {
    ok: true,
    value: {
      name,
      phone,
      email,
      subject,
      machine_type: machineType || null,
      message: message || null,
      page_url: pageUrl ? pageUrl.slice(0, 500) : null,
    },
  };
}

/** wa.me needs the number in international form without "+"; Indian 10-digit numbers get 91. */
export function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

export function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function buildEnquiryEmail(e: EnquiryInput & { created_at?: string }) {
  const subject = `New enquiry: ${e.subject} — ${e.name}`.slice(0, 200);
  const rows: [string, string][] = [
    ["Name", e.name],
    ["Phone", e.phone],
    ["Email", e.email],
    ["Subject", e.subject],
    ["Machine type", e.machine_type ?? "—"],
  ];
  if (e.created_at) rows.push(["Received", new Date(e.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })]);
  if (e.page_url) rows.push(["Sent from", e.page_url]);
  const message = e.message ?? "(no message)";

  const text = [
    "New enquiry from the fotolaminate.com contact form",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    "Message:",
    message,
    "",
    "Reply to this email to answer the customer directly.",
  ].join("\n");

  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0f172a;max-width:600px">
<h2 style="margin:0 0 12px;font-size:18px">New enquiry from fotolaminate.com</h2>
<table cellpadding="6" style="border-collapse:collapse">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="color:#64748b;vertical-align:top;white-space:nowrap">${escapeHtml(k)}</td><td><strong>${escapeHtml(v)}</strong></td></tr>`,
    )
    .join("")}</table>
<p style="margin:16px 0 4px;color:#64748b">Message</p>
<div style="padding:12px;background:#f1f5f9;border-radius:6px">${escapeHtml(message).replace(/\r?\n/g, "<br>")}</div>
<p style="margin-top:16px;color:#64748b;font-size:12px">Reply to this email to answer the customer directly. All enquiries are also listed in the website dashboard → Enquiries.</p>
</div>`;

  return { subject, text, html };
}
