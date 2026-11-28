# Contact form → Mailjet + saved enquiries Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Contact form saves every enquiry in Postgres, emails it to the owner via Mailjet, and lists it in /dashboard → Enquiries.

**Architecture:** Pure helpers in `src/lib/enquiries.ts` (validate, email builder) and `server/lib/mailjet.ts` (send via fetch). Next route handlers `src/app/api/contact` (public POST) and `src/app/api/enquiries` (admin list/patch/delete/resend). Dashboard section `EnquiryManager` in the existing hash-routed shell.

**Tech Stack:** Next.js 16 app router, pg, vitest (jsdom), Mailjet Send API v3.1 (`https://api.mailjet.com/v3.1/send`, basic auth key:secret).

**Spec:** `docs/superpowers/specs/2026-11-28-contact-mailjet-design.md`

## Global Constraints
- Env: `MAILJET_API_KEY`, `MAILJET_SECRET_KEY`, `CONTACT_TO_EMAIL` (default `codalam@yahoo.co.in`), `CONTACT_FROM_EMAIL` (default `enquiry@fotolaminate.com`), `CONTACT_FROM_NAME` (default `Foto Laminate Website`).
- Email subject: `New enquiry: <subject> — <name>`; Reply-To = visitor email; HTML values escaped.
- email_status ∈ `pending|sent|failed|not_configured`.
- Limits: name ≤100, phone ≤20 (7–15 digits after stripping non-digits except leading +), email ≤255 valid format, subject ≤150, machine_type ≤150, message ≤2000. Name, phone, email, subject required.
- Rate limit: 5 accepted submissions per IP per 10 min → 429.
- Honeypot field name `website`; non-empty → 200 `{ok:true}`, nothing saved, no email.
- Brand: "Foto Laminate". No dependency added.
- Admin endpoints use `requireAdmin` from `@server/lib/route-helpers`.

## Review Focus
- Mailjet down / 401 / timeout → enquiry still saved, status `failed` with error text, visitor still sees success (test in Task 2).
- HTML in message (`<script>`) → escaped in email HTML (test in Task 1).
- Keys not set (local dev) → saved with `not_configured`, no fetch call (test in Task 2).
- Message with line breaks → preserved in email (`<br>`) and in dashboard (`whitespace-pre-wrap`) (Task 1 test).
- DB down → 500 and visitor sees error toast with phone/WhatsApp fallback (test in Task 2).

---

### Task 1: Validation, email builder, Mailjet client

**Files:**
- Create: `src/lib/enquiries.ts`, `src/lib/enquiries.test.ts`, `server/lib/mailjet.ts`, `src/lib/mailjet.test.ts` (tests live under src per vitest include)

**Interfaces:**
- Produces:
  - `type EnquiryInput = { name: string; phone: string; email: string; subject: string; machine_type: string | null; message: string | null; page_url: string | null }`
  - `type EnquiryRecord = EnquiryInput & { id: string; ip: string | null; user_agent: string | null; email_status: "pending"|"sent"|"failed"|"not_configured"; email_error: string | null; email_sent_at: string | null; is_read: boolean; created_at: string }`
  - `validateEnquiry(body: unknown): { ok: true; value: EnquiryInput } | { ok: false; error: string }` — trims, empty optional → null.
  - `buildEnquiryEmail(e: EnquiryInput & { created_at?: string }): { subject: string; text: string; html: string }`
  - `mailjetConfig(): { apiKey; secretKey; to; fromEmail; fromName } | null` (null when either key missing)
  - `sendEnquiryEmail(e, cfg): Promise<{ ok: true } | { ok: false; error: string }>` — POST v3.1/send with `Messages:[{From:{Email,Name},To:[{Email}],ReplyTo:{Email:e.email,Name:e.name},Subject,TextPart,HTMLPart,CustomID:"enquiry"}]`, 10 s AbortSignal timeout; non-2xx → `{ok:false, error:"Mailjet <status>: <first 300 chars of body>"}`; thrown → `{ok:false,error:message}`.

- [ ] Step 1: tests — `validateEnquiry` rejects missing name/phone/email/subject, bad email, phone "12ab", message 2001 chars; accepts valid and trims, blanks optional → null. `buildEnquiryEmail` subject equals `New enquiry: Price — Ravi`; html contains `&lt;script&gt;` not `<script>`; message "a\nb" → html contains `a<br>b`; text contains phone and email. `sendEnquiryEmail` with mocked `fetch`: sends basic auth header `Basic base64(key:secret)`, ReplyTo = visitor; 401 response → ok false with "Mailjet 401"; fetch rejection → ok false. `mailjetConfig` null without keys, defaults applied otherwise.
- [ ] Step 2: run `npx vitest run src/lib/enquiries.test.ts src/lib/mailjet.test.ts` → FAIL.
- [ ] Step 3: implement.
- [ ] Step 4: run → PASS.
- [ ] Step 5: commit `feat: enquiry validation, email builder and Mailjet client`.

### Task 2: Migration + POST /api/contact

**Files:**
- Create: `server/migrations/2026-11-28_enquiries.sql`, `src/app/api/contact/route.ts`, `src/app/api/contact/route.test.ts`, `server/lib/rate-limit.ts`
- Modify: `server/schema.sql` (append same table), `.env.example` if present (add the five env vars)

**Interfaces:**
- Consumes: Task 1.
- Produces: table `public.enquiries` (columns per spec, `email_status text not null default 'pending'`, `is_read boolean not null default false`, `created_at timestamptz not null default now()`, index on `created_at desc`); `rateLimit(key: string, max: number, windowMs: number): boolean` (true = allowed, in-memory Map, prunes); `deliverEnquiry(row: EnquiryRecord): Promise<EnquiryRecord>` exported from `server/lib/mailjet.ts` — sends (or marks `not_configured`), updates the row's email_status/email_error/email_sent_at, returns updated row (reused by resend in Task 3).

- [ ] Step 1: tests (mock `@server/lib/db` query and `fetch`): honeypot `website:"x"` → 200, no query; invalid body → 400; 6th POST from same `x-forwarded-for` → 429; valid + keys set + fetch 200 → 200 `{ok:true}`, insert then update with `sent`; fetch 500 → still 200, update with `failed`; no keys → update with `not_configured`, fetch not called; insert throws → 500.
- [ ] Step 2: run → FAIL.
- [ ] Step 3: implement migration, `rateLimit`, `deliverEnquiry`, route (`runtime = "nodejs"`, ip via `clientIp` from `@server/lib/admin-auth`, user-agent ≤300 chars). Rate-limit only counts valid, non-honeypot submissions.
- [ ] Step 4: run → PASS; apply migration locally: `psql fotolaminate -f server/migrations/2026-11-28_enquiries.sql`.
- [ ] Step 5: commit `feat: POST /api/contact saves enquiry and emails it via Mailjet`.

### Task 3: Admin enquiries API

**Files:**
- Create: `src/app/api/enquiries/route.ts` (GET list), `src/app/api/enquiries/[id]/route.ts` (PATCH `{is_read:boolean}`, DELETE), `src/app/api/enquiries/[id]/resend/route.ts` (POST), tests alongside.
- Modify: `src/lib/api.ts` — `api.enquiries.{ list(), setRead(id, is_read), remove(id), resend(id) }` via existing `apiFetch`.

- [ ] Step 1: tests: all four reject without admin token (401, no query); GET returns rows `order by created_at desc` limit 500; PATCH non-boolean → 400, unknown id → 404; DELETE unknown → 404; resend on missing → 404, on existing calls `deliverEnquiry` and returns updated row.
- [ ] Step 2: run → FAIL. Step 3: implement. Step 4: run → PASS.
- [ ] Step 5: commit `feat: admin enquiries API (list, read, delete, resend)`.

### Task 4: Contact form

**Files:** Modify `src/components/Contact.tsx`.

- [ ] Step 1: Remove the Google Apps Script fetch. Add required Subject input (after Email, maxLength 150), hidden honeypot `website` (off-screen, `tabIndex={-1}`, `autoComplete="off"`, `aria-hidden`), phone maxLength 20, message maxLength 2000. Submit → `fetch("/api/contact", {method:"POST", json body incl. page_url: location.href})`; while sending button disabled with "Sending…"; on 2xx success toast "Thank you! Your enquiry has been sent — we'll contact you shortly." + reset; 429 → "Too many enquiries from this connection. Please call +91 9873184816 or WhatsApp us."; other → server `error` (400) or "Sorry, we couldn't send your enquiry. Please call +91 9873184816 or WhatsApp us."
- [ ] Step 2: `npx tsc --noEmit -p .` clean for this file; manual: submit on http://localhost:8080/contact, row appears in DB.
- [ ] Step 3: commit `feat: contact form posts to /api/contact with Subject and real feedback`.

### Task 5: Dashboard → Enquiries

**Files:** Create `src/components/dashboard/EnquiryManager.tsx`; modify `src/screens/Dashboard.tsx` (section `{ id: "enquiries", label: "Enquiries", icon: Inbox }` after Dashboard), `src/components/dashboard/Overview.tsx` (stat "New enquiries" = unread count → `#/enquiries`).

- [ ] Step 1: List in existing admin-ui table style: columns Received (formatDate), Name + phone, Subject, Machine type, Email status badge (Sent green / Failed red / Not configured amber / Pending slate), unread rows bold with dot. Search (name/email/phone/subject), filter links All / Unread / Email failed with counts. Row click → `#/enquiries/<id>` detail: all fields, message `whitespace-pre-wrap`, buttons Call (`tel:`), Email (`mailto:` with `Re: <subject>`), WhatsApp (`https://wa.me/<digits, 91 prefix if 10 digits>`), Mark unread, Resend email (when not `sent`), Delete (useConfirm). Opening detail marks read.
- [ ] Step 2: verify in browser at http://localhost:8080/dashboard#/enquiries (login, open, mark, resend with no keys → not_configured, delete); screenshot.
- [ ] Step 3: `npm test` + `npm run build` pass; commit `feat: dashboard Enquiries section`.

### Task 6: Docs
- [ ] Update `PENDING.md` item 6 + deploy/README env vars; commit.
