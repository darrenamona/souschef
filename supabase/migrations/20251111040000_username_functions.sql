-- Safe username helpers: availability check and atomic update

-- Drop redundant case-sensitive unique constraint if present
alter table public.profiles drop constraint if exists profiles_username_key;

-- Function: username_available(name text) -> boolean
create or replace function public.username_available(name text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (
    select 1 from public.profiles p
    where lower(p.username) = lower(btrim(name))
      and p.id <> auth.uid()
  );
$$;

grant execute on function public.username_available(text) to anon, authenticated;

-- Function: update_username(new_name text) -> jsonb { success, error? }
create or replace function public.update_username(new_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  trimmed text;
begin
  trimmed := btrim(new_name);
  if trimmed is null or length(trimmed) < 3 or length(trimmed) > 30 then
    return jsonb_build_object('success', false, 'error', 'invalid_length');
  end if;
  if trimmed !~ '^[A-Za-z0-9_]+$' then
    return jsonb_build_object('success', false, 'error', 'invalid_chars');
  end if;

  begin
    update public.profiles
      set username = trimmed
      where id = auth.uid();
    if not found then
      -- Create row if missing
      insert into public.profiles (id, username)
      values (auth.uid(), trimmed);
    end if;
    return jsonb_build_object('success', true);
  exception
    when unique_violation then
      return jsonb_build_object('success', false, 'error', 'taken');
    when others then
      return jsonb_build_object('success', false, 'error', 'server');
  end;
end;
$$;

grant execute on function public.update_username(text) to anon, authenticated;

