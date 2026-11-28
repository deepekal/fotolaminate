import { NextResponse } from "next/server";
import { query } from "@server/lib/db";
import { jsonError, pgToResponse, requireAdmin } from "@server/lib/route-helpers";
import { UUID_RE, type EnquiryRecord } from "@/lib/enquiries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Mark read / unread. */
export async function PATCH(req: Request, ctx: Ctx) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof body.is_read !== "boolean") return jsonError(400, "is_read must be true or false");
  if (!UUID_RE.test(id)) return jsonError(404, "Enquiry not found");
  try {
    const r = await query<EnquiryRecord>("update public.enquiries set is_read = $2 where id = $1 returning *", [id, body.is_read]);
    if (!r.rows[0]) return jsonError(404, "Enquiry not found");
    return NextResponse.json(r.rows[0]);
  } catch (e) {
    return pgToResponse(e);
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return jsonError(404, "Enquiry not found");
  try {
    const r = await query("delete from public.enquiries where id = $1 returning id", [id]);
    if (!r.rows[0]) return jsonError(404, "Enquiry not found");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return pgToResponse(e);
  }
}
