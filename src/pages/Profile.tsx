
import { useEffect, useMemo, useState } from "react";
import "./Profile.css";

type Task = {
  id: string;
  text: string;
  completed: boolean;
};

type JournalEntry = {
  id: string;
  title: string;
  content: string;
  date: string;
  favorite: boolean;
};

type CalendarEvent = {
  id: string;
  date: string;
  title: string;
  time?: string;
};

type MoodName = "Amazing" | "Good" | "Okay" | "Low" | "Stressed";

type MoodHistory = Record<string, MoodName>;

const USER = {
  name: "Sania Thomas",
  email: "s.thomas26@ncf.edu",
  school: "New College of Florida",
};

const STORAGE_KEYS = {
  tasks: "lyfe-check-tasks",
  moods: "lyfe-check-moods",
  journal: "lyfe-check-journal",
  events: "lyfe-check-events",
};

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

function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getTodayKey() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getMood(name: string) {
  return MOODS.find((mood) => mood.name === name);
}

function Profile() {
  const [tasks, setTasks] = useState<Task[]>(() =>
    readStorage(STORAGE_KEYS.tasks, [])
  );

  const [moods, setMoods] = useState<MoodHistory>(() =>
    readStorage(STORAGE_KEYS.moods, {})
  );

  const [journals, setJournals] = useState<JournalEntry[]>(() =>
    readStorage(STORAGE_KEYS.journal, [])
  );

  const [events, setEvents] = useState<CalendarEvent[]>(() =>
    readStorage(STORAGE_KEYS.events, [])
  );

  // Refresh the profile when data changes in another page or tab.
  useEffect(() => {
    function refreshData() {
      setTasks(readStorage(STORAGE_KEYS.tasks, []));
      setMoods(readStorage(STORAGE_KEYS.moods, {}));
      setJournals(readStorage(STORAGE_KEYS.journal, []));
      setEvents(readStorage(STORAGE_KEYS.events, []));
    }

    window.addEventListener("storage", refreshData);
    window.addEventListener("focus", refreshData);

    return () => {
      window.removeEventListener("storage", refreshData);
      window.removeEventListener("focus", refreshData);
    };
  }, []);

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

  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;

  const completionPercentage =
    tasks.length > 0
      ? Math.round((completedTasks / tasks.length) * 100)
      : 0;

  const moodCounts = MOODS.map((mood) => ({
    ...mood,
    count: moodEntries.filter(
      ([, savedMood]) => savedMood === mood.name
    ).length,
  }));

  const topMood = [...moodCounts].sort(
    (a, b) => b.count - a.count
  )[0];

  const favoriteJournals = journals.filter(
    (entry) => entry.favorite
  ).length;

  const todayMood = moods[getTodayKey()];

  const upcomingEvents = events
    .filter((event) => event.date >= getTodayKey())
    .sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);

      if (dateCompare !== 0) return dateCompare;

      return (a.time || "").localeCompare(b.time || "");
    })
    .slice(0, 4);

  const recentJournals = [...journals]
    .sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
    )
    .slice(0, 3);

  const initials = USER.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  function formatDate(date: string) {
    const parsed = new Date(`${date}T00:00:00`);

    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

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

      {/* Page heading */}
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
          <span>✦</span>
          <span>♡</span>
          <span>✧</span>
        </div>
      </header>

      {/* Main profile layout */}
      <div className="profile-layout">

        {/* LEFT COLUMN */}
        <aside className="profile-sidebar">

          {/* User information card */}
          <section className="profile-user-card">

            <div className="profile-avatar">
              {initials}
            </div>

            <h2>{USER.name}</h2>

            <p className="profile-email">
              {USER.email}
            </p>

            <div className="profile-school">
              <span>🎓</span>
              {USER.school}
            </div>

            <div className="profile-member-label">
              LYFE CHECK MEMBER
            </div>

            <div className="profile-user-divider" />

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

          {/* Today's mood */}
          <section className="profile-side-card">

            <div className="profile-section-heading">
              <div>
                <span className="profile-section-icon">♡</span>
                <h3>Today's Mood</h3>
              </div>
            </div>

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
              <div className="profile-empty-small">
                <span>🌸</span>
                <p>
                  No mood check-in saved for today yet.
                </p>
              </div>
            )}

          </section>

          {/* Upcoming calendar events */}
          <section className="profile-side-card">

            <div className="profile-section-heading">
              <div>
                <span className="profile-section-icon">▦</span>
                <h3>Upcoming Events</h3>
              </div>

              <span className="profile-count">
                {upcomingEvents.length}
              </span>
            </div>

            {upcomingEvents.length === 0 ? (
              <div className="profile-empty-small">
                <span>📅</span>
                <p>No upcoming events scheduled.</p>
              </div>
            ) : (
              <div className="profile-event-list">
                {upcomingEvents.map((event) => (
                  <div
                    className="profile-event"
                    key={event.id}
                  >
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

        {/* RIGHT COLUMN */}
        <main className="profile-main">

          {/* Analytics heading */}
          <div className="profile-content-heading">
            <div>
              <h2>Your Progress</h2>
              <p>
                A little overview of how things are going.
              </p>
            </div>

            <span className="profile-date-label">
              {new Date().toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </span>
          </div>

          {/* Stat cards */}
          <section className="profile-stat-grid">

            <div className="profile-stat-card">
              <div className="profile-stat-top">
                <span>MOOD CHECK-INS</span>
                <span className="profile-stat-icon pink">♡</span>
              </div>

              <strong>{moodEntries.length}</strong>
              <p>Total mood entries</p>
            </div>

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

            <div className="profile-stat-card">
              <div className="profile-stat-top">
                <span>JOURNAL ENTRIES</span>
                <span className="profile-stat-icon rose">✎</span>
              </div>

              <strong>{journals.length}</strong>
              <p>{favoriteJournals} favorites saved</p>
            </div>

          </section>

          {/* Analytics cards */}
          <section className="profile-analytics-grid">

            {/* Task progress */}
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

                <div
                  className="profile-progress-ring"
                  style={{
                    background: `conic-gradient(
                      #ed65b3 ${completionPercentage * 3.6}deg,
                      rgba(255,255,255,0.08) 0deg
                    )`,
                  }}
                >
                  <div className="profile-progress-inner">
                    <strong>{completionPercentage}%</strong>
                    <span>Complete</span>
                  </div>
                </div>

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

            {/* Mood breakdown */}
            <div className="profile-panel">

              <div className="profile-panel-heading">
                <div>
                  <p className="profile-panel-eyebrow">
                    WELLNESS
                  </p>
                  <h3>Mood Breakdown</h3>
                </div>

                <span className="profile-panel-symbol">♡</span>
              </div>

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
                  {moodCounts.map((mood) => {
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

          {/* Recent mood history */}
          <section className="profile-panel profile-history-panel">

            <div className="profile-panel-heading">
              <div>
                <p className="profile-panel-eyebrow">
                  SELF REFLECTION
                </p>
                <h3>Recent Mood History</h3>
              </div>

              <span className="profile-panel-symbol">♡</span>
            </div>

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
                          <span>{formatDate(date)}</span>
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

          {/* Recent journal entries */}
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

            {recentJournals.length === 0 ? (
              <div className="profile-chart-empty">
                <span>📖</span>
                <p>
                  Your journal entries will show up here
                  once you start writing.
                </p>
              </div>
            ) : (
              <div className="profile-journal-list">
                {recentJournals.map((entry) => (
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

                    <p>{entry.content}</p>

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

      {/* Footer */}
      <footer className="profile-footer">
        <span>✦</span>
        LYFE CHECK — Small steps. Real progress. Better days.
        <span>✦</span>
      </footer>

    </div>
  );
}

export default Profile;
