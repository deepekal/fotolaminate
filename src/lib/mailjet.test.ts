// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@server/lib/db", () => ({ query: vi.fn() }));
import { mailjetConfig, sendEnquiryEmail } from "@server/lib/mailjet";

const e = { name: "Ravi", phone: "9873184816", email: "ravi@example.com", subject: "Price", machine_type: null, message: "Hi", page_url: null };
const cfg = { apiKey: "k", secretKey: "s", to: ["owner@example.com"], fromEmail: "enquiry@fotolaminate.com", fromName: "Foto Laminate Website" };
const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("mailjetConfig", () => {
  it("is null without keys", () => {
    vi.stubEnv("MAILJET_API_KEY", "");
    vi.stubEnv("MAILJET_SECRET_KEY", "");
    expect(mailjetConfig()).toBeNull();
  });
  it("applies defaults", () => {
    vi.stubEnv("MAILJET_API_KEY", "k");
    vi.stubEnv("MAILJET_SECRET_KEY", "s");
    vi.stubEnv("CONTACT_TO_EMAIL", "");
    expect(mailjetConfig()).toEqual({ apiKey: "k", secretKey: "s", to: ["codalam@yahoo.co.in"], fromEmail: "enquiry@fotolaminate.com", fromName: "Foto Laminate Website" });
  });
  it("reads a comma-separated recipient list", () => {
    vi.stubEnv("MAILJET_API_KEY", "k");
    vi.stubEnv("MAILJET_SECRET_KEY", "s");
    vi.stubEnv("CONTACT_TO_EMAIL", " codalam@yahoo.co.in , infofotolaminate@gmail.com ,");
    expect(mailjetConfig()?.to).toEqual(["codalam@yahoo.co.in", "infofotolaminate@gmail.com"]);
  });
});

describe("sendEnquiryEmail", () => {
  it("posts to Mailjet with basic auth and Reply-To = visitor", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    expect(await sendEnquiryEmail(e, cfg)).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.mailjet.com/v3.1/send");
    expect(init.headers.authorization).toBe(`Basic ${Buffer.from("k:s").toString("base64")}`);
    const msg = JSON.parse(init.body).Messages[0];
    expect(msg.ReplyTo).toEqual({ Email: "ravi@example.com", Name: "Ravi" });
    expect(msg.To).toEqual([{ Email: "owner@example.com" }]);
    expect(msg.From.Email).toBe("enquiry@fotolaminate.com");
  });
  it("sends one message to every recipient", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    await sendEnquiryEmail(e, { ...cfg, to: ["a@example.com", "b@example.com"] });
    const msg = JSON.parse(fetchMock.mock.calls[0][1].body).Messages[0];
    expect(msg.To).toEqual([{ Email: "a@example.com" }, { Email: "b@example.com" }]);
  });
  it("reports a non-2xx response", async () => {
    fetchMock.mockResolvedValue(new Response("bad key", { status: 401 }));
    const r = await sendEnquiryEmail(e, cfg);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("Mailjet 401");
  });
  it("reports a per-message error status", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ Messages: [{ Status: "error" }] }), { status: 200 }));
    const r = await sendEnquiryEmail(e, cfg);
    expect(r.ok).toBe(false);
  });
  it("reports a network failure", async () => {
    fetchMock.mockRejectedValue(new Error("timeout"));
    expect(await sendEnquiryEmail(e, cfg)).toEqual({ ok: false, error: "timeout" });
  });
});
