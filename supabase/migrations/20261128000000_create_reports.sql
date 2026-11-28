create table public.reports (
  id uuid primary key default gen_random_uuid(),
  stop_index smallint not null check (stop_index between 0 and 3),
  level text not null check (level in ('available', 'busy', 'full')),
  created_at timestamptz not null default now()
);

create index reports_created_at_id_idx on public.reports (created_at desc, id desc);

alter table public.reports enable row level security;
revoke all privileges on table public.reports from public, anon, authenticated;
grant select, insert (stop_index, level) on table public.reports to anon;

create policy read_public_reports on public.reports
  for select to anon using (true);
create policy submit_public_reports on public.reports
  for insert to anon with check (true);

alter publication supabase_realtime add table public.reports;
