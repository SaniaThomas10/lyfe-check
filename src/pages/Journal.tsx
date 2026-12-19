
import {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import QuickJournal from "../components/QuickJournal";
import { apiRequest } from "../lib/api";
import {
  JOURNAL_MOODS,
  getJournalMoodEmoji,
  type JournalEntry,
  type JournalMood,
} from "../lib/journalMoods";
import "./Journal.css";

function Journal() {

  // stores all saved journal entries
  const [entries, setEntries] =
    useState<JournalEntry[]>([]);

  // stores the journal search input
  const [search, setSearch] = useState("");

  // controls whether only favorite entries are displayed
  const [showFavoritesOnly, setShowFavoritesOnly] =
    useState(false);

  // stores the selected date filter
  const [selectedDate, setSelectedDate] =
    useState("");

  // stores the selected journal mood filter
  const [selectedMood, setSelectedMood] =
    useState<JournalMood | "">("");

  // keeps track of whether the entries are loading
  const [loading, setLoading] = useState(true);

  // keeps track of any errors getting the entries
  const [loadError, setLoadError] = useState("");

  // keeps track of any errors updating the entries
  const [actionError, setActionError] = useState("");

  // keeps track of the entry being updated
  const [busyEntry, setBusyEntry] = useState("");

  // prevents multiple journal updates at the same time
  const busyRef = useRef(false);

  // keeps track of whether the component is displayed
  const mountedRef = useRef(false);

  // prevents older requests from replacing newer data
  const requestRef = useRef(0);

  // loads saved journal entries from supabase
  const loadEntries = useCallback(async () => {

    const requestId = ++requestRef.current;

    setLoading(true);
    setLoadError("");

    try {

      // gets the journal entries from the backend
      const data = await apiRequest<JournalEntry[]>(
        "/journals"
      );

      // checks if the request is still current
      if (
        !mountedRef.current ||
        requestId !== requestRef.current
      ) {
        return;
      }

      setEntries(data);

    } catch (error) {

      if (
        mountedRef.current &&
        requestId === requestRef.current
      ) {
        setEntries([]);

        setLoadError(
          error instanceof Error
            ? error.message
            : "Unable to load journal entries."
        );
      }

    } finally {

      if (
        mountedRef.current &&
        requestId === requestRef.current
      ) {
        setLoading(false);
      }

    }

  }, []);

  // loads journal entries when the page opens
  useEffect(() => {

    mountedRef.current = true;

    loadEntries();

    // refreshes the entries when returning to the browser
    function refreshEntries() {
      if (!busyRef.current) {
        loadEntries();
      }
    }

    window.addEventListener("focus", refreshEntries);

    // removes the event listener when leaving the page
    return () => {
      mountedRef.current = false;
      requestRef.current++;

      window.removeEventListener(
        "focus",
        refreshEntries
      );
    };

  }, [loadEntries]);

  // deletes a journal entry
  async function deleteEntry(id: string) {

    if (busyRef.current || loading) {
      return;
    }

    // makes sure the user wants to delete the entry
    const confirmed = window.confirm(
      "Are you sure you want to delete this journal entry?"
    );

    if (!confirmed) {
      return;
    }

    busyRef.current = true;
    setBusyEntry(id);
    setActionError("");

    try {

      // deletes the journal entry through the backend
      await apiRequest<{ message: string }>(
        `/journals/${id}`,
        {
          method: "DELETE",
        }
      );

      // removes the deleted entry from the page
      if (mountedRef.current) {
        await loadEntries();
      }

    } catch (error) {

      if (mountedRef.current) {
        setActionError(
          error instanceof Error
            ? error.message
            : "Unable to delete journal entry."
        );
      }

    } finally {

      busyRef.current = false;

      if (mountedRef.current) {
        setBusyEntry("");
      }

    }
  }

  // favorites or unfavorites an entry
  async function toggleFavorite(id: string) {

    if (busyRef.current || loading) {
      return;
    }

    // finds the entry being updated
    const entry = entries.find(
      (item) => item.id === id
    );

    if (!entry) {
      return;
    }

    busyRef.current = true;
    setBusyEntry(id);
    setActionError("");

    try {

      // updates the favorite status in supabase
      await apiRequest<JournalEntry>(
        `/journals/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            favorite: !entry.favorite,
          }),
        }
      );

      // refreshes the journal history
      if (mountedRef.current) {
        await loadEntries();
      }

    } catch (error) {

      if (mountedRef.current) {
        setActionError(
          error instanceof Error
            ? error.message
            : "Unable to update journal entry."
        );
      }

    } finally {

      busyRef.current = false;

      if (mountedRef.current) {
        setBusyEntry("");
      }

    }
  }

  // selects or removes a mood filter
  function toggleMoodFilter(mood: JournalMood) {
    setSelectedMood((previousMood) =>
      previousMood === mood ? "" : mood
    );
  }

  // clears all active journal filters
  function clearFilters() {
    setSearch("");
    setSelectedDate("");
    setSelectedMood("");
    setShowFavoritesOnly(false);
  }

  // checks whether any filters are active
  const hasActiveFilters =
    search !== "" ||
    selectedDate !== "" ||
    selectedMood !== "" ||
    showFavoritesOnly;

  // filters entries by search, favorites, date and mood
  const filteredEntries = entries.filter((entry) => {

    // checks the title content and mood for matching text
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      entry.title.toLowerCase().includes(searchText) ||
      entry.content.toLowerCase().includes(searchText) ||
      (entry.mood || "").toLowerCase().includes(searchText);

    // checks whether the entry is a favorite
    const matchesFavorite =
      !showFavoritesOnly || entry.favorite;

    // converts the saved date to the users local date
    const entryDate = new Date(entry.date);

    const year = entryDate.getFullYear();

    const month = String(
      entryDate.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      entryDate.getDate()
    ).padStart(2, "0");

    const formattedDate =
      `${year}-${month}-${day}`;

    // checks whether the entry matches the selected date
    const matchesDate =
      selectedDate === "" ||
      formattedDate === selectedDate;

    // checks whether the entry matches the selected mood
    const matchesMood =
      selectedMood === "" ||
      entry.mood === selectedMood;

    // only displays entries that match every active filter
    return (
      matchesSearch &&
      matchesFavorite &&
      matchesDate &&
      matchesMood
    );
  });

  return (
    <section className="journal-page">

      {/* page heading */}
      <header className="journal-page-header">

        <h1>My Journal</h1>

        <p>
          Reflect on your thoughts, record your experiences,
          and revisit your personal growth.
        </p>

      </header>

      <div className="journal-layout">

        {/* journal writing section */}
        <section className="journal-write-section">

          {/* enables optional moods on the journal page */}
          <QuickJournal
            showMoodSelector
            onEntrySaved={loadEntries}
          />

        </section>

        {/* saved journal entries */}
        <section className="journal-history-section">

          <div className="journal-history-header">

            <h2>Journal History</h2>

            <span>
              {loading
                ? "Loading..."
                : loadError
                  ? "Unavailable"
                  : hasActiveFilters
                    ? `${filteredEntries.length} of ${entries.length} entries`
                    : `${entries.length} entries`}
            </span>

          </div>

          {/* journal search and filters */}
          <div className="journal-filters">

            {/* searches journal titles content and moods */}
            <input
              type="search"
              placeholder="Search journal entries..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              aria-label="Search journal entries"
            />

            {/* filters journal entries by date */}
            <div className="journal-date-filter">

              <label htmlFor="journal-date">
                Filter by Date
              </label>

              <input
                id="journal-date"
                type="date"
                value={selectedDate}
                onChange={(event) =>
                  setSelectedDate(event.target.value)
                }
              />

              <button
                type="button"
                className="journal-clear-date"
                onClick={() =>
                  setSelectedDate("")
                }
                disabled={selectedDate === ""}
              >
                Clear Date
              </button>

            </div>

            {/* filters journal entries by mood */}
            <div className="journal-mood-filter">

              <div className="journal-mood-filter-header">

                <h3>Filter by Mood</h3>

                {selectedMood && (
                  <button
                    type="button"
                    className="journal-clear-mood-filter"
                    onClick={() =>
                      setSelectedMood("")
                    }
                  >
                    Clear Mood
                  </button>
                )}

              </div>

              {/* displays the available mood filters */}
              <div
                className="journal-filter-mood-options"
                role="group"
                aria-label="Filter journal entries by mood"
              >

                {/* displays entries with any mood */}
                <button
                  type="button"
                  className={
                    selectedMood === ""
                      ? "journal-filter-mood selected"
                      : "journal-filter-mood"
                  }
                  onClick={() =>
                    setSelectedMood("")
                  }
                  aria-pressed={selectedMood === ""}
                >
                  All Moods
                </button>

                {/* displays each individual mood */}
                {JOURNAL_MOODS.map((mood) => (
                  <button
                    key={mood.name}
                    type="button"
                    className={
                      selectedMood === mood.name
                        ? "journal-filter-mood selected"
                        : "journal-filter-mood"
                    }
                    onClick={() =>
                      toggleMoodFilter(mood.name)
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

            </div>

            {/* shows favorite entries only */}
            <label className="journal-favorites-filter">

              <input
                type="checkbox"
                checked={showFavoritesOnly}
                onChange={(event) =>
                  setShowFavoritesOnly(
                    event.target.checked
                  )
                }
              />

              Favorites only

            </label>

            {/* clears all active filters */}
            {hasActiveFilters && (
              <button
                type="button"
                className="journal-clear-all-filters"
                onClick={clearFilters}
              >
                Clear All Filters
              </button>
            )}

          </div>

          {/* displays errors updating journal entries */}
          {actionError && (
            <p
              className="journal-empty"
              role="alert"
              style={{ color: "#ff6b6b" }}
            >
              {actionError}
            </p>
          )}

          {/* checks if the journal entries are still loading */}
          {loading ? (

            <p className="journal-empty">
              Loading your journal entries...
            </p>

          ) : loadError ? (

            <div className="journal-empty" role="alert">

              <p>{loadError}</p>

              <button
                type="button"
                className="journal-clear-all-filters"
                onClick={loadEntries}
              >
                Try Again
              </button>

            </div>

          ) : filteredEntries.length === 0 ? (

            // displays a message when no entries match
            <p className="journal-empty">

              {entries.length === 0
                ? "No journal entries yet. Write your first entry!"
                : "No journal entries match your filters."}

            </p>

          ) : (

            <div className="journal-entry-list">

              {filteredEntries.map((entry) => (
                <article
                  className="journal-entry-card"
                  key={entry.id}
                >

                  <div className="journal-entry-header">

                    <div>

                      {/* journal entry title */}
                      <h3>{entry.title}</h3>

                      {/* journal entry date */}
                      <time dateTime={entry.date}>
                        {new Date(entry.date)
                          .toLocaleDateString(
                            "en-US",
                            {
                              month: "long",
                              day: "numeric",
                              year: "numeric",
                            }
                          )}
                      </time>

                      {/* displays the saved journal mood */}
                      {entry.mood && (
                        <div className="journal-entry-mood">

                          <span aria-hidden="true">
                            {getJournalMoodEmoji(entry.mood)}
                          </span>

                          {entry.mood}

                        </div>
                      )}

                    </div>

                    {/* favorites button */}
                    <button
                      type="button"
                      className="journal-favorite-button"
                      onClick={() =>
                        toggleFavorite(entry.id)
                      }
                      aria-label={
                        entry.favorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      aria-pressed={entry.favorite}
                      disabled={busyEntry !== ""}
                    >
                      {entry.favorite ? "★" : "☆"}
                    </button>

                  </div>

                  {/* journal entry content */}
                  <p className="journal-entry-content">
                    {entry.content}
                  </p>

                  {/* deletes the journal entry */}
                  <button
                    type="button"
                    className="journal-delete-button"
                    onClick={() =>
                      deleteEntry(entry.id)
                    }
                    disabled={busyEntry !== ""}
                  >
                    Delete
                  </button>

                </article>
              ))}

            </div>

          )}

        </section>

      </div>

    </section>
  );
}

export default Journal;
