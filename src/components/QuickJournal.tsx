
import { useState } from "react";
import {
  JOURNAL_MOODS,
  JOURNAL_STORAGE_KEY,
  type JournalMood,
  type JournalEntry,
} from "../lib/journalMoods";
import "./QuickJournal.css";

// controls the additional journal page features
type QuickJournalProps = {
  showMoodSelector?: boolean;
  onEntrySaved?: () => void;
};

// quick journal component
function QuickJournal({
  showMoodSelector = false,
  onEntrySaved,
}: QuickJournalProps) {

  // stores the title entered by the user
  const [title, setTitle] = useState("");

  // stores the journal text entered by the user
  const [content, setContent] = useState("");

  // stores the optional mood for this journal entry
  const [selectedMood, setSelectedMood] =
    useState<JournalMood | "">("");

  // stores the save confirmation message
  const [message, setMessage] = useState("");

  // selects or removes a journal mood
  function toggleMood(mood: JournalMood) {
    setSelectedMood((previousMood) =>
      previousMood === mood ? "" : mood
    );

    setMessage("");
  }

  // saves a new journal entry
  function saveEntry() {

    // removes unnecessary spaces
    const entryTitle = title.trim();
    const entryContent = content.trim();

    // prevents empty journal entries
    if (entryContent === "") {
      setMessage("Please write something before saving.");
      return;
    }

    // creates a new journal entry
    const newEntry: JournalEntry = {
      id: crypto.randomUUID(),
      title: entryTitle || "Untitled Entry",
      content: entryContent,
      date: new Date().toISOString(),
      favorite: false,

      // only saves a mood when one has been selected
      ...(showMoodSelector && selectedMood
        ? { mood: selectedMood }
        : {}),
    };

    try {

      // retrieves previously saved journal entries
      const savedEntries = localStorage.getItem(
        JOURNAL_STORAGE_KEY
      );

      // converts saved json into an array
      const parsedEntries = savedEntries
        ? JSON.parse(savedEntries)
        : [];

      // checks whether the saved data is an array
      const journalEntries: JournalEntry[] =
        Array.isArray(parsedEntries)
          ? parsedEntries
          : [];

      // adds the newest entry to the beginning
      const updatedEntries = [
        newEntry,
        ...journalEntries,
      ];

      // saves the updated journal entries
      localStorage.setItem(
        JOURNAL_STORAGE_KEY,
        JSON.stringify(updatedEntries)
      );

      // clears the form after saving
      setTitle("");
      setContent("");
      setSelectedMood("");

      // displays a confirmation message
      setMessage("Your journal entry was saved!");

    } catch (error) {
      console.error(
        "Unable to save journal entry:",
        error
      );

      setMessage(
        "Something went wrong. Your entry was not saved."
      );

      return;
    }

    // refreshes journal history after saving
    onEntrySaved?.();
  }

  return (
    <section className="quick-journal">

      {/* journal heading */}
      <div className="quick-journal-header">

        <div>
          <h2>Quick Journal</h2>

          <p>
            Take a moment to reflect on your day.
          </p>
        </div>

      </div>

      {/* journal entry form */}
      <form
        className="quick-journal-form"
        onSubmit={(event) => {
          event.preventDefault();
          saveEntry();
        }}
      >

        {/* journal title */}
        <label htmlFor="journal-title">
          Entry Title
        </label>

        <input
          id="journal-title"
          type="text"
          placeholder="Give your entry a title..."
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setMessage("");
          }}
        />

        {/* journal content */}
        <label htmlFor="journal-content">
          Your Thoughts
        </label>

        <textarea
          id="journal-content"
          placeholder="What's on your mind today?"
          rows={5}
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            setMessage("");
          }}
        />

        {/* only displays mood selection on the journal page */}
        {showMoodSelector && (
          <div className="journal-mood-selector">

            {/* mood selector heading */}
            <h3>
              How are you feeling?
              <span> (optional)</span>
            </h3>

            {/* displays all available journal moods */}
            <div
              className="journal-mood-options"
              role="group"
              aria-label="Journal entry mood"
            >

              {JOURNAL_MOODS.map((mood) => (
                <button
                  key={mood.name}
                  type="button"
                  className={
                    selectedMood === mood.name
                      ? "journal-mood-option selected"
                      : "journal-mood-option"
                  }
                  onClick={() =>
                    toggleMood(mood.name)
                  }
                  aria-pressed={
                    selectedMood === mood.name
                  }
                >

                  <span aria-hidden="true">
                    {mood.emoji}
                  </span>

                  {mood.name}

                </button>
              ))}

            </div>

            {/* allows the user to remove a selected mood */}
            {selectedMood && (
              <div className="journal-selected-mood">

                <span>
                  Selected mood: {selectedMood}
                </span>

                <button
                  type="button"
                  className="journal-clear-mood"
                  onClick={() =>
                    setSelectedMood("")
                  }
                >
                  Clear
                </button>

              </div>
            )}

          </div>
        )}

        {/* save journal button */}
        <button
          type="submit"
          disabled={content.trim() === ""}
        >
          Save Journal Entry
        </button>

      </form>

      {/* save confirmation message */}
      {message !== "" && (
        <p
          className="journal-message"
          role="status"
        >
          {message}
        </p>
      )}

    </section>
  );
}

export default QuickJournal;
