-- One private study plan per authenticated Supabase user.
create table if not exists public.student_study_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  study_plan jsonb not null default '{"courses":[],"classes":[],"assignments":[],"exams":[],"scores":[],"quizResults":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.student_study_plans enable row level security;

grant select, insert, update on public.student_study_plans to authenticated;

drop policy if exists "Students can read their own study plan" on public.student_study_plans;
create policy "Students can read their own study plan"
  on public.student_study_plans for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can create their own study plan" on public.student_study_plans;
create policy "Students can create their own study plan"
  on public.student_study_plans for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can update their own study plan" on public.student_study_plans;
create policy "Students can update their own study plan"
  on public.student_study_plans for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
