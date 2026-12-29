-- ============================================================
-- Admin-Zugriff: E-Mail-Adressen mit Admin-Recht
-- ============================================================

create table if not exists public.admins (
  email      text primary key,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- Keine Policies: nur der Service-Role (Supabase Edge Functions) darf lesen.
-- Anonyme und normale User haben keinen Zugriff auf diese Tabelle.

grant select on public.admins to service_role;

-- Die Edge Function vergleicht klein geschrieben.
update public.admins set email = lower(email) where email <> lower(email);
do $$
begin
  alter table public.admins add constraint admins_email_lower check (email = lower(email));
exception
  when duplicate_object then null;
end $$;
