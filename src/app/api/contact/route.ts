import { NextResponse } from "next/server";
import { query } from "@server/lib/db";
import { jsonError, pgToResponse } from "@server/lib/route-helpers";
import { clientIp } from "@server/lib/admin-auth";
import { deliverEnquiry } from "@server/lib/mailjet";
import { rateLimit } from "@server/lib/rate-limit";
import { validateEnquiry, type EnquiryRecord } from "@/lib/enquiries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PER_IP = 5;
const WINDOW_MS = 10 * 60 * 1000;

/** Public contact form: save the enquiry, then email it to the owner via Mailjet. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  // Honeypot: real visitors never see or fill the "website" field.
  if (typeof body.website === "string" && body.website.trim()) return NextResponse.json({ ok: true });

  const v = validateEnquiry(body);
  if (!v.ok) return jsonError(400, v.error);

  const ip = clientIp(req);
  if (!rateLimit(`contact:${ip}`, MAX_PER_IP, WINDOW_MS)) {
    return jsonError(429, "Too many enquiries from this connection. Please try again later.");
  }

  const e = v.value;
  let row: EnquiryRecord;
  try {
    const r = await query<EnquiryRecord>(
      `insert into public.enquiries (name, phone, email, subject, machine_type, message, page_url, ip, user_agent)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning *`,
      [e.name, e.phone, e.email, e.subject, e.machine_type, e.message, e.page_url, ip, (req.headers.get("user-agent") ?? "").slice(0, 300) || null],
    );
    row = r.rows[0];
  } catch (err) {
    return pgToResponse(err);
  }

  // The enquiry is saved, so the visitor gets success even if the email fails —
  // the dashboard shows the email status and can resend.
  try {
    await deliverEnquiry(row);
  } catch {
    // status stays 'pending'; visible in the dashboard
  }
  return NextResponse.json({ ok: true });
}
