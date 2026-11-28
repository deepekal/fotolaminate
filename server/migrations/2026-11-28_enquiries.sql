-- Contact-form enquiries (saved before the Mailjet email is sent). Run once on the live DB,
-- then: alter table public.enquiries owner to fotolaminate;
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text not null,
  subject text not null,
  machine_type text,
  message text,
  page_url text,
  ip text,
  user_agent text,
  email_status text not null default 'pending',
  email_error text,
  email_sent_at timestamptz,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
