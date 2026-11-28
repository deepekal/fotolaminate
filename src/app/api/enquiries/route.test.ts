// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@server/lib/db", () => ({ query: vi.fn() }));
import { query } from "@server/lib/db";
import { GET } from "./route";
import { PATCH, DELETE } from "./[id]/route";
import { POST as RESEND } from "./[id]/resend/route";

const q = query as unknown as ReturnType<typeof vi.fn>;
const ID = "11111111-2222-3333-4444-555555555555";
const admin = { Authorization: "Bearer t" };
const ctx = (id = ID) => ({ params: Promise.resolve({ id }) });
const req = (method: string, body?: unknown, headers: Record<string, string> = admin) =>
  new Request(`http://x/api/enquiries/${ID}`, { method, headers: { "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });

beforeEach(() => {
  process.env.ADMIN_TOKEN = "t";
  q.mockReset();
  vi.stubEnv("MAILJET_API_KEY", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("admin enquiries API", () => {
  it("rejects every endpoint without the admin token", async () => {
    expect((await GET(req("GET", undefined, {}))).status).toBe(401);
    expect((await PATCH(req("PATCH", { is_read: true }, {}), ctx())).status).toBe(401);
    expect((await DELETE(req("DELETE", undefined, {}), ctx())).status).toBe(401);
    expect((await RESEND(req("POST", undefined, {}), ctx())).status).toBe(401);
    expect(q).not.toHaveBeenCalled();
  });

  it("lists newest first", async () => {
    q.mockResolvedValue({ rows: [{ id: ID }] });
    const res = await GET(req("GET"));
    expect(await res.json()).toEqual([{ id: ID }]);
    expect(String(q.mock.calls[0][0])).toContain("order by created_at desc");
  });

  it("PATCH validates is_read and 404s unknown ids", async () => {
    expect((await PATCH(req("PATCH", { is_read: "yes" }), ctx())).status).toBe(400);
    expect((await PATCH(req("PATCH", { is_read: true }), ctx("not-a-uuid"))).status).toBe(404);
    q.mockResolvedValue({ rows: [] });
    expect((await PATCH(req("PATCH", { is_read: true }), ctx())).status).toBe(404);
    q.mockResolvedValue({ rows: [{ id: ID, is_read: true }] });
    const res = await PATCH(req("PATCH", { is_read: true }), ctx());
    expect(res.status).toBe(200);
    expect(q.mock.calls.at(-1)?.[1]).toEqual([ID, true]);
  });

  it("DELETE 404s unknown ids", async () => {
    q.mockResolvedValue({ rows: [] });
    expect((await DELETE(req("DELETE"), ctx())).status).toBe(404);
    q.mockResolvedValue({ rows: [{ id: ID }] });
    expect((await DELETE(req("DELETE"), ctx())).status).toBe(200);
  });

  it("resend 404s unknown ids and re-delivers existing ones", async () => {
    q.mockResolvedValueOnce({ rows: [] });
    expect((await RESEND(req("POST"), ctx())).status).toBe(404);
    const row = { id: ID, name: "Ravi", phone: "1234567", email: "r@x.com", subject: "S", machine_type: null, message: null, page_url: null, email_status: "failed" };
    q.mockResolvedValueOnce({ rows: [row] }).mockResolvedValueOnce({ rows: [{ ...row, email_status: "not_configured" }] });
    const res = await RESEND(req("POST"), ctx());
    expect(res.status).toBe(200);
    expect((await res.json()).email_status).toBe("not_configured");
    expect(String(q.mock.calls.at(-1)?.[0])).toContain("update public.enquiries");
  });
});
