-- Run in the Supabase SQL editor for the project used by CodeToon Auth.
begin;

create table if not exists public.learning_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lesson_key text not null,
  completed boolean not null default false,
  best_score smallint not null default 0,
  attempts integer not null default 0,
  last_score smallint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_key)
);
comment on column public.learning_progress.lesson_key is 'Existing CodeToon courseId/lessonId key.';
create index if not exists learning_progress_user_id_idx on public.learning_progress (user_id);

create table if not exists public.learning_last_opened (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  lesson_key text not null,
  updated_at timestamptz not null default now()
);

alter table public.learning_progress enable row level security;
alter table public.learning_last_opened enable row level security;

-- USING protects reads, updates and deletes. WITH CHECK protects inserts and updates.
drop policy if exists own_learning_progress on public.learning_progress;
create policy own_learning_progress on public.learning_progress for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists own_last_opened on public.learning_last_opened;
create policy own_last_opened on public.learning_last_opened for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.learning_progress, public.learning_last_opened to authenticated;

-- Two devices can pull the same snapshot before either writes. Merge again
-- under the row lock acquired by the upsert, keeping the newest activity time.
create or replace function public.merge_learning_progress_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.completed := old.completed or new.completed;
  new.best_score := greatest(old.best_score, new.best_score);
  new.attempts := greatest(old.attempts, new.attempts);
  if old.updated_at > new.updated_at then
    new.last_score := old.last_score;
    new.updated_at := old.updated_at;
  end if;
  return new;
end;
$$;
drop trigger if exists merge_learning_progress on public.learning_progress;
create trigger merge_learning_progress before update on public.learning_progress
for each row execute function public.merge_learning_progress_update();

create or replace function public.merge_last_opened_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.updated_at > new.updated_at then
    new.lesson_key := old.lesson_key;
    new.updated_at := old.updated_at;
  end if;
  return new;
end;
$$;
drop trigger if exists merge_last_opened on public.learning_last_opened;
create trigger merge_last_opened before update on public.learning_last_opened
for each row execute function public.merge_last_opened_update();
commit;
