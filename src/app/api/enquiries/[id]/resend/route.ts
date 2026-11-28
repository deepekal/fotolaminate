import { NextResponse } from "next/server";
import { query } from "@server/lib/db";
import { jsonError, pgToResponse, requireAdmin } from "@server/lib/route-helpers";
import { deliverEnquiry } from "@server/lib/mailjet";
import { UUID_RE, type EnquiryRecord } from "@/lib/enquiries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Send the notification email again (e.g. after it failed or before Mailjet was set up). */
export async function POST(req: Request, ctx: Ctx) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return jsonError(404, "Enquiry not found");
  try {
    const r = await query<EnquiryRecord>("select * from public.enquiries where id = $1", [id]);
    if (!r.rows[0]) return jsonError(404, "Enquiry not found");
    return NextResponse.json(await deliverEnquiry(r.rows[0]));
  } catch (e) {
    return pgToResponse(e);
  }
}
