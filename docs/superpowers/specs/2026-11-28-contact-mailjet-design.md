# Contact form → Mailjet email + saved enquiries — design

Date: 28 Nov 2026 · Status: approved by Deepak in conversation (email + saved copy + dashboard list)

## Why
Owner change list item 6: every enquiry from www.fotolaminate.com must reach the owner's inbox, with a real
"submitted" confirmation and a Subject field. Today the form posts blind (`mode: "no-cors"`) to an unknown
Google Apps Script and always says "Thank you!", even when nothing is delivered. The owner has a Mailjet account.

## Goals
- Contact form (Contact page + Home section, same component) posts to our own `POST /api/contact`.
- Fields: Name*, Phone*, Email*, Subject* (new), Machine Type (optional), Message.
- Each enquiry is **saved in the DB first**, then emailed via Mailjet to the owner. Visitor sees success once saved.
- Dashboard → **Enquiries**: list (newest first, unread highlighted, email-status badge, search, filter
  All / Unread / Email failed), detail view (full message, tap-to-call / mailto / WhatsApp), mark read/unread,
  delete, and "Resend email" for failed ones. Overview shows the count of new enquiries.

## Non-goals
- No auto-reply email to the customer (can come later).
- No new form on product / All Products pages (they have WhatsApp/Call/Contact buttons; doc says "if available").
- No Mailjet SDK — one `fetch` to Mailjet Send API v3.1.

## Anti-goals
- An enquiry must never be lost silently: if the email fails, it is still saved and shown as "Email failed".
- Mailjet keys never in git or the browser — server `.env` only.

## Decisions (my calls, from the conversation)
- **Email:** From `Foto Laminate Website <enquiry@fotolaminate.com>` (no mailbox needed), Reply-To = visitor,
  To = `codalam@yahoo.co.in`, Subject `New enquiry: <subject> — <name>`; HTML + plain text, all values escaped.
- **Env:** `MAILJET_API_KEY`, `MAILJET_SECRET_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, `CONTACT_FROM_NAME`
  (sensible defaults for the last three). Without keys the enquiry is saved with status `not_configured`.
- **Table** `public.enquiries`: id uuid, name, phone, email, subject, machine_type, message, page_url, ip,
  user_agent, email_status (`pending|sent|failed|not_configured`), email_error, email_sent_at, is_read bool,
  created_at. Migration owned by role `fotolaminate` on live.
- **Spam:** hidden honeypot field (filled → pretend success, save nothing) + in-memory rate limit per IP
  (5 per 10 min → 429) + server-side length/format validation.
- **Google Apps Script** call is removed (it's the thing we're replacing; nobody on our side can see it).
- **Visitor feedback:** button shows "Sending…" and is disabled; success toast + form reset only on 2xx;
  error toast with phone/WhatsApp fallback otherwise.
- DNS (owner, at GoDaddy): Mailjet ownership TXT, SPF `v=spf1 include:spf.mailjet.com ~all`, DKIM
  `mailjet._domainkey`. Needed because the domain's DMARC is `p=quarantine` and there is no SPF today.

## Approaches considered
1. **Email + saved copy + dashboard list (chosen)** — nothing lost, owner can review leads; one table + one screen.
2. Email only — simplest, but a bounced/filtered email loses the lead (likely early on, new sending domain).
3. Keep the Google Script and add Mailjet alongside — two unknown paths, still blind; rejected.

## Left to the builder
Exact dashboard layout (follow the existing Categories/Products table style), test structure (vitest, mock
`@server/lib/db` and `fetch` like `src/app/api/categories/route.test.ts`).
