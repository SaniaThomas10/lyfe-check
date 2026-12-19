
import { useState, useRef } from "react";
import {
  formatDate,
  parseDate,
  displayTime,
  getWeekStart,
  createEvent,
  updateEvent,
  removeEvent,
  useCalendarEvents,
  notifyEventsChanged,
  type CalendarEvent,
} from "../lib/calendarEvents";
import "./Calendar.css";

// defines the available calendar views
type CalendarView = "month" | "week";

function Calendar() {

  // gets todays date
  const today = new Date();
  const todayString = formatDate(today);

  // stores the selected calendar date
  const [selectedDate, setSelectedDate] =
    useState(todayString);

  // stores the month currently displayed
  const [currentDate, setCurrentDate] =
    useState(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        1
      )
    );

  // stores the selected calendar view
  const [view, setView] =
    useState<CalendarView>("month");

  // gets the users calendar events from supabase
  const {
    events,
    loading,
    error,
    loadEvents,
  } = useCalendarEvents();

  // controls whether the event form is displayed
  const [showForm, setShowForm] = useState(false);

  // stores the event information entered by the user
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState(todayString);
  const [eventTime, setEventTime] = useState("");

  // stores the id of the event being edited
  const [editingId, setEditingId] =
    useState<string | null>(null);

  // stores any errors saving or deleting events
  const [actionError, setActionError] = useState("");

  // keeps track of whether an event is being updated
  const [busy, setBusy] = useState(false);

  // prevents multiple event requests at the same time
  const busyRef = useRef(false);

  // navigates to the previous or next month or week
  function navigate(amount: number) {

    if (view === "month") {

      setCurrentDate(previous =>
        new Date(
          previous.getFullYear(),
          previous.getMonth() + amount,
          1
        )
      );

    } else {

      const date = parseDate(selectedDate);

      date.setDate(
        date.getDate() + amount * 7
      );

      setSelectedDate(formatDate(date));

      setCurrentDate(
        new Date(
          date.getFullYear(),
          date.getMonth(),
          1
        )
      );
    }
  }

  // returns the calendar to today
  function goToToday() {

    const now = new Date();

    setSelectedDate(formatDate(now));

    setCurrentDate(
      new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      )
    );
  }

  // selects a calendar day
  function chooseDate(date: Date) {

    setSelectedDate(formatDate(date));

    setCurrentDate(
      new Date(
        date.getFullYear(),
        date.getMonth(),
        1
      )
    );
  }

  // opens the form for a new event
  function startNewEvent() {

    if (busyRef.current) return;

    setEditingId(null);
    setEventTitle("");
    setEventDate(selectedDate);
    setEventTime("");
    setActionError("");
    setShowForm(true);
  }

  // opens the form for an existing event
  function startEditEvent(event: CalendarEvent) {

    if (busyRef.current) return;

    setEditingId(event.id);
    setEventTitle(event.title);
    setEventDate(event.date);

    // removes the seconds returned by supabase
    setEventTime(event.time?.slice(0, 5) || "");

    setActionError("");
    setShowForm(true);
  }

  // closes the event form
  function closeForm() {

    if (busyRef.current) return;

    setShowForm(false);
    setEditingId(null);
    setActionError("");
  }

  // creates or updates a calendar event
  async function saveEvent() {

    if (
      busyRef.current ||
      !eventTitle.trim() ||
      !eventDate
    ) {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setActionError("");

    try {

      // stores the information being saved
      const event = {
        title: eventTitle.trim(),
        date: eventDate,
        time: eventTime || null,
      };

      // updates an existing event or creates a new one
      if (editingId) {
        await updateEvent(editingId, event);
      } else {
        await createEvent(event);
      }

      // displays the date of the saved event
      chooseDate(parseDate(eventDate));

      // clears the form after saving
      setShowForm(false);
      setEditingId(null);
      setEventTitle("");
      setEventTime("");

      // refreshes the calendar events
      notifyEventsChanged();

    } catch (error) {

      // keeps the form open if saving fails
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to save calendar event."
      );

    } finally {

      busyRef.current = false;
      setBusy(false);
    }
  }

  // deletes a calendar event
  async function deleteEvent(id: string) {

    if (busyRef.current) return;

    // makes sure the user wants to delete the event
    if (
      !window.confirm(
        "Are you sure you want to delete this event?"
      )
    ) {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setActionError("");

    try {

      await removeEvent(id);

      // refreshes the calendar events
      notifyEventsChanged();

    } catch (error) {

      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to delete calendar event."
      );

    } finally {

      busyRef.current = false;
      setBusy(false);
    }
  }

  // gets information about the displayed month
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay =
    new Date(year, month, 1).getDay();

  const daysInMonth =
    new Date(year, month + 1, 0).getDate();

  // creates the cells for the monthly calendar
  const monthCells: (Date | null)[] = [
    ...Array(firstDay).fill(null),

    ...Array.from(
      { length: daysInMonth },
      (_, index) =>
        new Date(year, month, index + 1)
    ),
  ];

  // fills the remaining empty calendar cells
  while (monthCells.length % 7 !== 0) {
    monthCells.push(null);
  }

  // gets the beginning of the selected week
  const weekStart =
    getWeekStart(parseDate(selectedDate));

  // creates the seven days in the selected week
  const weekDays = Array.from(
    { length: 7 },
    (_, index) => {

      const date = new Date(weekStart);

      date.setDate(date.getDate() + index);

      return date;
    }
  );

  // gets the events for the selected date
  const selectedDayEvents = events.filter(
    event => event.date === selectedDate
  );

  const selectedDateObject =
    parseDate(selectedDate);

  // formats the displayed month and year
  const monthTitle =
    currentDate.toLocaleDateString(
      "en-US",
      {
        month: "long",
        year: "numeric",
      }
    );

  // displays an individual calendar date
  function renderDay(date: Date) {

    const dateString = formatDate(date);

    // gets the events for this date
    const dayEvents = events.filter(
      event => event.date === dateString
    );

    const isSelected =
      dateString === selectedDate;

    const isToday =
      dateString === todayString;

    return (
      <button
        key={dateString}
        type="button"
        className={[
          "calendar-page-day",
          isSelected ? "selected" : "",
          isToday ? "today" : "",
        ].join(" ")}
        onClick={() => chooseDate(date)}
        aria-label={date.toDateString()}
        aria-pressed={isSelected}
      >

        <span className="calendar-page-day-number">
          {date.getDate()}
        </span>

        <div className="calendar-page-day-events">

          {/* displays the first three events for the day */}
          {dayEvents.slice(0, 3).map(event => (

            <span
              key={event.id}
              className="calendar-page-event-pill"
              title={`${displayTime(event.time)} ${event.title}`}
            >

              <span className="calendar-page-event-dot" />

              <span className="calendar-page-event-label">
                {displayTime(event.time)} {event.title}
              </span>

            </span>

          ))}

          {/* displays the number of additional events */}
          {dayEvents.length > 3 && (
            <span className="calendar-page-more">
              +{dayEvents.length - 3} more
            </span>
          )}

        </div>

      </button>
    );
  }

  return (
    <div className="calendar-page">

      {/* calendar page heading */}
      <div className="calendar-page-header">

        <div className="calendar-page-heading">

          <h1>Calendar</h1>

          <p>
            {loading
              ? "Loading your events..."
              : error
                ? "Calendar events unavailable"
                : `${events.length} ${
                    events.length === 1
                      ? "event"
                      : "events"
                  } scheduled`}
          </p>

        </div>

        {/* calendar navigation and controls */}
        <div className="calendar-page-controls">

          <div className="calendar-view-toggle">

            <button
              type="button"
              className={
                view === "month" ? "active" : ""
              }
              onClick={() => setView("month")}
              aria-pressed={view === "month"}
            >
              Month
            </button>

            <button
              type="button"
              className={
                view === "week" ? "active" : ""
              }
              onClick={() => setView("week")}
              aria-pressed={view === "week"}
            >
              Week
            </button>

          </div>

          <button
            type="button"
            className="calendar-today-button"
            onClick={goToToday}
          >
            Today
          </button>

          <button
            type="button"
            className="calendar-new-event-button"
            onClick={startNewEvent}
            disabled={busy || loading || !!error}
          >
            + New Event
          </button>

        </div>

      </div>

      {/* displays an error if the events could not be loaded */}
      {error && (
        <div
          className="calendar-sidebar-empty"
          role="alert"
        >

          <p>{error}</p>

          <button
            type="button"
            onClick={loadEvents}
          >
            Try Again
          </button>

        </div>
      )}

      {/* main calendar layout */}
      <div className="calendar-page-layout">

        {/* calendar grid */}
        <section className="calendar-page-main">

          <div className="calendar-page-month-header">

            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Previous period"
            >
              ‹
            </button>

            <h2>
              {view === "month"
                ? monthTitle
                : `${weekDays[0].toLocaleDateString(
                    "en-US",
                    {
                      month: "short",
                      day: "numeric",
                    }
                  )} – ${weekDays[6].toLocaleDateString(
                    "en-US",
                    {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    }
                  )}`}
            </h2>

            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="Next period"
            >
              ›
            </button>

          </div>

          {/* weekday headings */}
          <div className="calendar-page-weekdays">

            {[
              "Sun",
              "Mon",
              "Tue",
              "Wed",
              "Thu",
              "Fri",
              "Sat",
            ].map(day => (
              <div key={day}>{day}</div>
            ))}

          </div>

          {/* displays the monthly or weekly calendar */}
          <div
            className={[
              "calendar-page-grid",
              view === "week" ? "week-view" : "",
            ].join(" ")}
          >

            {view === "month"
              ? monthCells.map((date, index) =>
                  date
                    ? renderDay(date)
                    : (
                        <div
                          key={`empty-${index}`}
                          className="calendar-page-empty"
                        />
                      )
                )
              : weekDays.map(date => renderDay(date))}

          </div>

        </section>

        {/* selected day and saved events */}
        <aside className="calendar-page-sidebar">

          <section className="calendar-selected-card">

            <p className="calendar-sidebar-label">
              SELECTED DAY
            </p>

            <h2>
              {selectedDateObject.toLocaleDateString(
                "en-US",
                { weekday: "long" }
              )}
            </h2>

            <h3>
              {selectedDateObject.toLocaleDateString(
                "en-US",
                {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                }
              )}
            </h3>

            {selectedDate === todayString && (
              <span className="calendar-today-tag">
                Today
              </span>
            )}

            <button
              type="button"
              className="calendar-sidebar-add"
              onClick={startNewEvent}
              disabled={busy || loading || !!error}
            >
              + Add Event
            </button>

          </section>

          {/* displays the events for the selected date */}
          <div className="calendar-sidebar-events">

            <p className="calendar-sidebar-label">
              EVENTS ({loading || error
                ? "—"
                : selectedDayEvents.length})
            </p>

            {!showForm && actionError && (
              <p
                className="calendar-sidebar-empty"
                role="alert"
              >
                {actionError}
              </p>
            )}

            {loading ? (

              <div className="calendar-sidebar-empty">
                Loading your events...
              </div>

            ) : error ? (

              <div className="calendar-sidebar-empty">
                Unable to load events.
              </div>

            ) : selectedDayEvents.length === 0 ? (

              <div className="calendar-sidebar-empty">
                No events scheduled for this day.
              </div>

            ) : (

              selectedDayEvents.map(event => (

                <div
                  key={event.id}
                  className="calendar-sidebar-event"
                >

                  <div className="calendar-sidebar-event-info">

                    <strong>{event.title}</strong>

                    <span>
                      {displayTime(event.time)}
                    </span>

                  </div>

                  <div className="calendar-sidebar-event-actions">

                    <button
                      type="button"
                      onClick={() => startEditEvent(event)}
                      aria-label={`Edit ${event.title}`}
                      disabled={busy}
                    >
                      ✎
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteEvent(event.id)}
                      aria-label={`Delete ${event.title}`}
                      disabled={busy}
                    >
                      ×
                    </button>

                  </div>

                </div>

              ))

            )}

          </div>

        </aside>

      </div>

      {/* form for creating or editing an event */}
      {showForm && (

        <div
          className="calendar-modal-backdrop"
          onClick={closeForm}
        >

          <div
            className="calendar-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-modal-title"
            onClick={event => event.stopPropagation()}
          >

            <div className="calendar-modal-header">

              <h2 id="calendar-modal-title">
                {editingId ? "Edit Event" : "New Event"}
              </h2>

              <button
                type="button"
                onClick={closeForm}
                aria-label="Close dialog"
                disabled={busy}
              >
                ×
              </button>

            </div>

            <form
              onSubmit={event => {
                event.preventDefault();
                saveEvent();
              }}
            >

              <label htmlFor="calendar-event-title">
                Event Title
              </label>

              <input
                id="calendar-event-title"
                type="text"
                placeholder="Enter event title"
                value={eventTitle}
                onChange={event =>
                  setEventTitle(event.target.value)
                }
                maxLength={200}
                disabled={busy}
                required
              />

              <label htmlFor="calendar-event-date">
                Date
              </label>

              <input
                id="calendar-event-date"
                type="date"
                value={eventDate}
                onChange={event =>
                  setEventDate(event.target.value)
                }
                disabled={busy}
                required
              />

              <label htmlFor="calendar-event-time">
                Time (optional)
              </label>

              <input
                id="calendar-event-time"
                type="time"
                value={eventTime}
                onChange={event =>
                  setEventTime(event.target.value)
                }
                disabled={busy}
              />

              {/* displays an error if saving fails */}
              {actionError && (
                <p
                  role="alert"
                  style={{ color: "#ff6b6b" }}
                >
                  {actionError}
                </p>
              )}

              <div className="calendar-modal-actions">

                <button
                  type="button"
                  className="calendar-modal-cancel"
                  onClick={closeForm}
                  disabled={busy}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="calendar-modal-save"
                  disabled={
                    busy ||
                    !eventTitle.trim() ||
                    !eventDate
                  }
                >
                  {busy
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Event"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default Calendar;
