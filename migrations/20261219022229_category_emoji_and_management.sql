
-- Add customizable category emojis.
alter table public.task_categories
add column emoji text not null default '📁'
check (
  char_length(emoji) between 1 and 32
  and emoji = btrim(emoji)
);

-- Allow authenticated users to manage categories.
grant update (name, emoji)
on public.task_categories to authenticated;

grant delete
on public.task_categories to authenticated;

-- Restrict category updates to the owner.
create policy "Users can update their own categories"
on public.task_categories
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- Restrict category deletion to the owner.
create policy "Users can delete their own categories"
on public.task_categories
for delete
to authenticated
using ((select auth.uid()) = user_id);

-- Create a private schema for internal functions.
create schema if not exists private;

-- Synchronize category changes with associated tasks.
create function private.sync_task_category_name()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if TG_OP = 'DELETE' then
    update public.daily_tasks
    set
      category = 'Uncategorized',
      updated_at = now()
    where user_id = OLD.user_id
      and lower(category) = lower(OLD.name);

    return OLD;
  end if;

  if NEW.name is distinct from OLD.name then
    update public.daily_tasks
    set
      category = NEW.name,
      updated_at = now()
    where user_id = OLD.user_id
      and lower(category) = lower(OLD.name);
  end if;

  return NEW;
end;
$$;

-- Prevent direct execution of the internal function.
revoke all
on function private.sync_task_category_name()
from public, anon, authenticated;

-- Automatically synchronize category changes.
create trigger sync_task_category_name
after update of name or delete
on public.task_categories
for each row
execute function private.sync_task_category_name();
