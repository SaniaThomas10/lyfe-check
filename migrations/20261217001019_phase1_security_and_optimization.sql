-- LYFE CHECK: Phase 1 security and optimization
-- Applied to Supabase migration 20261217001019 (UTC).
-- Requires existing application tables, policies and event trigger function.

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

ALTER POLICY "Users can create their own tasks" ON public.daily_tasks WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users can delete their own tasks" ON public.daily_tasks USING ((select auth.uid()) = user_id);
ALTER POLICY "Users can update their own tasks" ON public.daily_tasks USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users can view their own tasks" ON public.daily_tasks USING ((select auth.uid()) = user_id);

ALTER POLICY "Users can create their own journal entries" ON public.journal_entries WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users can delete their own journal entries" ON public.journal_entries USING ((select auth.uid()) = user_id);
ALTER POLICY "Users can update their own journal entries" ON public.journal_entries USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users can view their own journal entries" ON public.journal_entries USING ((select auth.uid()) = user_id);

ALTER POLICY "Users can insert their own moods" ON public.mood_entries WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users can delete their own moods" ON public.mood_entries USING ((select auth.uid()) = user_id);
ALTER POLICY "Users can update their own moods" ON public.mood_entries USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users can view their own moods" ON public.mood_entries USING ((select auth.uid()) = user_id);

CREATE INDEX IF NOT EXISTS daily_tasks_user_id_idx ON public.daily_tasks (user_id);
CREATE INDEX IF NOT EXISTS journal_entries_user_id_idx ON public.journal_entries (user_id);
