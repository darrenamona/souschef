-- Lessons table
create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  created_at timestamp with time zone default now()
);

-- User progress table
create table if not exists user_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamp with time zone,
  xp int not null default 0,
  updated_at timestamp with time zone default now(),
  primary key (user_id, lesson_id)
);

-- Index for efficient completion queries
create index if not exists idx_user_progress_completed_at
on user_progress(user_id, completed_at)
where completed = true;

-- Enable Row Level Security
alter table lessons enable row level security;
alter table user_progress enable row level security;

-- Policies
create policy "Public can read lessons"
on lessons for select
using (true);

create policy "Users can view their own progress"
on user_progress for select
using (auth.uid() = user_id);

create policy "Users can insert their own progress"
on user_progress for insert
with check (auth.uid() = user_id);

create policy "Users can update their own progress"
on user_progress for update
using (auth.uid() = user_id);

-- Profiles table (public view of users)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  avatar_url text,
  is_elevated boolean not null default false,
  created_at timestamp with time zone default now()
);
alter table profiles enable row level security;
create policy "Public can read profiles" on profiles for select using (true);
create policy "Users can upsert own profile" on profiles for insert with check (auth.uid() = id);
-- Users can update their own profile, but is_elevated is protected by trigger below
create policy "Users can update own profile" on profiles for update 
using (auth.uid() = id)
with check (auth.uid() = id);

-- Function to prevent non-admin updates to is_elevated via direct table updates
-- This trigger prevents any direct UPDATE to is_elevated column
-- Updates must go through the admin_update_elevated_status() function below
create or replace function prevent_elevated_update()
returns trigger as $$
begin
  -- If is_elevated is being changed via direct UPDATE, prevent it
  -- Allow updates only if they come from the admin function (checked via session variable)
  if (OLD.is_elevated is distinct from NEW.is_elevated) then
    -- Check if this update is coming from the admin function
    if current_setting('app.allow_elevated_update', true) != 'true' then
      raise exception 'Direct updates to is_elevated are not allowed. Only administrators can update this field through the admin API.';
    end if;
  end if;
  return NEW;
end;
$$ language plpgsql;

-- Create trigger to enforce the restriction
create trigger prevent_elevated_update_trigger
  before update on profiles
  for each row
  execute function prevent_elevated_update();

-- Secure function for backend to update elevated status
-- This function sets a session variable to allow the trigger to pass
-- Only callable with service role key (which backend uses)
create or replace function admin_update_elevated_status(
  target_user_id uuid,
  new_elevated_status boolean
)
returns void as $$
begin
  -- Set session variable to allow trigger to pass
  perform set_config('app.allow_elevated_update', 'true', true);
  
  -- Update the is_elevated field (trigger will allow it due to session variable)
  update profiles
  set is_elevated = new_elevated_status
  where id = target_user_id;
  
  -- If profile doesn't exist, create it
  if not found then
    insert into profiles (id, is_elevated)
    values (target_user_id, new_elevated_status)
    on conflict (id) do update
    set is_elevated = new_elevated_status;
  end if;
  
  -- Reset session variable
  perform set_config('app.allow_elevated_update', 'false', true);
end;
$$ language plpgsql security definer;

-- Friends table
create table if not exists friends (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending', -- pending | accepted | blocked
  created_at timestamp with time zone default now(),
  primary key (user_id, friend_id)
);
alter table friends enable row level security;
create policy "Users can view their friendships" on friends for select using (auth.uid() = user_id or auth.uid() = friend_id);
create policy "Users can request friendship" on friends for insert with check (auth.uid() = user_id);
create policy "Users can update own friendship" on friends for update using (auth.uid() = user_id or auth.uid() = friend_id);

-- Messages table
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  created_at timestamp with time zone default now()
);
alter table messages enable row level security;
create policy "Users can read own conversations" on messages for select using (
  auth.uid() = sender_id or auth.uid() = recipient_id
);
create policy "Users can send messages" on messages for insert with check (
  auth.uid() = sender_id
);

-- Utility: check if an email exists in auth.users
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

-- Pending email changes (persist banner across sessions)
create table if not exists pending_email_changes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pending_email text not null,
  created_at timestamp with time zone default now()
);
alter table pending_email_changes enable row level security;
create policy "User can view own pending email" on pending_email_changes for select using (auth.uid() = user_id);
create policy "User can upsert own pending email" on pending_email_changes for insert with check (auth.uid() = user_id);
create policy "User can update own pending email" on pending_email_changes for update using (auth.uid() = user_id);
create policy "User can delete own pending email" on pending_email_changes for delete using (auth.uid() = user_id);

-- Username hardening: case-insensitive uniqueness + validation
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

alter table public.profiles
  add constraint if not exists profiles_username_trimmed check (username is null or username = btrim(username));

alter table public.profiles
  add constraint if not exists profiles_username_length check (username is null or length(username) between 3 and 30);

alter table public.profiles
  add constraint if not exists profiles_username_chars check (username is null or username ~ '^[A-Za-z0-9_]+$');

-- Presentation feedback (secure submission via RPC)
create table if not exists presentation_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  progress_text text check (char_length(progress_text) <= 500),
  clarity_text text check (char_length(clarity_text) <= 500),
  question_text text check (char_length(question_text) <= 500),
  strengths_text text check (char_length(strengths_text) <= 500),
  challenges_text text check (char_length(challenges_text) <= 500),
  q_progress_on_track smallint not null check (q_progress_on_track between 1 and 5),
  q_explained_clearly smallint not null check (q_explained_clearly between 1 and 5),
  q_understanding_challenges smallint not null check (q_understanding_challenges between 1 and 5),
  q_will_meet_goals smallint not null check (q_will_meet_goals between 1 and 5),
  q_earn_50_xp smallint not null check (q_earn_50_xp between 1 and 5),
  created_at timestamptz not null default now()
);

alter table presentation_feedback enable row level security;
drop policy if exists pf_insert_own on presentation_feedback;
create policy pf_insert_own on presentation_feedback
for insert to public
with check (user_id = auth.uid());

create or replace function submit_presentation_feedback(
  passcode text,
  progress_text text,
  clarity_text text,
  question_text text,
  strengths_text text,
  challenges_text text,
  q_progress_on_track smallint,
  q_explained_clearly smallint,
  q_understanding_challenges smallint,
  q_will_meet_goals smallint,
  q_earn_50_xp smallint
) returns json as $$
declare
  uid uuid;
  elevated boolean := false;
  submissions_today int := 0;
begin
  uid := auth.uid();
  if uid is null then
    return json_build_object('success', false, 'error', 'not_authenticated');
  end if;
  if passcode is null or lower(trim(passcode)) <> 'professorsherriff' then
    return json_build_object('success', false, 'error', 'invalid_passcode');
  end if;

  progress_text := coalesce(progress_text, '');
  clarity_text := coalesce(clarity_text, '');
  question_text := coalesce(question_text, '');
  strengths_text := coalesce(strengths_text, '');
  challenges_text := coalesce(challenges_text, '');

  if char_length(progress_text) > 500 or char_length(clarity_text) > 500 or
     char_length(question_text) > 500 or char_length(strengths_text) > 500 or
     char_length(challenges_text) > 500 then
    return json_build_object('success', false, 'error', 'text_too_long');
  end if;

  if q_progress_on_track not between 1 and 5 or
     q_explained_clearly not between 1 and 5 or
     q_understanding_challenges not between 1 and 5 or
     q_will_meet_goals not between 1 and 5 or
     q_earn_50_xp not between 1 and 5 then
    return json_build_object('success', false, 'error', 'invalid_scale');
  end if;

  -- Daily submission cap: 4 per day unless elevated
  select coalesce(is_elevated, false) into elevated from profiles where id = uid;
  if not elevated then
    select count(*) into submissions_today
    from presentation_feedback
    where user_id = uid
      and created_at >= date_trunc('day', now())
      and created_at < date_trunc('day', now()) + interval '1 day';
    if submissions_today >= 4 then
      return json_build_object('success', false, 'error', 'daily_limit');
    end if;
  end if;

  insert into presentation_feedback (
    user_id,
    progress_text, clarity_text, question_text, strengths_text, challenges_text,
    q_progress_on_track, q_explained_clearly, q_understanding_challenges, q_will_meet_goals, q_earn_50_xp
  ) values (
    uid,
    progress_text, clarity_text, question_text, strengths_text, challenges_text,
    q_progress_on_track, q_explained_clearly, q_understanding_challenges, q_will_meet_goals, q_earn_50_xp
  );

  return json_build_object('success', true);
end;
$$ language plpgsql security definer set search_path = public;

grant execute on function submit_presentation_feedback(
  text, text, text, text, text, text,
  smallint, smallint, smallint, smallint, smallint
) to authenticated;

-- ============================================================================
-- LESSON COMPLETION AND RATING SYSTEM
-- ============================================================================

-- Lesson ratings table
create table if not exists lesson_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references lessons(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  rated_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique(user_id, lesson_id)
);

alter table lesson_ratings enable row level security;

create index if not exists idx_lesson_ratings_user on lesson_ratings(user_id);
create index if not exists idx_lesson_ratings_lesson on lesson_ratings(lesson_id);
create index if not exists idx_lesson_ratings_lesson_avg on lesson_ratings(lesson_id, rating);

-- RLS Policies for lesson_ratings
create policy "Users can view own ratings"
on lesson_ratings for select using (auth.uid() = user_id);

create policy "Authenticated users can view all ratings for aggregation"
on lesson_ratings for select using (auth.role() = 'authenticated');

create policy "Users can insert own ratings"
on lesson_ratings for insert with check (
  auth.uid() = user_id
  and exists (
    select 1 from user_progress up
    where up.user_id = auth.uid()
      and up.lesson_id = lesson_ratings.lesson_id
      and up.completed = true
  )
);

create policy "Users can update own ratings"
on lesson_ratings for update
using (
  auth.uid() = user_id
  and exists (
    select 1 from user_progress up
    where up.user_id = auth.uid()
      and up.lesson_id = lesson_ratings.lesson_id
      and up.completed = true
  )
)
with check (auth.uid() = user_id);

create policy "Users can delete own ratings"
on lesson_ratings for delete using (auth.uid() = user_id);

-- Complete lesson function
create or replace function complete_lesson(p_lesson_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_already_completed boolean;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    return json_build_object('success', false, 'error', 'not_authenticated');
  end if;

  select completed into v_already_completed
  from user_progress
  where user_id = v_user_id and lesson_id = p_lesson_id;

  if v_already_completed then
    return json_build_object('success', true, 'already_completed', true);
  end if;

  insert into user_progress (user_id, lesson_id, completed, completed_at, xp)
  values (v_user_id, p_lesson_id, true, now(), 50)
  on conflict (user_id, lesson_id)
  do update set
    completed = true,
    completed_at = now(),
    xp = coalesce(user_progress.xp, 0) + 50,
    updated_at = now();

  return json_build_object('success', true, 'already_completed', false);
end;
$$;

grant execute on function complete_lesson(uuid) to authenticated;

-- Rate lesson function
create or replace function rate_lesson(p_lesson_id uuid, p_rating smallint)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_is_completed boolean;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    return json_build_object('success', false, 'error', 'not_authenticated');
  end if;

  if p_rating < 1 or p_rating > 5 then
    return json_build_object('success', false, 'error', 'invalid_rating');
  end if;

  select completed into v_is_completed
  from user_progress
  where user_id = v_user_id and lesson_id = p_lesson_id;

  if not coalesce(v_is_completed, false) then
    return json_build_object('success', false, 'error', 'lesson_not_completed');
  end if;

  insert into lesson_ratings (user_id, lesson_id, rating, rated_at)
  values (v_user_id, p_lesson_id, p_rating, now())
  on conflict (user_id, lesson_id)
  do update set
    rating = p_rating,
    rated_at = now(),
    updated_at = now();

  return json_build_object('success', true);
end;
$$;

grant execute on function rate_lesson(uuid, smallint) to authenticated;

-- Get average rating for a lesson
create or replace function get_lesson_avg_rating(p_lesson_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_avg numeric;
  v_count bigint;
begin
  select round(avg(rating)::numeric, 2), count(*)
  into v_avg, v_count
  from lesson_ratings
  where lesson_id = p_lesson_id;

  return json_build_object('average', coalesce(v_avg, 0), 'count', coalesce(v_count, 0));
end;
$$;

grant execute on function get_lesson_avg_rating(uuid) to anon, authenticated;

-- Get user's rating for a lesson
create or replace function get_user_lesson_rating(p_lesson_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_rating smallint;
  v_rated_at timestamptz;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    return json_build_object('rating', null, 'rated_at', null);
  end if;

  select rating, rated_at
  into v_rating, v_rated_at
  from lesson_ratings
  where user_id = v_user_id and lesson_id = p_lesson_id;

  return json_build_object('rating', v_rating, 'rated_at', v_rated_at);
end;
$$;

grant execute on function get_user_lesson_rating(uuid) to authenticated;

-- Get completed lessons for a user
create or replace function get_user_completed_lessons(p_user_id uuid default null)
returns table (
  lesson_id uuid,
  lesson_title text,
  lesson_description text,
  completed_at timestamptz,
  xp int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
begin
  v_user_id := coalesce(p_user_id, auth.uid());
  if v_user_id is null then
    return;
  end if;

  return query
  select
    l.id as lesson_id,
    l.title as lesson_title,
    l.description as lesson_description,
    up.completed_at,
    up.xp
  from user_progress up
  join lessons l on l.id = up.lesson_id
  where up.user_id = v_user_id
    and up.completed = true
  order by up.completed_at desc nulls last;
end;
$$;

grant execute on function get_user_completed_lessons(uuid) to authenticated;

-- Trigger for updated_at on lesson_ratings
create or replace function update_lesson_ratings_timestamp()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_lesson_ratings_updated_at
  before update on lesson_ratings
  for each row
  execute function update_lesson_ratings_timestamp();
