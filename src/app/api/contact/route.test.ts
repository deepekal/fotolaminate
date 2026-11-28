// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@server/lib/db", () => ({ query: vi.fn() }));
import { query } from "@server/lib/db";
import { POST } from "./route";

const q = query as unknown as ReturnType<typeof vi.fn>;
const fetchMock = vi.fn();
const valid = { name: "Ravi", phone: "9873184816", email: "ravi@example.com", subject: "Price", machine_type: "UV Coating Machine", message: "Hi" };
let ipSeq = 0;
const post = (body: unknown, ip = `10.0.0.${++ipSeq}`) =>
  POST(new Request("http://x/api/contact", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(body) }));

const savedRow = { id: "e1", ...valid, page_url: null, email_status: "pending" };
const updateCall = () => q.mock.calls.find((c) => String(c[0]).includes("update public.enquiries"));

beforeEach(() => {
  q.mockReset();
  q.mockImplementation(async (sql: string, params: unknown[]) =>
    String(sql).includes("insert") ? { rows: [savedRow] } : { rows: [{ ...savedRow, email_status: params[1] }] },
  );
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("MAILJET_API_KEY", "k");
  vi.stubEnv("MAILJET_SECRET_KEY", "s");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("POST /api/contact", () => {
  it("honeypot: pretends success, saves nothing", async () => {
    const res = await post({ ...valid, website: "spam.example" });
    expect(res.status).toBe(200);
    expect(q).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an invalid enquiry with 400", async () => {
    const res = await post({ ...valid, email: "nope" });
    expect(res.status).toBe(400);
    expect(q).not.toHaveBeenCalled();
  });

  it("saves then emails, marking the row sent", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(String(q.mock.calls[0][0])).toContain("insert into public.enquiries");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(updateCall()?.[1]).toEqual(["e1", "sent", null]);
  });

  it("still succeeds when Mailjet fails, marking the row failed", async () => {
    fetchMock.mockResolvedValue(new Response("boom", { status: 500 }));
    const res = await post(valid);
    expect(res.status).toBe(200);
    const [, status, error] = updateCall()![1];
    expect(status).toBe("failed");
    expect(error).toContain("Mailjet 500");
  });

  it("marks not_configured without keys and does not call Mailjet", async () => {
    vi.stubEnv("MAILJET_API_KEY", "");
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(updateCall()?.[1]).toEqual(["e1", "not_configured", null]);
  });

  it("returns 500 when the enquiry cannot be saved", async () => {
    q.mockRejectedValue(new Error("db down"));
    const res = await post(valid);
    expect(res.status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rate-limits the 6th enquiry from one IP within 10 minutes", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    for (let i = 0; i < 5; i++) expect((await post(valid, "9.9.9.9")).status).toBe(200);
    expect((await post(valid, "9.9.9.9")).status).toBe(429);
    expect((await post(valid, "9.9.9.10")).status).toBe(200);
  });

  it("uses the proxy-added (last) X-Forwarded-For entry, so a faked first entry doesn't reset the limit", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    for (let i = 0; i < 5; i++) expect((await post(valid, `fake${i}, 8.8.8.8`)).status).toBe(200);
    expect((await post(valid, "fake-new, 8.8.8.8")).status).toBe(429);
  });

  it("behind Cloudflare, limits by CF-Connecting-IP (not the shared edge IP)", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const viaCf = (visitor: string) =>
      POST(new Request("http://x/api/contact", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `${visitor}, 172.70.1.1`, "cf-connecting-ip": visitor }, body: JSON.stringify(valid) }));
    for (let i = 0; i < 5; i++) expect((await viaCf("5.5.5.5")).status).toBe(200);
    expect((await viaCf("5.5.5.5")).status).toBe(429);
    expect((await viaCf("5.5.5.6")).status).toBe(200);
  });

  it("rejects oversized bodies", async () => {
    const res = await POST(new Request("http://x/api/contact", { method: "POST", headers: { "content-type": "application/json", "content-length": "50000" }, body: "{}" }));
    expect(res.status).toBe(413);
  });
});
