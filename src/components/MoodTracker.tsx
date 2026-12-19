
import { useEffect, useState } from "react";
import { apiRequest } from "../lib/api";
import "./MoodTracker.css";

// information for each mood option
type Mood = {
  emoji: string;
  name: string;
};

// information for a mood saved in the database
type MoodEntry = {
  id: string;
  user_id: string;
  mood: string;
  entry_date: string;
  created_at: string;
};

// available mood options
const moodOptions: Mood[] = [
  { emoji: "😄", name: "Amazing" },
  { emoji: "🙂", name: "Good" },
  { emoji: "😐", name: "Okay" },
  { emoji: "😔", name: "Low" },
  { emoji: "😣", name: "Stressed" },
];

// gets todays date in YYYY-MM-DD format
function getTodayKey() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// mood tracker component for the home dashboard
function MoodTracker() {

  const todayKey = getTodayKey();

  // keeps track of the selected and saved moods
  const [selectedMood, setSelectedMood] = useState("");
  const [savedMood, setSavedMood] = useState("");

  // keeps track of loading and saving
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // keeps track of any errors
  const [error, setError] = useState("");

  // gets todays saved mood from the database
  useEffect(() => {
    let cancelled = false;

    async function loadMood() {
      setLoading(true);
      setError("");
      setSelectedMood("");
      setSavedMood("");

      try {
        const data = await apiRequest<MoodEntry | null>(
          `/moods/${todayKey}`
        );

        // checks if the component is still being displayed
        if (cancelled) {
          return;
        }

        // displays the mood if the user already saved one today
        if (data) {
          setSelectedMood(data.mood);
          setSavedMood(data.mood);
        }

      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load mood."
          );
        }

      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadMood();

    return () => {
      cancelled = true;
    };

  }, [todayKey]);

  // saves the selected mood to the database
  async function saveMood() {

    // prevents saving if a mood has not been selected
    if (selectedMood === "" || loading || saving) {
      return;
    }

    setSaving(true);
    setError("");

    try {

      // sends the selected mood to the backend
      const data = await apiRequest<MoodEntry>(
        "/moods",
        {
          method: "POST",
          body: JSON.stringify({
            mood: selectedMood,
            entry_date: todayKey,
          }),
        }
      );

      // updates the saved mood after it has been saved
      setSavedMood(data.mood);

    } catch (error) {

      // displays an error if the mood could not be saved
      setError(
        error instanceof Error
          ? error.message
          : "Unable to save mood."
      );

    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mood-tracker">

      {/* mood tracker heading */}
      <div className="mood-header">
        <div>
          <h2>How are you feeling today?</h2>

          <p>
            Take a moment to check in with yourself.
          </p>
        </div>
      </div>

      {/* displays a message while loading the saved mood */}
      {loading && (
        <p>Loading today's mood...</p>
      )}

      {/* available mood options */}
      <div className="mood-options">

        {moodOptions.map((mood) => (

          <button
            key={mood.name}
            type="button"
            className={
              selectedMood === mood.name
                ? "mood-option selected"
                : "mood-option"
            }
            onClick={() => setSelectedMood(mood.name)}
            aria-pressed={selectedMood === mood.name}
            disabled={loading || saving}
          >

            {/* mood emoji */}
            <span className="mood-emoji">
              {mood.emoji}
            </span>

            {/* mood name */}
            <span className="mood-name">
              {mood.name}
            </span>

          </button>

        ))}

      </div>

      {/* save mood button */}
      <button
        type="button"
        className="save-mood-button"
        onClick={saveMood}
        disabled={
          selectedMood === "" ||
          loading ||
          saving
        }
      >
        {saving
          ? "Saving..."
          : "Save Today's Mood"}
      </button>

      {/* displays the saved mood */}
      {savedMood !== "" && (
        <p className="mood-confirmation">
          Today's mood saved: {savedMood}
        </p>
      )}

      {/* displays any errors */}
      {error !== "" && (
        <p role="alert" style={{ color: "#ff6b6b" }}>
          {error}
        </p>
      )}

    </section>
  );
}

export default MoodTracker;
