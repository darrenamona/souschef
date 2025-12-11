-- Update profile fields under security definer to avoid client-side RLS edge cases

create or replace function public.update_profile(avatar_url_in text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  cleaned text;
begin
  cleaned := nullif(btrim(avatar_url_in), '');
  begin
    update public.profiles
      set avatar_url = cleaned
      where id = auth.uid();
    if not found then
      insert into public.profiles (id, avatar_url)
      values (auth.uid(), cleaned);
    end if;
    return jsonb_build_object('success', true);
  exception
    when others then
      return jsonb_build_object('success', false, 'error', 'server');
  end;
end;
$$;

grant execute on function public.update_profile(text) to anon, authenticated;

