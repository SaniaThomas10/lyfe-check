
import { useEffect, useMemo, useState } from "react";
import {
  getJournalMoodEmoji,
  type JournalEntry,
} from "../lib/journalMoods";
import "./Profile.css";

// defines the information stored for each task
type Task = {
  id: string;
  text: string;
  completed: boolean;
};

// defines the information stored for each calendar event
type CalendarEvent = {
  id: string;
  date: string;
  title: string;
  time?: string;
};

// the different moods a user can select
type MoodName = "Amazing" | "Good" | "Okay" | "Low" | "Stressed";

// stores the mood selected for each date
type MoodHistory = Record<string, MoodName>;

// personal information displayed on the profile
const USER = {
  name: "Sania Thomas",
  email: "s.thomas26@ncf.edu",
  school: "New College of Florida",
};

// keys used to get the saved data from local storage
const STORAGE_KEYS = {
  tasks: "lyfe-check-tasks",
  moods: "lyfe-check-moods",
  journal: "lyfe-check-journal",
  events: "lyfe-check-events",
};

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

// gets the saved data from local storage
// uses the fallback value if there is no saved data
function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

// gets today's date in year-month-day format
function getTodayKey() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// finds the emoji and color for the selected mood
function getMood(name: string) {
  return MOODS.find((mood) => mood.name === name);
}

function Profile() {

  // gets the tasks saved in local storage
  const [tasks, setTasks] = useState<Task[]>(() =>
    readStorage(STORAGE_KEYS.tasks, [])
  );

  // gets the user's saved moods
  const [moods, setMoods] = useState<MoodHistory>(() =>
    readStorage(STORAGE_KEYS.moods, {})
  );

  // gets the user's saved journal entries
  const [journals, setJournals] = useState<JournalEntry[]>(() =>
    readStorage(STORAGE_KEYS.journal, [])
  );

  // gets the user's saved calendar events
  const [events, setEvents] = useState<CalendarEvent[]>(() =>
    readStorage(STORAGE_KEYS.events, [])
  );

  // keeps track of whether older journal entries are showing
  const [showOlderJournals, setShowOlderJournals] =
    useState(false);

  // updates the profile when saved data changes
  useEffect(() => {
    function refreshData() {
      setTasks(readStorage(STORAGE_KEYS.tasks, []));
      setMoods(readStorage(STORAGE_KEYS.moods, {}));
      setJournals(readStorage(STORAGE_KEYS.journal, []));
      setEvents(readStorage(STORAGE_KEYS.events, []));
    }

    // refreshes the data when returning to the page
    window.addEventListener("storage", refreshData);
    window.addEventListener("focus", refreshData);

    // removes the event listeners when leaving the page
    return () => {
      window.removeEventListener("storage", refreshData);
      window.removeEventListener("focus", refreshData);
    };
  }, []);

  // gets the saved mood entries and sorts them by date
  const moodEntries = useMemo(
    () =>
      Object.entries(moods)
        .filter(([date, mood]) => {
          return (
            /^\d{4}-\d{2}-\d{2}$/.test(date) &&
            MOODS.some((item) => item.name === mood)
          );
        })
        .sort(([a], [b]) => a.localeCompare(b)),
    [moods]
  );

  // counts how many tasks have been completed
  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;

  // calculates the percentage of completed tasks
  const completionPercentage =
    tasks.length > 0
      ? Math.round((completedTasks / tasks.length) * 100)
      : 0;

  // counts how many times each mood was selected
  const moodCounts = MOODS.map((mood) => ({
    ...mood,
    count: moodEntries.filter(
      ([, savedMood]) => savedMood === mood.name
    ).length,
  }));

  // finds the mood that was selected the most
  const topMood = [...moodCounts].sort(
    (a, b) => b.count - a.count
  )[0];

  // counts how many journal entries are favorited
  const favoriteJournals = journals.filter(
    (entry) => entry.favorite
  ).length;

  // gets the mood selected for today
  const todayMood = moods[getTodayKey()];

  // gets the next 4 upcoming events
  // sorts the events by date and time
  const upcomingEvents = events
    .filter((event) => event.date >= getTodayKey())
    .sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);

      if (dateCompare !== 0) return dateCompare;

      return (a.time || "").localeCompare(b.time || "");
    })
    .slice(0, 4);

  // sorts the journal entries from newest to oldest
  const sortedJournals = [...journals].sort(
    (a, b) =>
      new Date(b.date).getTime() -
      new Date(a.date).getTime()
  );

  // gets the beginning of today's date
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  // gets the beginning of tomorrow's date
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);

  // gets all journal entries written today
  const todayJournals = sortedJournals.filter(
    (entry) => {
      const entryDate = new Date(entry.date);

      return (
        entryDate >= todayStart &&
        entryDate < tomorrowStart
      );
    }
  );

  // gets the 3 most recent entries from previous days
  const olderJournals = sortedJournals
    .filter(
      (entry) => new Date(entry.date) < todayStart
    )
    .slice(0, 3);

  // gets the user's initials for the profile picture
  const initials = USER.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  // formats the date to make it easier to read
  function formatDate(date: string) {
    const parsed = new Date(`${date}T00:00:00`);

    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  // converts the event time into a 12 hour format
  function formatEventTime(time?: string) {
    if (!time) return "All day";

    const [hours, minutes] = time.split(":").map(Number);
    const hour = hours % 12 || 12;

    return `${hour}:${String(minutes).padStart(2, "0")} ${
      hours >= 12 ? "PM" : "AM"
    }`;
  }

  return (
    <div className="profile-page">

      {/* profile page heading */}
      <header className="profile-heading">
        <div>
          <p className="profile-eyebrow">YOUR PERSONAL SPACE</p>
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

      {/* main layout for the profile page */}
      <div className="profile-layout">

        {/* left side of the profile page */}
        <aside className="profile-sidebar">

          {/* user's personal information */}
          <section className="profile-user-card">

            {/* profile picture using the user's initials */}
            <div className="profile-avatar">
              {initials}
            </div>

            <h2>{USER.name}</h2>

            <p className="profile-email">
              {USER.email}
            </p>

            {/* user's school information */}
            <div className="profile-school">
              <span>🎓</span>
              {USER.school}
            </div>

            <div className="profile-member-label">
              LYFE CHECK MEMBER
            </div>

            <div className="profile-user-divider" />

            {/* displays the total tasks, entries and check-ins */}
            <div className="profile-user-stats">

              <div>
                <strong>{tasks.length}</strong>
                <span>Tasks</span>
              </div>

              <div>
                <strong>{journals.length}</strong>
                <span>Entries</span>
              </div>

              <div>
                <strong>{moodEntries.length}</strong>
                <span>Check-ins</span>
              </div>

            </div>
          </section>

          {/* today's mood card */}
          <section className="profile-side-card">

            <div className="profile-section-heading">
              <div>
                <span className="profile-section-icon"></span>
                <h3>Today's Mood</h3>
              </div>
            </div>

            {/* displays today's mood if one was selected */}
            {todayMood ? (
              <div className="profile-today-mood">
                <span className="profile-today-emoji">
                  {getMood(todayMood)?.emoji}
                </span>

                <div>
                  <strong>{todayMood}</strong>
                  <span>Your mood check-in is saved!</span>
                </div>
              </div>
            ) : (
              // displays a message if no mood was selected today
              <div className="profile-empty-small">
                <span>🌸</span>
                <p>
                  No mood check-in saved for today yet.
                </p>
              </div>
            )}

          </section>

          {/* upcoming events from the calendar */}
          <section className="profile-side-card">

            <div className="profile-section-heading">
              <div>
                <span className="profile-section-icon">▦</span>
                <h3>Upcoming Events</h3>
              </div>

              {/* number of upcoming events being displayed */}
              <span className="profile-count">
                {upcomingEvents.length}
              </span>
            </div>

            {/* checks if there are any upcoming events */}
            {upcomingEvents.length === 0 ? (
              <div className="profile-empty-small">
                <span>📅</span>
                <p>No upcoming events scheduled.</p>
              </div>
            ) : (
              <div className="profile-event-list">

                {/* goes through each upcoming event */}
                {upcomingEvents.map((event) => (
                  <div
                    className="profile-event"
                    key={event.id}
                  >

                    {/* displays the month and day of the event */}
                    <div className="profile-event-date">
                      <span>
                        {new Date(
                          `${event.date}T00:00:00`
                        ).toLocaleDateString("en-US", {
                          month: "short",
                        })}
                      </span>

                      <strong>
                        {new Date(
                          `${event.date}T00:00:00`
                        ).getDate()}
                      </strong>
                    </div>

                    {/* displays the event name and time */}
                    <div className="profile-event-info">
                      <strong>{event.title}</strong>
                      <span>
                        {formatEventTime(event.time)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </section>

        </aside>

        {/* right side of the profile page */}
        <main className="profile-main">

          {/* progress section heading */}
          <div className="profile-content-heading">
            <div>
              <h2>Your Progress</h2>
              <p>
                A little overview of how things are going.
              </p>
            </div>

            {/* displays the current month and year */}
            <span className="profile-date-label">
              {new Date().toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>

          {/* cards that display the user's overall progress */}
          <section className="profile-stat-grid">

            {/* total mood check-ins */}
            <div className="profile-stat-card">
              <div className="profile-stat-top">
                <span>MOOD CHECK-INS</span>
                <span className="profile-stat-icon pink">😄</span>
              </div>

              <strong>{moodEntries.length}</strong>
              <p>Total mood entries</p>
            </div>

            {/* percentage of completed tasks */}
            <div className="profile-stat-card">
              <div className="profile-stat-top">
                <span>TASK PROGRESS</span>
                <span className="profile-stat-icon purple">✓</span>
              </div>

              <strong>{completionPercentage}%</strong>
              <p>
                {completedTasks} of {tasks.length} completed
              </p>
            </div>

            {/* total journal entries and favorites */}
            <div className="profile-stat-card">
              <div className="profile-stat-top">
                <span>JOURNAL ENTRIES</span>
                <span className="profile-stat-icon rose">✎</span>
              </div>

              <strong>{journals.length}</strong>
              <p>{favoriteJournals} favorites saved</p>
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

                <span className="profile-panel-symbol">✓</span>
              </div>

              <div className="profile-progress-content">

                {/* circular chart that fills based on completed tasks */}
                <div
                  className="profile-progress-ring"
                  style={{
                    background: `conic-gradient(
                      #ed65b3 ${completionPercentage * 3.6}deg,
                      rgba(255,255,255,0.08) 0deg
                    )`,
                  }}
                >
                  {/* percentage displayed inside the circle */}
                  <div className="profile-progress-inner">
                    <strong>{completionPercentage}%</strong>
                    <span>Complete</span>
                  </div>
                </div>

                {/* displays the completed, remaining and total tasks */}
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

              <p className="profile-panel-note">
                Your current task list progress.
              </p>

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

                <span className="profile-panel-symbol">😄</span>
              </div>

              {/* checks if the user has any saved moods */}
              {moodEntries.length === 0 ? (
                <div className="profile-chart-empty">
                  <span>🌷</span>
                  <p>
                    Start checking in with your mood to see
                    your personal breakdown.
                  </p>
                </div>
              ) : (
                <div className="profile-mood-breakdown">

                  {/* creates a progress bar for each mood */}
                  {moodCounts.map((mood) => {

                    // calculates the percentage for each mood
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

                        {/* fills the bar based on the mood percentage */}
                        <div className="profile-mood-track">
                          <div
                            className="profile-mood-fill"
                            style={{
                              width: `${percentage}%`,
                              background: mood.color,
                            }}
                          />
                        </div>

                        {/* number of times the mood was selected */}
                        <strong>{mood.count}</strong>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* displays the user's most common mood */}
              {moodEntries.length > 0 && (
                <p className="profile-panel-note">
                  Most common mood:{" "}
                  <strong>
                    {topMood.emoji} {topMood.name}
                  </strong>
                </p>
              )}

            </div>

          </section>

          {/* recent mood history card */}
          <section className="profile-panel profile-history-panel">

            <div className="profile-panel-heading">
              <div>
                <p className="profile-panel-eyebrow">
                  SELF REFLECTION
                </p>
                <h3>Recent Mood History</h3>
              </div>

              <span className="profile-panel-symbol">😄</span>
            </div>

            {/* displays a message if there is no mood history */}
            {moodEntries.length === 0 ? (
              <div className="profile-chart-empty">
                <span>✨</span>
                <p>
                  Your mood history will appear here after
                  you save mood check-ins.
                </p>
              </div>
            ) : (
              <div className="profile-mood-history">

                {/* displays the 7 most recent mood entries */}
                {moodEntries
                  .slice(-7)
                  .reverse()
                  .map(([date, mood]) => {

                    // gets the information for the saved mood
                    const moodInfo = getMood(mood);

                    return (
                      <div
                        className="profile-history-item"
                        key={date}
                      >

                        {/* emoji for the selected mood */}
                        <span className="profile-history-emoji">
                          {moodInfo?.emoji}
                        </span>

                        {/* displays the mood and the date it was saved */}
                        <div className="profile-history-info">
                          <strong>{mood}</strong>
                          <span>{formatDate(date)}</span>
                        </div>

                        {/* colored dot that matches the mood */}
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

          {/* recent journal entries card */}
          <section className="profile-panel profile-journal-panel">

            <div className="profile-panel-heading">
              <div>
                <p className="profile-panel-eyebrow">
                  YOUR THOUGHTS
                </p>
                <h3>Recent Journal Entries</h3>
              </div>

              <span className="profile-panel-symbol">✎</span>
            </div>

            {/* displays a message if there are no entries for today */}
            {todayJournals.length === 0 && (
              <div className="profile-chart-empty">
                <span>📖</span>
                <p>No journal entries for today.</p>
              </div>
            )}

            {/* displays all journal entries written today */}
            {todayJournals.length > 0 && (
              <div className="profile-journal-list">

                {/* goes through each of today's journal entries */}
                {todayJournals.map((entry) => (
                  <article
                    className="profile-journal-entry"
                    key={entry.id}
                  >

                    {/* journal title and favorite star */}
                    <div className="profile-journal-entry-top">
                      <h4>{entry.title}</h4>

                      {/* only shows the star if the entry is favorited */}
                      {entry.favorite && (
                        <span className="profile-favorite">
                          ★
                        </span>
                      )}
                    </div>

                    {/* displays the mood associated with this journal entry */}
                    {entry.mood && (
                      <div className="profile-journal-mood">
                        <span aria-hidden="true">
                          {getJournalMoodEmoji(entry.mood)}
                        </span>

                        <span>{entry.mood}</span>
                      </div>
                    )}

                    {/* displays what the user wrote */}
                    <p>{entry.content}</p>

                    {/* displays the date the entry was written */}
                    <time>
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
                ))}

              </div>
            )}

            {/* only shows the see more button if older entries exist */}
            {olderJournals.length > 0 && (
              <button
                type="button"
                className="profile-journal-toggle"
                aria-expanded={showOlderJournals}
                onClick={() =>
                  setShowOlderJournals(
                    (previous) => !previous
                  )
                }
              >

                {/* changes the text when the button is clicked */}
                {showOlderJournals
                  ? "See Less"
                  : "See More"}

                {/* changes the direction of the dropdown arrow */}
                <span
                  className={`profile-toggle-arrow ${
                    showOlderJournals ? "expanded" : ""
                  }`}
                  aria-hidden="true"
                />

              </button>
            )}

            {/* displays the 3 most recent older entries under the button */}
            {showOlderJournals && olderJournals.length > 0 && (
              <div className="profile-journal-list profile-older-journals">

                {/* goes through the older journal entries */}
                {olderJournals.map((entry) => (
                  <article
                    className="profile-journal-entry"
                    key={entry.id}
                  >

                    {/* journal title and favorite star */}
                    <div className="profile-journal-entry-top">
                      <h4>{entry.title}</h4>

                      {/* only shows the star if the entry is favorited */}
                      {entry.favorite && (
                        <span className="profile-favorite">
                          ★
                        </span>
                      )}
                    </div>

                    {/* displays the mood associated with this journal entry */}
                    {entry.mood && (
                      <div className="profile-journal-mood">
                        <span aria-hidden="true">
                          {getJournalMoodEmoji(entry.mood)}
                        </span>

                        <span>{entry.mood}</span>
                      </div>
                    )}

                    {/* displays what the user wrote */}
                    <p>{entry.content}</p>

                    {/* displays the date the entry was written */}
                    <time>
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
                ))}

              </div>
            )}

          </section>

        </main>
      </div>

      {/* footer at the bottom of the profile page */}
      <footer className="profile-footer">
        <span></span>
        LYFE CHECK — Small steps. Real progress. Better days.
        <span></span>
      </footer>

    </div>
  );
}

export default Profile;
