import { describe, it, expect } from "vitest";
import { buildEnquiryEmail, validateEnquiry, whatsappNumber } from "./enquiries";

const valid = { name: " Ravi ", phone: "+91 98731 84816", email: "ravi@example.com", subject: "Price", machine_type: "", message: "" };

describe("validateEnquiry", () => {
  it.each([
    [{ ...valid, name: "" }, "name"],
    [{ ...valid, phone: "" }, "phone"],
    [{ ...valid, phone: "12ab" }, "phone"],
    [{ ...valid, email: "" }, "email"],
    [{ ...valid, email: "not-an-email" }, "email"],
    [{ ...valid, email: "x?cc=attacker@evil.com&body=hi@a.co" }, "email"],
    [{ ...valid, subject: " " }, "subject"],
    [{ ...valid, message: "x".repeat(2001) }, "Message"],
  ])("rejects %o", (body, word) => {
    const r = validateEnquiry(body);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.toLowerCase()).toContain(word.toLowerCase());
  });

  it("accepts a valid enquiry, trims, blanks optional fields to null", () => {
    const r = validateEnquiry(valid);
    expect(r).toEqual({
      ok: true,
      value: { name: "Ravi", phone: "+91 98731 84816", email: "ravi@example.com", subject: "Price", machine_type: null, message: null, page_url: null },
    });
  });

  it("collapses newlines in single-line fields", () => {
    const r = validateEnquiry({ ...valid, subject: "Price\r\nBcc: x", name: "Ravi\tKumar" });
    expect(r.ok && [r.value.subject, r.value.name]).toEqual(["Price Bcc: x", "Ravi Kumar"]);
  });

  it("accepts machineType (camelCase from the old form)", () => {
    const r = validateEnquiry({ ...valid, machineType: "UV Coating Machine" });
    expect(r.ok && r.value.machine_type).toBe("UV Coating Machine");
  });
});

describe("buildEnquiryEmail", () => {
  const e = { name: "Ravi", phone: "9873184816", email: "ravi@example.com", subject: "Price", machine_type: null, message: "<script>x</script>\nline two", page_url: null };

  it("builds the subject", () => {
    expect(buildEnquiryEmail(e).subject).toBe("New enquiry: Price — Ravi");
  });
  it("escapes HTML and keeps line breaks", () => {
    const { html } = buildEnquiryEmail(e);
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;/script&gt;<br>line two");
  });
  it("puts contact details in the plain-text part", () => {
    const { text } = buildEnquiryEmail(e);
    expect(text).toContain("9873184816");
    expect(text).toContain("ravi@example.com");
  });
});

describe("whatsappNumber", () => {
  it.each([
    ["98731 84816", "919873184816"],
    ["09873184816", "919873184816"],
    ["+91 98731-84816", "919873184816"],
    ["+44 20 7946 0958", "442079460958"],
  ])("%s → %s", (input, out) => expect(whatsappNumber(input)).toBe(out));
});
