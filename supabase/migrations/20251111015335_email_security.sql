-- Email existence check (confirm-time)
create or replace function public.email_exists(email_text text)
returns boolean
language sql
security definer
set search_path = public
as $$
select exists (
  select 1 from auth.users u
  where lower(u.email) = lower(email_text)
);
$$;

grant execute on function public.email_exists(text) to anon, authenticated;

-- Persist pending email changes (banner across sessions)
create table if not exists public.pending_email_changes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pending_email text not null,
  created_at timestamp with time zone default now()
);

alter table public.pending_email_changes enable row level security;

create policy "User can view own pending email"
on public.pending_email_changes for select
using (auth.uid() = user_id);

create policy "User can upsert own pending email"
on public.pending_email_changes for insert
with check (auth.uid() = user_id);

create policy "User can update own pending email"
on public.pending_email_changes for update
using (auth.uid() = user_id);

create policy "User can delete own pending email"
on public.pending_email_changes for delete
using (auth.uid() = user_id);