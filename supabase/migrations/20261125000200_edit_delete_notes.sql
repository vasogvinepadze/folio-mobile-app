begin;

alter table public.notes add column updated_at timestamptz;
update public.notes set updated_at = created_at;
alter table public.notes
  alter column updated_at set default now(),
  alter column updated_at set not null;

create index notes_owner_updated_id_idx
  on public.notes (owner_id, updated_at desc, id desc);

create function public.stamp_note_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;

create trigger stamp_note_update
  before update on public.notes
  for each row execute function public.stamp_note_update();

revoke all on function public.stamp_note_update() from public, anon, authenticated;

grant update (title, body) on public.notes to authenticated;
grant delete on public.notes to authenticated;

create policy "Update own notes" on public.notes for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Delete own notes" on public.notes for delete to authenticated
  using (owner_id = (select auth.uid()));

commit;
