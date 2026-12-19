
// available moods for individual journal entries
export const JOURNAL_MOODS = [
  { name: "Happy", emoji: "😊" },
  { name: "Excited", emoji: "🤩" },
  { name: "Relaxed", emoji: "😌" },
  { name: "Neutral", emoji: "😐" },
  { name: "Tired", emoji: "😴" },
  { name: "Sad", emoji: "😢" },
  { name: "Stressed", emoji: "😫" },
  { name: "Anxious", emoji: "😰" },
  { name: "Angry", emoji: "😠" },
] as const;

// defines the available journal mood names
export type JournalMood =
  (typeof JOURNAL_MOODS)[number]["name"];

// defines the information stored in a journal entry
export type JournalEntry = {
  id: string;
  user_id?: string;
  title: string;
  content: string;
  date: string;
  favorite: boolean;
  mood?: JournalMood | null;
  created_at?: string;
  updated_at?: string;
};

// old key used to save journal entries in local storage
export const JOURNAL_STORAGE_KEY = "lyfe-check-journal";

// gets the emoji associated with a journal mood
export function getJournalMoodEmoji(mood: JournalMood) {
  return JOURNAL_MOODS.find(
    (item) => item.name === mood
  )?.emoji || "";
}
