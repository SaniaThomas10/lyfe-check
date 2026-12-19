
import { useState, useRef } from "react";
import { apiRequest } from "../lib/api";
import {
  JOURNAL_MOODS,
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

  // stores any errors saving the journal entry
  const [error, setError] = useState("");

  // keeps track of whether an entry is being saved
  const [saving, setSaving] = useState(false);

  // prevents multiple save requests at the same time
  const savingRef = useRef(false);

  // selects or removes a journal mood
  function toggleMood(mood: JournalMood) {

    setSelectedMood((previousMood) =>
      previousMood === mood ? "" : mood
    );

    setMessage("");
    setError("");
  }

  // saves a new journal entry
  async function saveEntry() {

    if (savingRef.current) {
      return;
    }

    // removes unnecessary spaces
    const entryTitle = title.trim();
    const entryContent = content.trim();

    setMessage("");
    setError("");

    // prevents empty journal entries
    if (entryContent === "") {
      setError("Please write something before saving.");
      return;
    }

    // prevents multiple save requests
    savingRef.current = true;
    setSaving(true);

    try {

      // saves the journal entry through the backend
      await apiRequest<JournalEntry>(
        "/journals",
        {
          method: "POST",
          body: JSON.stringify({
            title: entryTitle || "Untitled Entry",
            content: entryContent,
            mood:
              showMoodSelector && selectedMood
                ? selectedMood
                : null,
          }),
        }
      );

      // clears the form after saving
      setTitle("");
      setContent("");
      setSelectedMood("");

      // displays a confirmation message
      setMessage("Your journal entry was saved!");

    } catch (error) {

      // displays an error without clearing the users writing
      setError(
        error instanceof Error
          ? error.message
          : "Unable to save journal entry."
      );

      return;

    } finally {

      savingRef.current = false;
      setSaving(false);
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
          maxLength={200}
          disabled={saving}
          onChange={(event) => {
            setTitle(event.target.value);
            setMessage("");
            setError("");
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
          maxLength={10000}
          disabled={saving}
          onChange={(event) => {
            setContent(event.target.value);
            setMessage("");
            setError("");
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
                  disabled={saving}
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
                  disabled={saving}
                  onClick={() => {
                    setSelectedMood("");
                    setMessage("");
                    setError("");
                  }}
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
          disabled={
            content.trim() === "" || saving
          }
        >
          {saving
            ? "Saving..."
            : "Save Journal Entry"}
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

      {/* displays an error if the entry could not be saved */}
      {error !== "" && (
        <p
          className="journal-message"
          role="alert"
          style={{ color: "#ff6b6b" }}
        >
          {error}
        </p>
      )}

    </section>
  );
}

export default QuickJournal;
