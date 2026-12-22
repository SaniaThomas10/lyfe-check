-- adds optional mood tracking to journal entries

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

-- optimizes journal entry retrieval by user and date

create index if not exists journal_entries_user_date_idx
on public.journal_entries (user_id, date desc);