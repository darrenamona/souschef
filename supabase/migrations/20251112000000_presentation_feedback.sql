-- Presentation feedback table and secure RPC for submission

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

-- Basic RLS: direct inserts must be by the owner
drop policy if exists pf_insert_own on presentation_feedback;
create policy pf_insert_own on presentation_feedback
for insert to public
with check (user_id = auth.uid());

-- Secure RPC to validate passcode and lengths server-side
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
  ok boolean := true;
  msg text := null;
  elevated boolean := false;
  submissions_today int := 0;
begin
  uid := auth.uid();
  if uid is null then
    return json_build_object('success', false, 'error', 'not_authenticated');
  end if;

  -- Hardcoded passcode for demo; rotate/remove in production
  if passcode is null or lower(trim(passcode)) <> 'professorsherriff' then
    return json_build_object('success', false, 'error', 'invalid_passcode');
  end if;

  -- Sanitize nulls
  progress_text := coalesce(progress_text, '');
  clarity_text := coalesce(clarity_text, '');
  question_text := coalesce(question_text, '');
  strengths_text := coalesce(strengths_text, '');
  challenges_text := coalesce(challenges_text, '');

  -- Enforce limits
  if char_length(progress_text) > 500 or char_length(clarity_text) > 500 or
     char_length(question_text) > 500 or char_length(strengths_text) > 500 or
     char_length(challenges_text) > 500 then
    return json_build_object('success', false, 'error', 'text_too_long');
  end if;

  -- Enforce scale values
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
