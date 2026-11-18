create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  source text not null,
  requirements jsonb not null check (jsonb_typeof(requirements) = 'object'),
  notification_sent boolean not null default false
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);

alter table public.leads enable row level security;

revoke all on table public.leads from public, anon, authenticated;
grant select, insert on table public.leads to service_role;
grant update (notification_sent) on table public.leads to service_role;
