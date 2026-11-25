begin;

create table public.profiles (
  user_id uuid primary key
    default auth.uid()
    references auth.users (id) on delete cascade,

  display_name text not null,

  constraint profiles_display_name_valid check (
    char_length(display_name) between 1 and 80
    and display_name !~ '^[[:space:]]|[[:space:]]$'
    and display_name !~ '[[:cntrl:]]'
  )
);

alter table public.profiles enable row level security;

revoke all privileges on table public.profiles
  from public, anon, authenticated;

grant select on table public.profiles to authenticated;
grant insert (display_name) on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;

create policy "Read own profile"
  on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Create own profile"
  on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Update own profile"
  on public.profiles for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

commit;
