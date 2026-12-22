-- adds scheduling and recurrence fields to daily tasks

alter table public.daily_tasks

  add column scheduled_date date not null
    default ((now() at time zone 'America/Chicago')::date),

  add column recurrence_type text not null
    default 'none'
    check (
      recurrence_type in (
        'none',
        'daily',
        'weekdays',
        'weekly',
        'monthly',
        'custom'
      )
    ),

  add column recurrence_days smallint[] not null
    default '{}',

  add column recurrence_end date,

  add column is_active boolean not null
    default true,

  add constraint daily_tasks_owner_key
    unique (id, user_id),

  add constraint daily_tasks_recurrence_days_check
    check (
      array_position(recurrence_days, null) is null
      and recurrence_days <@
        array[0,1,2,3,4,5,6]::smallint[]
      and cardinality(recurrence_days) <= 7
      and (
        case
          when recurrence_type = 'custom'
            then cardinality(recurrence_days) > 0
          else cardinality(recurrence_days) = 0
        end
      )
    ),

  add constraint daily_tasks_recurrence_end_check
    check (
      recurrence_end is null
      or (
        recurrence_type <> 'none'
        and recurrence_end >= scheduled_date
      )
    );


-- preserves existing tasks on the original migration date

update public.daily_tasks
set scheduled_date = date '2026-12-18';


-- creates individual task completion records

create table public.task_occurrences (

  id uuid primary key
    default gen_random_uuid(),

  task_id uuid not null,

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  scheduled_date date not null,

  completed boolean not null
    default false,

  completed_at timestamptz,

  created_at timestamptz not null
    default now(),

  constraint task_occurrences_parent_fk
    foreign key (task_id, user_id)
    references public.daily_tasks(id, user_id)
    on delete cascade,

  constraint task_occurrences_date_key
    unique (task_id, scheduled_date),

  constraint task_occurrences_completion_check
    check (
      completed or completed_at is null
    )

);


-- optimizes historical task retrieval

create index task_occurrences_owner_date_idx
on public.task_occurrences (
  user_id,
  scheduled_date
);


-- enables row level security

alter table public.task_occurrences
enable row level security;


-- removes unnecessary table permissions

revoke all
on public.task_occurrences
from public, anon, authenticated;


-- grants the permissions required for task completion

grant select, insert
on public.task_occurrences
to authenticated;

grant update (completed, completed_at)
on public.task_occurrences
to authenticated;


-- allows users to view their own task occurrences

create policy "Users can view own task occurrences"
on public.task_occurrences
for select
to authenticated
using (
  (select auth.uid()) = user_id
);


-- allows users to create their own task occurrences

create policy "Users can create own task occurrences"
on public.task_occurrences
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
);


-- allows users to update their own task occurrences

create policy "Users can update own task occurrences"
on public.task_occurrences
for update
to authenticated
using (
  (select auth.uid()) = user_id
)
with check (
  (select auth.uid()) = user_id
);


-- preserves existing task completion records

insert into public.task_occurrences (
  task_id,
  user_id,
  scheduled_date,
  completed
)

select
  id,
  user_id,
  scheduled_date,
  completed

from public.daily_tasks;