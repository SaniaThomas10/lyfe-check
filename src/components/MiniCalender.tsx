
import { useState, useRef } from "react";
import {
  formatDate,
  parseDate,
  getWeekStart,
  displayTime,
  createEvent,
  removeEvent,
  useCalendarEvents,
  notifyEventsChanged,
} from "../lib/calendarEvents";
import "./MiniCalender.css";

function MiniCalendar() {

  // gets todays date
  const today = new Date();

  // stores the month currently displayed
  const [currentMonth, setCurrentMonth] =
    useState(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        1
      )
    );

  // stores the date selected by the user
  const [selectedDate, setSelectedDate] =
    useState(formatDate(today));

  // gets the users calendar events from supabase
  const {
    events,
    loading,
    error,
    loadEvents,
  } = useCalendarEvents();

  // stores the new event information
  const [eventTitle, setEventTitle] = useState("");
  const [eventTime, setEventTime] = useState("");

  // controls whether the event form is displayed
  const [showEventForm, setShowEventForm] =
    useState(false);

  // stores any errors saving or deleting events
  const [actionError, setActionError] = useState("");

  // keeps track of whether an event is being updated
  const [busy, setBusy] = useState(false);

  // prevents multiple event requests at the same time
  const busyRef = useRef(false);

  // moves between calendar months
  function changeMonth(amount: number) {

    setCurrentMonth(previous =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + amount,
        1
      )
    );
  }

  // creates a new calendar event
  async function addEvent() {

    if (
      busyRef.current ||
      loading ||
      error ||
      !eventTitle.trim()
    ) {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setActionError("");

    try {

      // saves the new event through the backend
      await createEvent({
        title: eventTitle.trim(),
        date: selectedDate,
        time: eventTime || null,
      });

      // clears the form after saving
      setEventTitle("");
      setEventTime("");
      setShowEventForm(false);

      // refreshes the calendar events
      notifyEventsChanged();

    } catch (error) {

      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to create calendar event."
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

      // deletes the event through the backend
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
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const monthTitle =
    currentMonth.toLocaleDateString(
      "en-US",
      {
        month: "long",
        year: "numeric",
      }
    );

  const firstDay =
    new Date(year, month, 1).getDay();

  const daysInMonth =
    new Date(year, month + 1, 0).getDate();

  // creates the cells for the monthly calendar
  const calendarCells: (number | null)[] = [

    ...Array(firstDay).fill(null),

    ...Array.from(
      { length: daysInMonth },
      (_, index) => index + 1
    ),

  ];

  // fills the remaining empty calendar cells
  while (calendarCells.length % 7 !== 0) {
    calendarCells.push(null);
  }

  // gets the selected date and beginning of the week
  const selectedDateObject =
    parseDate(selectedDate);

  const weekStart =
    getWeekStart(selectedDateObject);

  // creates the seven days in the selected week
  const weekDays = Array.from(
    { length: 7 },
    (_, index) => {

      const date = new Date(weekStart);

      date.setDate(
        weekStart.getDate() + index
      );

      return date;
    }
  );

  // gets the events for the selected week
  const weeklyEvents = events.filter(event =>
    weekDays.some(day =>
      formatDate(day) === event.date
    )
  );

  // gets the events for the selected date
  const selectedDayEvents = events.filter(
    event => event.date === selectedDate
  );

  // colors used for different calendar events
  const eventColors = [
    "purple",
    "pink",
    "teal",
  ];

  return (
    <section className="mini-calendar">

      {/* monthly calendar */}
      <div className="calendar-month-card">

        {/* month navigation */}
        <div className="calendar-month-header">

          <button
            className="calendar-nav-button"
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
          >
            ‹
          </button>

          <h2>{monthTitle}</h2>

          <button
            className="calendar-nav-button"
            type="button"
            onClick={() => changeMonth(1)}
            aria-label="Next month"
          >
            ›
          </button>

        </div>

        {/* weekday headings */}
        <div className="calendar-weekday-grid">

          {[
            "Su",
            "Mo",
            "Tu",
            "We",
            "Th",
            "Fr",
            "Sa",
          ].map(day => (

            <div
              key={day}
              className="calendar-weekday"
            >
              {day}
            </div>

          ))}

        </div>

        {/* calendar date grid */}
        <div className="calendar-date-grid">

          {calendarCells.map((day, index) => {

            if (day === null) {
              return (
                <div
                  key={`empty-${index}`}
                  className="calendar-empty-cell"
                />
              );
            }

            const date =
              new Date(year, month, day);

            const dateString =
              formatDate(date);

            const isSelected =
              dateString === selectedDate;

            const isToday =
              dateString === formatDate(today);

            // checks if there are events on this date
            const hasEvents = events.some(
              event => event.date === dateString
            );

            return (
              <button
                key={dateString}
                type="button"
                className={[
                  "calendar-date-cell",
                  isSelected ? "selected" : "",
                  isToday ? "today" : "",
                ].join(" ")}
                onClick={() => {
                  setSelectedDate(dateString);
                  setShowEventForm(false);
                  setActionError("");
                }}
                aria-label={date.toDateString()}
                aria-pressed={isSelected}
                disabled={busy}
              >

                <span className="calendar-day-number">
                  {day}
                </span>

                {/* displays a dot if the date has events */}
                {hasEvents && (
                  <span className="calendar-event-dot" />
                )}

              </button>
            );
          })}

        </div>

      </div>

      {/* weekly schedule */}
      <div className="calendar-week-card">

        <div className="calendar-week-header">

          <h3>THIS WEEK'S SCHEDULE</h3>

          <span>
            {loading
              ? "Loading..."
              : error
                ? "Unavailable"
                : `${weeklyEvents.length} ${
                    weeklyEvents.length === 1
                      ? "event"
                      : "events"
                  }`}
          </span>

        </div>

        <div className="calendar-week-grid">

          {weekDays.map(day => {

            const dateString = formatDate(day);

            // gets the events for this day
            const dayEvents = events.filter(
              event => event.date === dateString
            );

            const isSelected =
              dateString === selectedDate;

            return (
              <div
                key={dateString}
                className={[
                  "calendar-week-day",
                  isSelected ? "active" : "",
                ].join(" ")}
              >

                <button
                  type="button"
                  className="calendar-week-date"
                  disabled={busy}
                  onClick={() => {

                    setSelectedDate(dateString);

                    setCurrentMonth(
                      new Date(
                        day.getFullYear(),
                        day.getMonth(),
                        1
                      )
                    );

                    setShowEventForm(false);
                    setActionError("");
                  }}
                >

                  <span>
                    {day.toLocaleDateString(
                      "en-US",
                      { weekday: "short" }
                    )}
                  </span>

                  <strong>{day.getDate()}</strong>

                </button>

                {/* displays the events for this day */}
                <div className="calendar-week-events">

                  {dayEvents.map((event, index) => (

                    <div
                      key={event.id}
                      className={`calendar-event-pill ${
                        eventColors[
                          index % eventColors.length
                        ]
                      }`}
                      title={`${displayTime(event.time)} - ${event.title}`}
                    >

                      <span className="event-pill-time">
                        {displayTime(event.time)}
                      </span>

                      <span className="event-pill-title">
                        {event.title}
                      </span>

                    </div>

                  ))}

                </div>

              </div>
            );
          })}

        </div>

      </div>

      {/* selected days events */}
      <div className="calendar-event-manager">

        <div className="calendar-manager-header">

          <div>

            <h3>Events for Selected Day</h3>

            <p>
              {selectedDateObject.toLocaleDateString(
                "en-US",
                {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                }
              )}
            </p>

          </div>

          <button
            type="button"
            className="calendar-add-button"
            disabled={busy || loading || !!error}
            onClick={() => {
              setShowEventForm(previous => !previous);
              setActionError("");
            }}
          >
            {showEventForm ? "Cancel" : "+ Add Event"}
          </button>

        </div>

        {/* form for creating a new event */}
        {showEventForm && (

          <form
            className="calendar-add-form"
            onSubmit={event => {
              event.preventDefault();
              addEvent();
            }}
          >

            <input
              type="text"
              placeholder="Event name"
              value={eventTitle}
              onChange={event =>
                setEventTitle(event.target.value)
              }
              maxLength={200}
              disabled={busy}
              required
            />

            <input
              type="time"
              value={eventTime}
              onChange={event =>
                setEventTime(event.target.value)
              }
              aria-label="Event time"
              disabled={busy}
            />

            <button
              type="submit"
              disabled={
                busy ||
                !eventTitle.trim()
              }
            >
              {busy ? "Saving..." : "Save Event"}
            </button>

          </form>

        )}

        {/* displays errors saving or deleting events */}
        {actionError && (

          <p
            className="calendar-no-events"
            role="alert"
            style={{ color: "#ff6b6b" }}
          >
            {actionError}
          </p>

        )}

        {/* displays the saved events for the selected date */}
        <div className="calendar-selected-events">

          {loading ? (

            <p className="calendar-no-events">
              Loading your events...
            </p>

          ) : error ? (

            <div
              className="calendar-no-events"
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

          ) : selectedDayEvents.length === 0 ? (

            <p className="calendar-no-events">
              No events scheduled for this day.
            </p>

          ) : (

            selectedDayEvents.map(event => (

              <div
                key={event.id}
                className="calendar-selected-event"
              >

                <div>

                  <strong>{event.title}</strong>

                  <span>
                    {displayTime(event.time)}
                  </span>

                </div>

                <button
                  type="button"
                  onClick={() => deleteEvent(event.id)}
                  aria-label={`Delete ${event.title}`}
                  disabled={busy}
                >
                  ×
                </button>

              </div>

            ))

          )}

        </div>

      </div>

    </section>
  );
}

export default MiniCalendar;
