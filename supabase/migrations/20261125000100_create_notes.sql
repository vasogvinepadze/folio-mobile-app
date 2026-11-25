begin;

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (title ~ '[^[:space:]]' and char_length(title) <= 120),
  body text not null default '' check (char_length(body) <= 20000),
  created_at timestamptz not null default now()
);

create index notes_owner_created_id_idx on public.notes (owner_id, created_at desc, id desc);

alter table public.notes enable row level security;
revoke all on table public.notes from public, anon, authenticated;
grant select on table public.notes to authenticated;
grant insert (id, title, body) on public.notes to authenticated;

create policy "Read own notes" on public.notes for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "Create own notes" on public.notes for insert to authenticated
  with check (owner_id = (select auth.uid()));

commit;
