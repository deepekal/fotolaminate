import { NextResponse } from "next/server";
import { query } from "@server/lib/db";
import { pgToResponse, requireAdmin } from "@server/lib/route-helpers";
import type { EnquiryRecord } from "@/lib/enquiries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Contact-form enquiries for the dashboard, newest first. */
export async function GET(req: Request) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  try {
    const r = await query<EnquiryRecord>("select * from public.enquiries order by created_at desc limit 500");
    return NextResponse.json(r.rows);
  } catch (e) {
    return pgToResponse(e);
  }
}
