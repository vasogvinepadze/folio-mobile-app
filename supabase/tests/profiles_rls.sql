-- For a disposable development database after applying the profiles migration.
-- Run the whole batch together. All users and profiles here are new fixtures.
begin;

do $verify$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
begin
  insert into auth.users (id) values (a), (b);

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', b::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  if auth.uid() is distinct from b or not row_security_active('public.profiles'::regclass) then
    raise exception 'Expected authenticated B with active RLS';
  end if;
  insert into public.profiles (display_name) values ('ნინო');

  perform set_config('request.jwt.claim.sub', a::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  if auth.uid() is distinct from a then raise exception 'Expected authenticated A'; end if;
  if exists (select from public.profiles where user_id = b) then raise exception 'Cross-account read'; end if;
  update public.profiles set display_name = 'Changed' where user_id = b;
  if found then raise exception 'Cross-account update'; end if;

  begin
    insert into public.profiles (user_id, display_name) values (b, 'Forged');
    raise exception 'Explicit owner insert was allowed';
  exception when insufficient_privilege then null;
  end;

  insert into public.profiles (display_name) values ('თამარ');
  update public.profiles set display_name = 'თამარ ბერიძე' where user_id = a;
  if not found then raise exception 'Owner update was denied'; end if;
  if not exists (select from public.profiles where user_id = a and display_name = 'თამარ ბერიძე') then
    raise exception 'Owner cannot read updated Georgian display name';
  end if;

  begin
    update public.profiles set user_id = b where user_id = a;
    raise exception 'Ownership transfer was allowed';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.profiles (display_name) values ('Duplicate');
    raise exception 'Duplicate profile was allowed';
  exception when unique_violation then null;
  end;
  begin
    update public.profiles set display_name = repeat('ა', 81) where user_id = a;
    raise exception 'Oversized name was allowed';
  exception when check_violation then null;
  end;
  if has_table_privilege(current_user, 'public.profiles', 'DELETE') then
    raise exception 'Unexpected authenticated delete privilege';
  end if;

  set local role anon;
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  if current_user <> 'anon' or auth.uid() is not null then raise exception 'Expected signed-out role'; end if;
  if has_any_column_privilege(current_user, 'public.profiles', 'SELECT')
    or has_any_column_privilege(current_user, 'public.profiles', 'INSERT')
    or has_any_column_privilege(current_user, 'public.profiles', 'UPDATE')
    or has_table_privilege(current_user, 'public.profiles', 'DELETE') then
    raise exception 'Unexpected anonymous privileges';
  end if;
  begin
    perform display_name from public.profiles where user_id = b;
    raise exception 'Anonymous SELECT was allowed';
  exception when insufficient_privilege then null;
  end;
end;
$verify$;

rollback;
