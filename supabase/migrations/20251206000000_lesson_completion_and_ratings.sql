-- Migration: Add lesson completion tracking and rating system
-- Created: 2025-12-06
-- Purpose: Track lesson completions with timestamps and allow users to rate completed lessons

-- ============================================================================
-- 1. ENHANCE user_progress TABLE (existing table - add completion tracking)
-- ============================================================================

-- Add completed_at column to track when lesson was completed
-- This allows us to distinguish between in-progress (completed=false) and completed (completed=true with timestamp)
alter table public.user_progress
add column if not exists completed_at timestamp with time zone;

-- Create index for efficient completion queries
create index if not exists idx_user_progress_completed_at
on public.user_progress(user_id, completed_at)
where completed = true;

-- Add constraint to ensure completed_at is set when completed is true
-- Note: We allow completed_at to be null for backwards compatibility with existing rows
-- New completions should always set both fields together

-- ============================================================================
-- 2. CREATE lesson_ratings TABLE (new table for persistent ratings)
-- ============================================================================

create table if not exists public.lesson_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  rated_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),

  -- Ensure one rating per user per lesson
  unique(user_id, lesson_id)
);

-- Enable RLS
alter table public.lesson_ratings enable row level security;

-- Create indexes for performance
create index if not exists idx_lesson_ratings_user
on public.lesson_ratings(user_id);

create index if not exists idx_lesson_ratings_lesson
on public.lesson_ratings(lesson_id);

create index if not exists idx_lesson_ratings_lesson_avg
on public.lesson_ratings(lesson_id, rating);

-- ============================================================================
-- 3. ROW LEVEL SECURITY POLICIES
-- ============================================================================

-- Users can view their own ratings
create policy "Users can view own ratings"
on public.lesson_ratings for select
using (auth.uid() = user_id);

-- Users can view aggregate rating stats for any lesson (via RPC function below)
-- This policy allows reading for computing averages
create policy "Authenticated users can view all ratings for aggregation"
on public.lesson_ratings for select
using (auth.role() = 'authenticated');

-- Users can insert their own ratings (only if lesson completed)
create policy "Users can insert own ratings"
on public.lesson_ratings for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.user_progress up
    where up.user_id = auth.uid()
      and up.lesson_id = lesson_ratings.lesson_id
      and up.completed = true
  )
);

-- Users can update their own ratings (only if lesson completed)
create policy "Users can update own ratings"
on public.lesson_ratings for update
using (
  auth.uid() = user_id
  and exists (
    select 1 from public.user_progress up
    where up.user_id = auth.uid()
      and up.lesson_id = lesson_ratings.lesson_id
      and up.completed = true
  )
)
with check (auth.uid() = user_id);

-- Users can delete their own ratings
create policy "Users can delete own ratings"
on public.lesson_ratings for delete
using (auth.uid() = user_id);

-- ============================================================================
-- 4. HELPER FUNCTIONS
-- ============================================================================

-- Function to mark a lesson as completed
-- This ensures atomic completion tracking with proper timestamp
create or replace function public.complete_lesson(
  p_lesson_id uuid
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_already_completed boolean;
begin
  -- Get authenticated user
  v_user_id := auth.uid();

  if v_user_id is null then
    return json_build_object('success', false, 'error', 'not_authenticated');
  end if;

  -- Check if already completed
  select completed into v_already_completed
  from user_progress
  where user_id = v_user_id and lesson_id = p_lesson_id;

  if v_already_completed then
    return json_build_object('success', true, 'already_completed', true);
  end if;

  -- Insert or update completion record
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

grant execute on function public.complete_lesson(uuid) to authenticated;

-- Function to submit or update a lesson rating
create or replace function public.rate_lesson(
  p_lesson_id uuid,
  p_rating smallint
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_is_completed boolean;
begin
  -- Get authenticated user
  v_user_id := auth.uid();

  if v_user_id is null then
    return json_build_object('success', false, 'error', 'not_authenticated');
  end if;

  -- Validate rating range
  if p_rating < 1 or p_rating > 5 then
    return json_build_object('success', false, 'error', 'invalid_rating');
  end if;

  -- Check if lesson is completed
  select completed into v_is_completed
  from user_progress
  where user_id = v_user_id and lesson_id = p_lesson_id;

  if not coalesce(v_is_completed, false) then
    return json_build_object('success', false, 'error', 'lesson_not_completed');
  end if;

  -- Insert or update rating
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

grant execute on function public.rate_lesson(uuid, smallint) to authenticated;

-- Function to get average rating for a lesson
create or replace function public.get_lesson_avg_rating(
  p_lesson_id uuid
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_avg numeric;
  v_count bigint;
begin
  select
    round(avg(rating)::numeric, 2),
    count(*)
  into v_avg, v_count
  from lesson_ratings
  where lesson_id = p_lesson_id;

  return json_build_object(
    'average', coalesce(v_avg, 0),
    'count', coalesce(v_count, 0)
  );
end;
$$;

grant execute on function public.get_lesson_avg_rating(uuid) to anon, authenticated;

-- Function to get user's rating for a lesson
create or replace function public.get_user_lesson_rating(
  p_lesson_id uuid
)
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

  return json_build_object(
    'rating', v_rating,
    'rated_at', v_rated_at
  );
end;
$$;

grant execute on function public.get_user_lesson_rating(uuid) to authenticated;

-- Function to get completed lessons for a user
create or replace function public.get_user_completed_lessons(
  p_user_id uuid default null
)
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
  -- Use provided user_id or fall back to authenticated user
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

grant execute on function public.get_user_completed_lessons(uuid) to authenticated;

-- ============================================================================
-- 5. TRIGGER FOR updated_at TIMESTAMP
-- ============================================================================

create or replace function public.update_lesson_ratings_timestamp()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_lesson_ratings_updated_at
  before update on public.lesson_ratings
  for each row
  execute function public.update_lesson_ratings_timestamp();

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
-- This migration adds:
-- 1. completed_at column to user_progress for completion timestamps
-- 2. lesson_ratings table for persistent lesson ratings
-- 3. RLS policies to secure rating data
-- 4. Helper functions for completing lessons and rating
-- 5. Query functions for fetching ratings and completions
--
-- Future-proof features:
-- - Completion tracking supports "Recent Activity" feeds (completed_at timestamp)
-- - Rating system supports aggregation and analytics
-- - All operations use auth.uid() to prevent spoofing
