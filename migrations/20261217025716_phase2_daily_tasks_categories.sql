
alter table public.daily_tasks
add column category text not null
default 'Uncategorized'
check (
  char_length(category) between 1 and 30
  and category = btrim(category)
);

create table public.task_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id)
    on delete cascade,
  name text not null check (
    char_length(name) between 1 and 30
    and name = btrim(name)
    and lower(name) not in (
      'personal',
      'school',
      'work',
      'health',
      'other',
      'uncategorized',
      '__new__'
    )
  ),
  created_at timestamptz not null default now()
);

create unique index task_categories_user_name_idx
on public.task_categories(user_id, lower(name));

alter table public.task_categories
enable row level security;

revoke all on public.task_categories
from public, anon, authenticated;

grant select, insert on public.task_categories
to authenticated;

create policy "Users can view their own categories"
on public.task_categories
for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own categories"
on public.task_categories
for insert
to authenticated
with check ((select auth.uid()) = user_id);

create index if not exists daily_tasks_user_id_idx
on public.daily_tasks(user_id);


-- adds an optional mood to each journal entry
alter table public.journal_entries
add column mood text
check (
  mood in (
    'Happy',
    'Excited',
    'Relaxed',
    'Neutral',
    'Tired',
    'Sad',
    'Stressed',
    'Anxious',
    'Angry'
  )
);

-- helps get the users journal entries in date order
create index if not exists journal_entries_user_date_idx
on public.journal_entries (user_id, date desc);
