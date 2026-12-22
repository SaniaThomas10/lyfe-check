-- stores the local calendar date a task was archived
alter table public.daily_tasks
add column archived_on date;

-- prevents active tasks from having an archive date
alter table public.daily_tasks
add constraint daily_tasks_active_archive_check
check (
  not is_active or archived_on is null
);

-- prevents permanent deletion through the application
revoke delete on public.daily_tasks
from public, anon, authenticated;

-- documents the purpose of the archive date
comment on column public.daily_tasks.archived_on is
'Local calendar date of archival; null for active tasks or legacy archives with unknown date.';