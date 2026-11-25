-- Run in a disposable development Supabase database after applying both migrations.
-- Assertions raise errors. Successful runs roll back both test users and their notes.
begin;

select set_config('folio.test_a', gen_random_uuid()::text, true);
select set_config('folio.test_b', gen_random_uuid()::text, true);
select set_config('folio.note_a', gen_random_uuid()::text, true);
insert into auth.users (id) values
  (current_setting('folio.test_a')::uuid), (current_setting('folio.test_b')::uuid);

set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('folio.test_a'), true);
insert into public.notes (id, title, body)
  values (current_setting('folio.note_a')::uuid, 'Owner test', 'Saved text');

do $$
begin
  if not exists (select from public.notes where id = current_setting('folio.note_a')::uuid
                   and owner_id = auth.uid() and body = 'Saved text') then
    raise exception 'Owner cannot reopen the saved note';
  end if;
  begin
    insert into public.notes (title) values ('   ');
    raise exception 'Blank title was accepted';
  exception when check_violation then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', current_setting('folio.test_b'), true);
do $$
begin
  if exists (select from public.notes where id = current_setting('folio.note_a')::uuid) then
    raise exception 'Account B can read account A data';
  end if;
  begin
    insert into public.notes (owner_id, title) values (current_setting('folio.test_a')::uuid, 'Spoofed');
    raise exception 'Account B can assign another owner';
  exception when insufficient_privilege then null;
  end;
  update public.notes set title = 'Other account' where id = current_setting('folio.note_a')::uuid;
  if found then raise exception 'Account B can edit account A data'; end if;
  delete from public.notes where id = current_setting('folio.note_a')::uuid;
  if found then raise exception 'Account B can delete account A data'; end if;
end $$;

select set_config('request.jwt.claim.sub', current_setting('folio.test_a'), true);
do $$
declare
  original_stamp timestamptz;
  new_stamp timestamptz;
begin
  select updated_at into strict original_stamp from public.notes where id = current_setting('folio.note_a')::uuid;
  update public.notes set title = 'Edited', body = 'Updated text'
    where id = current_setting('folio.note_a')::uuid returning updated_at into strict new_stamp;
  if new_stamp <= original_stamp then raise exception 'Edit did not advance timestamp'; end if;
  begin
    update public.notes set owner_id = current_setting('folio.test_b')::uuid
      where id = current_setting('folio.note_a')::uuid;
    raise exception 'Owner could transfer a note';
  exception when insufficient_privilege then null;
  end;
  if has_column_privilege(current_user, 'public.notes', 'updated_at', 'UPDATE') then
    raise exception 'Client can overwrite the revision timestamp';
  end if;
  delete from public.notes where id = current_setting('folio.note_a')::uuid;
  if not found then raise exception 'Owner cannot delete own note'; end if;
end $$;

set local role anon;
do $$
begin
  if has_any_column_privilege(current_user, 'public.notes', 'SELECT')
      or has_any_column_privilege(current_user, 'public.notes', 'INSERT')
      or has_any_column_privilege(current_user, 'public.notes', 'UPDATE')
      or has_table_privilege(current_user, 'public.notes', 'DELETE') then
    raise exception 'Anonymous notes access is enabled';
  end if;
end $$;

rollback;
