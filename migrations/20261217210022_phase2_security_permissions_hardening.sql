-- removes unnecessary permissions from anonymous users

revoke all privileges on table
  public.daily_tasks,
  public.mood_entries,
  public.journal_entries
from public, anon;

-- removes unnecessary permissions from signed in users

revoke truncate, references, trigger, maintain
on table
  public.daily_tasks,
  public.mood_entries,
  public.journal_entries
from authenticated;

-- ensures signed in users keep the permissions they need

grant select, insert, update, delete
on table
  public.daily_tasks,
  public.mood_entries,
  public.journal_entries
to authenticated;