import { useEffect, useMemo, useState } from "react";
import { useAuthUser } from "../lib/authUser";
import { supabase } from "../lib/supabase";
import { apiRequest } from "../lib/api";
import {
  getJournalMoodEmoji,
  type JournalEntry,
} from "../lib/journalMoods";
import {
  useCalendarEvents,
  formatDate,
  parseDate,
  displayTime,
} from "../lib/calendarEvents";
import "./Profile.css";

// defines the information stored for each task
type Task = {
  id: string;
  text: string;
  completed: boolean;
  category?: string;
};

// defines the available daily moods
type MoodName =
  | "Amazing"
  | "Good"
  | "Okay"
  | "Low"
  | "Stressed";

// defines the information stored for each mood
type MoodEntry = {
  id: string;
  user_id: string;
  mood: MoodName;
  entry_date: string;
  created_at: string;
};

// stores the mood selected for each date
type MoodHistory = Record<string, MoodName>;

// each mood with its own emoji and color
const MOODS: {
  name: MoodName;
  emoji: string;
  color: string;
}[] = [
  { name: "Amazing", emoji: "😄", color: "#f5b942" },
  { name: "Good", emoji: "🙂", color: "#70c99a" },
  { name: "Okay", emoji: "😐", color: "#8e9acb" },
  { name: "Low", emoji: "😔", color: "#8b78c8" },
  { name: "Stressed", emoji: "😣", color: "#ed65a4" },
];

// gets todays date using local time
function getTodayKey() {
  return formatDate(new Date());
}

// finds the emoji and color for a mood
function getMood(name: string) {
  return MOODS.find(mood => mood.name === name);
}

// gets data from the backend for the profile
function useProfileData<T>(
  endpoint: string,
  emptyValue: T
) {

  const [data, setData] = useState<T>(emptyValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    let cancelled = false;
    let requestId = 0;

    // gets the users saved data
    async function loadData() {

      const currentRequest = ++requestId;

      setLoading(true);
      setError("");

      try {

        const result = await apiRequest<T>(endpoint);

        // prevents older requests from replacing newer data
        if (
          !cancelled &&
          currentRequest === requestId
        ) {
          setData(result);
        }

      } catch (error) {

        if (
          !cancelled &&
          currentRequest === requestId
        ) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load profile data."
          );
        }

      } finally {

        if (
          !cancelled &&
          currentRequest === requestId
        ) {
          setLoading(false);
        }
      }
    }

    // loads the data when the profile opens
    loadData();

    // refreshes the data when returning to the browser
    window.addEventListener("focus", loadData);

    return () => {

      cancelled = true;

      window.removeEventListener(
        "focus",
        loadData
      );
    };

  }, [endpoint]);

  return {
    data,
    loading,
    error,
  };
}

function Profile() {

  // gets the signed in users information
  const {
    name,
    email,
    initials,
    memberSince,
  } = useAuthUser();

  // stores the sign out status
  const [signingOut, setSigningOut] =
    useState(false);

  // stores any errors when signing out
  const [signOutError, setSignOutError] =
    useState("");

  // signs the user out of this session
  async function signOut() {

    if (signingOut) return;

    setSigningOut(true);
    setSignOutError("");

    try {

      const { error } =
        await supabase.auth.signOut({
          scope: "local",
        });

      if (error) {
        throw error;
      }

    } catch (error) {

      setSignOutError(
        error instanceof Error
          ? error.message
          : "Unable to sign out."
      );

    } finally {

      setSigningOut(false);
    }
  }

  // gets the users tasks from supabase
  const {
    data: tasks,
    loading: tasksLoading,
    error: tasksError,
  } = useProfileData<Task[]>("/tasks", []);

  // gets the users moods from supabase
  const {
    data: savedMoods,
    loading: moodsLoading,
    error: moodsError,
  } = useProfileData<MoodEntry[]>("/moods", []);

  // gets the users journal entries from supabase
  const {
    data: journals,
    loading: journalsLoading,
    error: journalsError,
  } = useProfileData<JournalEntry[]>("/journals", []);

  // gets the users calendar events from supabase
  const {
    events,
    loading: eventsLoading,
    error: eventsError,
  } = useCalendarEvents();

  // stores the current local date
  const [todayKey, setTodayKey] =
    useState(getTodayKey);

  // controls whether older journal entries are displayed
  const [showOlderJournals, setShowOlderJournals] =
    useState(false);

  // keeps the current date updated
  useEffect(() => {

    function refreshDate() {
      setTodayKey(getTodayKey());
    }

    window.addEventListener(
      "focus",
      refreshDate
    );

    const dateInterval = window.setInterval(
      refreshDate,
      30000
    );

    return () => {

      window.removeEventListener(
        "focus",
        refreshDate
      );

      window.clearInterval(dateInterval);
    };

  }, []);

  // creates an object containing the mood for each date
  const moods = useMemo(() => {

    const moodHistory: MoodHistory = {};

    savedMoods.forEach(entry => {

      if (
        /^\d{4}-\d{2}-\d{2}$/.test(entry.entry_date) &&
        MOODS.some(mood => mood.name === entry.mood)
      ) {
        moodHistory[entry.entry_date] = entry.mood;
      }

    });

    return moodHistory;

  }, [savedMoods]);

  // sorts the mood entries by date
  const moodEntries = useMemo(
    () =>
      Object.entries(moods).sort(
        ([a], [b]) => a.localeCompare(b)
      ),
    [moods]
  );

  // counts the number of completed tasks
  const completedTasks = tasks.filter(
    task => task.completed
  ).length;

  // calculates the percentage of completed tasks
  const completionPercentage =
    tasks.length > 0
      ? Math.round(
          (completedTasks / tasks.length) * 100
        )
      : 0;

  // counts how many times each mood was selected
  const moodCounts = MOODS.map(mood => ({
    ...mood,
    count: moodEntries.filter(
      ([, savedMood]) => savedMood === mood.name
    ).length,
  }));

  // finds the mood selected the most
  const topMood = [...moodCounts].sort(
    (a, b) => b.count - a.count
  )[0];

  // counts the number of favorite journal entries
  const favoriteJournals = journals.filter(
    entry => entry.favorite
  ).length;

  // gets the mood selected for today
  const todayMood = moods[todayKey];

  // gets the next four calendar events from today onward
  const upcomingEvents = events
    .filter(event => event.date >= todayKey)
    .sort((a, b) =>
      `${a.date} ${a.time || ""}`.localeCompare(
        `${b.date} ${b.time || ""}`
      )
    )
    .slice(0, 4);

  // sorts journal entries from newest to oldest
  const sortedJournals = [...journals].sort(
    (a, b) =>
      new Date(b.date).getTime() -
      new Date(a.date).getTime()
  );

  // gets the beginning of todays local date
  const todayStart = parseDate(todayKey);

  // gets the beginning of tomorrows local date
  const tomorrowStart = new Date(todayStart);

  tomorrowStart.setDate(
    tomorrowStart.getDate() + 1
  );

  // gets the journal entries written today
  const todayJournals = sortedJournals.filter(
    entry => {

      const entryDate = new Date(entry.date);

      return (
        entryDate >= todayStart &&
        entryDate < tomorrowStart
      );
    }
  );

  // gets the three most recent older journal entries
  const olderJournals = sortedJournals
    .filter(
      entry => new Date(entry.date) < todayStart
    )
    .slice(0, 3);

  // formats a saved mood date
  function formatMoodDate(date: string) {

    return parseDate(date).toLocaleDateString(
      "en-US",
      {
        month: "short",
        day: "numeric",
        year: "numeric",
      }
    );
  }

  // displays an individual journal entry
  function renderJournalEntry(entry: JournalEntry) {

    return (
      <article
        className="profile-journal-entry"
        key={entry.id}
      >

        <div className="profile-journal-entry-top">

          <h4>{entry.title}</h4>

          {entry.favorite && (
            <span className="profile-favorite">
              ★
            </span>
          )}

        </div>

        {/* displays the mood associated with the entry */}
        {entry.mood && (

          <div className="profile-journal-mood">

            <span aria-hidden="true">
              {getJournalMoodEmoji(entry.mood)}
            </span>

            <span>{entry.mood}</span>

          </div>

        )}

        <p>{entry.content}</p>

        <time dateTime={entry.date}>

          {new Date(entry.date).toLocaleDateString(
            "en-US",
            {
              month: "long",
              day: "numeric",
              year: "numeric",
            }
          )}

        </time>

      </article>
    );
  }

  return (
    <div className="profile-page">

      {/* profile page heading */}
      <header className="profile-heading">

        <div>

          <p className="profile-eyebrow">
            YOUR PERSONAL SPACE
          </p>

          <h1>My Profile</h1>

          <p className="profile-subtitle">
            Get to know your progress, reflect on your journey,
            and celebrate the little things.
          </p>

        </div>

        <div className="profile-heading-decoration">
          <span></span>
          <span></span>
          <span></span>
        </div>

      </header>

      {/* main profile layout */}
      <div className="profile-layout">

        {/* left side of the profile */}
        <aside className="profile-sidebar">

          {/* users personal information */}
          <section className="profile-user-card">

            <div className="profile-avatar">
              {initials}
            </div>

            <h2>{name}</h2>

            <p className="profile-email">
              {email}
            </p>

            <div className="profile-member-label">
              LYFE CHECK MEMBER
            </div>

            {/* displays when the user created their account */}
            {memberSince && (

              <p className="profile-member-since">
                Member since {memberSince}
              </p>

            )}

            <div className="profile-user-divider" />

            {/* displays the users personal stats */}
            <div className="profile-user-stats">

              <div>

                <strong>
                  {tasksLoading || tasksError
                    ? "—"
                    : tasks.length}
                </strong>

                <span>Tasks</span>

              </div>

              <div>

                <strong>
                  {journalsLoading || journalsError
                    ? "—"
                    : journals.length}
                </strong>

                <span>Entries</span>

              </div>

              <div>

                <strong>
                  {moodsLoading || moodsError
                    ? "—"
                    : moodEntries.length}
                </strong>

                <span>Check-ins</span>

              </div>

            </div>

            {/* signs the user out of their account */}
            <button
              type="button"
              className="profile-sign-out"
              onClick={signOut}
              disabled={signingOut}
            >

              {signingOut
                ? "Signing out..."
                : "Sign Out"}

            </button>

            {/* displays an error if signing out fails */}
            {signOutError && (

              <p
                className="profile-sign-out-error"
                role="alert"
              >
                {signOutError}
              </p>

            )}

          </section>

          {/* todays mood card */}
          <section className="profile-side-card">

            <div className="profile-section-heading">

              <div>

                <span className="profile-section-icon">
                  😄
                </span>

                <h3>Today's Mood</h3>

              </div>

            </div>

            {moodsLoading ? (

              <div className="profile-empty-small">
                <p>Loading your mood...</p>
              </div>

            ) : moodsError ? (

              <div
                className="profile-empty-small"
                role="alert"
              >
                <p>{moodsError}</p>
              </div>

            ) : todayMood ? (

              <div className="profile-today-mood">

                <span className="profile-today-emoji">
                  {getMood(todayMood)?.emoji}
                </span>

                <div>

                  <strong>{todayMood}</strong>

                  <span>Your mood for today</span>

                </div>

              </div>

            ) : (

              <div className="profile-empty-small">

                <span>🌷</span>

                <p>
                  You haven't checked in with your mood today.
                </p>

              </div>

            )}

          </section>

          {/* upcoming calendar events */}
          <section className="profile-side-card">

            <div className="profile-section-heading">

              <div>

                <span className="profile-section-icon">
                  ♡
                </span>

                <h3>Upcoming Events</h3>

              </div>

              <span className="profile-count">

                {eventsLoading || eventsError
                  ? "—"
                  : upcomingEvents.length}

              </span>

            </div>

            {eventsLoading ? (

              <div className="profile-empty-small">
                <p>Loading your events...</p>
              </div>

            ) : eventsError ? (

              <div
                className="profile-empty-small"
                role="alert"
              >
                <p>{eventsError}</p>
              </div>

            ) : upcomingEvents.length === 0 ? (

              <div className="profile-empty-small">

                <span>📅</span>

                <p>No upcoming events.</p>

              </div>

            ) : (

              <div className="profile-event-list">

                {upcomingEvents.map(event => {

                  const eventDate = parseDate(event.date);

                  return (
                    <div
                      className="profile-event"
                      key={event.id}
                    >

                      <div className="profile-event-date">

                        <span>

                          {eventDate.toLocaleDateString(
                            "en-US",
                            { month: "short" }
                          )}

                        </span>

                        <strong>
                          {eventDate.getDate()}
                        </strong>

                      </div>

                      <div className="profile-event-info">

                        <strong>{event.title}</strong>

                        <span>
                          {event.time
                            ? displayTime(event.time)
                            : "All day"}
                        </span>

                      </div>

                    </div>
                  );
                })}

              </div>

            )}

          </section>

        </aside>

        {/* right side of the profile */}
        <main className="profile-main">

          {/* progress section heading */}
          <div className="profile-content-heading">

            <div>

              <h2>Your Progress</h2>

              <p>
                A little progress every day adds up.
              </p>

            </div>

            <span className="profile-date-label">

              {parseDate(todayKey).toLocaleDateString(
                "en-US",
                {
                  month: "long",
                  year: "numeric",
                }
              )}

            </span>

          </div>

          {/* displays the users progress stats */}
          <section className="profile-stat-grid">

            {/* mood check in stats */}
            <div className="profile-stat-card">

              <div className="profile-stat-top">

                <span>MOOD CHECK-INS</span>

                <span className="profile-stat-icon pink">
                  ♡
                </span>

              </div>

              <strong>

                {moodsLoading || moodsError
                  ? "—"
                  : moodEntries.length}

              </strong>

              <p>Total mood check-ins</p>

            </div>

            {/* completed task stats */}
            <div className="profile-stat-card">

              <div className="profile-stat-top">

                <span>TASKS COMPLETED</span>

                <span className="profile-stat-icon purple">
                  ✓
                </span>

              </div>

              <strong>

                {tasksLoading || tasksError
                  ? "—"
                  : completedTasks}

              </strong>

              <p>

                {tasksLoading || tasksError
                  ? "Task progress unavailable"
                  : `Out of ${tasks.length} total tasks`}

              </p>

            </div>

            {/* journal entry stats */}
            <div className="profile-stat-card">

              <div className="profile-stat-top">

                <span>JOURNAL ENTRIES</span>

                <span className="profile-stat-icon rose">
                  ✎
                </span>

              </div>

              <strong>

                {journalsLoading || journalsError
                  ? "—"
                  : journals.length}

              </strong>

              <p>

                {journalsLoading || journalsError
                  ? "Journal progress unavailable"
                  : `${favoriteJournals} favorite entries`}

              </p>

            </div>

          </section>

          {/* task and mood analytics */}
          <section className="profile-analytics-grid">

            {/* task completion card */}
            <div className="profile-panel">

              <div className="profile-panel-heading">

                <div>

                  <p className="profile-panel-eyebrow">
                    PRODUCTIVITY
                  </p>

                  <h3>Task Completion</h3>

                </div>

                <span className="profile-panel-symbol">
                  ✓
                </span>

              </div>

              {tasksLoading ? (

                <div className="profile-chart-empty">
                  <p>Loading task progress...</p>
                </div>

              ) : tasksError ? (

                <div
                  className="profile-chart-empty"
                  role="alert"
                >
                  <p>{tasksError}</p>
                </div>

              ) : (

                <div className="profile-progress-content">

                  {/* displays the task completion circle */}
                  <div
                    className="profile-progress-ring"
                    style={{
                      background: `conic-gradient(
                        #ed65b3 ${completionPercentage}%,
                        rgba(255,255,255,0.08) 0deg
                      )`,
                    }}
                  >

                    <div className="profile-progress-inner">

                      <strong>
                        {completionPercentage}%
                      </strong>

                      <span>Complete</span>

                    </div>

                  </div>

                  {/* displays the task completion details */}
                  <div className="profile-progress-details">

                    <div>

                      <span className="profile-legend-dot completed" />

                      <p>Completed</p>

                      <strong>{completedTasks}</strong>

                    </div>

                    <div>

                      <span className="profile-legend-dot remaining" />

                      <p>Remaining</p>

                      <strong>
                        {tasks.length - completedTasks}
                      </strong>

                    </div>

                    <div>

                      <span className="profile-legend-dot total" />

                      <p>Total tasks</p>

                      <strong>{tasks.length}</strong>

                    </div>

                  </div>

                </div>

              )}

              {!tasksLoading && !tasksError && (

                <p className="profile-panel-note">

                  {tasks.length === 0
                    ? "Add a task to start tracking your progress."
                    : "Your current task list progress."}

                </p>

              )}

            </div>

            {/* mood breakdown card */}
            <div className="profile-panel">

              <div className="profile-panel-heading">

                <div>

                  <p className="profile-panel-eyebrow">
                    WELLNESS
                  </p>

                  <h3>Mood Breakdown</h3>

                </div>

                <span className="profile-panel-symbol">
                  😄
                </span>

              </div>

              {moodsLoading ? (

                <div className="profile-chart-empty">
                  <p>Loading mood breakdown...</p>
                </div>

              ) : moodsError ? (

                <div
                  className="profile-chart-empty"
                  role="alert"
                >
                  <p>Unable to load mood breakdown.</p>
                </div>

              ) : moodEntries.length === 0 ? (

                <div className="profile-chart-empty">

                  <span>🌷</span>

                  <p>
                    Start checking in with your mood to see
                    your personal breakdown.
                  </p>

                </div>

              ) : (

                <div className="profile-mood-breakdown">

                  {/* displays a progress bar for each mood */}
                  {moodCounts.map(mood => {

                    const percentage =
                      (mood.count / moodEntries.length) * 100;

                    return (
                      <div
                        className="profile-mood-row"
                        key={mood.name}
                      >

                        <span className="profile-mood-emoji">
                          {mood.emoji}
                        </span>

                        <span className="profile-mood-name">
                          {mood.name}
                        </span>

                        <div className="profile-mood-track">

                          <div
                            className="profile-mood-fill"
                            style={{
                              width: `${percentage}%`,
                              background: mood.color,
                            }}
                          />

                        </div>

                        <strong>{mood.count}</strong>

                      </div>
                    );
                  })}

                </div>

              )}

              {/* displays the most common mood */}
              {!moodsLoading &&
                !moodsError &&
                moodEntries.length > 0 && (

                  <p className="profile-panel-note">

                    Most common mood:{" "}

                    <strong>
                      {topMood.emoji} {topMood.name}
                    </strong>

                  </p>

                )}

            </div>

          </section>

          {/* recent mood history */}
          <section className="profile-panel profile-history-panel">

            <div className="profile-panel-heading">

              <div>

                <p className="profile-panel-eyebrow">
                  SELF REFLECTION
                </p>

                <h3>Recent Mood History</h3>

              </div>

              <span className="profile-panel-symbol">
                😄
              </span>

            </div>

            {moodsLoading ? (

              <div className="profile-chart-empty">
                <p>Loading mood history...</p>
              </div>

            ) : moodsError ? (

              <div
                className="profile-chart-empty"
                role="alert"
              >
                <p>Unable to load mood history.</p>
              </div>

            ) : moodEntries.length === 0 ? (

              <div className="profile-chart-empty">

                <span>✨</span>

                <p>
                  Your mood history will appear here after
                  you save mood check-ins.
                </p>

              </div>

            ) : (

              <div className="profile-mood-history">

                {/* displays the seven most recent mood entries */}
                {moodEntries
                  .slice(-7)
                  .reverse()
                  .map(([date, mood]) => {

                    const moodInfo = getMood(mood);

                    return (
                      <div
                        className="profile-history-item"
                        key={date}
                      >

                        <span className="profile-history-emoji">
                          {moodInfo?.emoji}
                        </span>

                        <div className="profile-history-info">

                          <strong>{mood}</strong>

                          <span>
                            {formatMoodDate(date)}
                          </span>

                        </div>

                        <span
                          className="profile-history-dot"
                          style={{
                            background: moodInfo?.color,
                          }}
                        />

                      </div>
                    );
                  })}

              </div>

            )}

          </section>

          {/* recent journal entries */}
          <section className="profile-panel profile-journal-panel">

            <div className="profile-panel-heading">

              <div>

                <p className="profile-panel-eyebrow">
                  YOUR THOUGHTS
                </p>

                <h3>Recent Journal Entries</h3>

              </div>

              <span className="profile-panel-symbol">
                ✎
              </span>

            </div>

            {journalsLoading ? (

              <div className="profile-chart-empty">
                <p>Loading journal entries...</p>
              </div>

            ) : journalsError ? (

              <div
                className="profile-chart-empty"
                role="alert"
              >
                <p>{journalsError}</p>
              </div>

            ) : (

              <>

                {/* checks if there are entries for today */}
                {todayJournals.length === 0 && (

                  <div className="profile-chart-empty">

                    <span>📖</span>

                    <p>No journal entries for today.</p>

                  </div>

                )}

                {/* displays todays journal entries */}
                {todayJournals.length > 0 && (

                  <div className="profile-journal-list">

                    {todayJournals.map(renderJournalEntry)}

                  </div>

                )}

                {/* allows the user to view older entries */}
                {olderJournals.length > 0 && (

                  <button
                    type="button"
                    className="profile-journal-toggle"
                    aria-expanded={showOlderJournals}
                    onClick={() =>
                      setShowOlderJournals(
                        previous => !previous
                      )
                    }
                  >

                    {showOlderJournals
                      ? "See Less"
                      : "See More"}

                    <span
                      className={`profile-toggle-arrow ${
                        showOlderJournals ? "expanded" : ""
                      }`}
                      aria-hidden="true"
                    />

                  </button>

                )}

                {/* displays the three most recent older entries */}
                {showOlderJournals &&
                  olderJournals.length > 0 && (

                    <div className="profile-journal-list profile-older-journals">

                      {olderJournals.map(renderJournalEntry)}

                    </div>

                  )}

              </>

            )}

          </section>

        </main>

      </div>

      {/* footer at the bottom of the profile */}
      <footer className="profile-footer">

        <span></span>

        LYFE CHECK — Small steps. Real progress. Better days.

        <span></span>

      </footer>

    </div>
  );
}

export default Profile;