
-- creates the table for calendar events
create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  title text not null
    check (
      char_length(btrim(title)) between 1 and 200
    ),

  date date not null,

  time time without time zone,

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now()
);

-- enables row level security for calendar events
alter table public.calendar_events
enable row level security;

-- removes unnecessary access to calendar events
revoke all on public.calendar_events
from public, anon, authenticated;

-- allows authenticated users to manage calendar events
grant select, insert, update, delete
on public.calendar_events
to authenticated;

-- allows users to view their own calendar events
create policy "Users can view their own events"
on public.calendar_events
for select
to authenticated
using (
  (select auth.uid()) = user_id
);

-- allows users to create their own calendar events
create policy "Users can create their own events"
on public.calendar_events
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
);

-- allows users to update their own calendar events
create policy "Users can update their own events"
on public.calendar_events
for update
to authenticated
using (
  (select auth.uid()) = user_id
)
with check (
  (select auth.uid()) = user_id
);

-- allows users to delete their own calendar events
create policy "Users can delete their own events"
on public.calendar_events
for delete
to authenticated
using (
  (select auth.uid()) = user_id
);

-- helps get the users events in date and time order
create index calendar_events_user_date_time_idx
on public.calendar_events (
  user_id,
  date,
  time
);
