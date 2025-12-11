-- Username hardening: case-insensitive uniqueness + validation

-- Case-insensitive unique index (safe creation)
do $$ begin
  if not exists (
    select 1 from pg_indexes
    where schemaname = 'public'
      and indexname = 'profiles_username_lower_key'
  ) then
    execute 'create unique index profiles_username_lower_key
             on public.profiles (lower(username))
             where username is not null';
  end if;
end $$;

-- Trim constraint (if missing)
do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_username_trimmed'
  ) then
    alter table public.profiles
      add constraint profiles_username_trimmed
      check (username is null or username = btrim(username));
  end if;
end $$;

-- Length constraint (if missing)
do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_username_length'
  ) then
    alter table public.profiles
      add constraint profiles_username_length
      check (username is null or length(username) between 3 and 30);
  end if;
end $$;

-- Character constraint (if missing)
do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_username_chars'
  ) then
    alter table public.profiles
      add constraint profiles_username_chars
      check (username is null or username ~ '^[A-Za-z0-9_]+$');
  end if;
end $$;