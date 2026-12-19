
import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { apiRequest } from "./api";

// defines the information stored for each calendar event
export type CalendarEvent = {
  id: string;
  user_id: string;
  title: string;
  date: string;
  time: string | null;
  created_at: string;
  updated_at: string;
};

// defines the information needed to create an event
export type EventInput = {
  title: string;
  date: string;
  time: string | null;
};

// formats a date using the users local time
export function formatDate(date: Date): string {

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// converts a saved date into a local date
export function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

// gets the sunday of the selected week
export function getWeekStart(date: Date): Date {

  const start = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  start.setDate(
    start.getDate() - start.getDay()
  );

  return start;
}

// converts an event time into a 12 hour format
export function displayTime(
  time?: string | null
): string {

  if (!time) {
    return "All day";
  }

  const [hours, minutes] = time
    .split(":")
    .map(Number);

  const hour = hours % 12 || 12;

  return `${hour}:${String(minutes).padStart(2, "0")} ${
    hours >= 12 ? "PM" : "AM"
  }`;
}

// sorts events by date and time
export function sortEvents(
  events: CalendarEvent[]
): CalendarEvent[] {

  return [...events].sort((a, b) => {

    const dateCompare =
      a.date.localeCompare(b.date);

    if (dateCompare !== 0) {
      return dateCompare;
    }

    const timeCompare =
      (a.time || "").localeCompare(b.time || "");

    if (timeCompare !== 0) {
      return timeCompare;
    }

    return a.id.localeCompare(b.id);
  });
}

// gets all the users calendar events
export async function getEvents() {

  const data = await apiRequest<CalendarEvent[]>(
    "/events"
  );

  return sortEvents(data);
}

// creates a new calendar event
export async function createEvent(
  event: EventInput
) {

  return apiRequest<CalendarEvent>(
    "/events",
    {
      method: "POST",
      body: JSON.stringify(event),
    }
  );
}

// updates an existing calendar event
export async function updateEvent(
  id: string,
  event: Partial<EventInput>
) {

  return apiRequest<CalendarEvent>(
    `/events/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(event),
    }
  );
}

// deletes a calendar event
export async function removeEvent(id: string) {

  return apiRequest<{ message: string }>(
    `/events/${id}`,
    {
      method: "DELETE",
    }
  );
}

// manages calendar data for each component
export function useCalendarEvents() {

  // stores the users calendar events
  const [events, setEvents] =
    useState<CalendarEvent[]>([]);

  // keeps track of whether events are loading
  const [loading, setLoading] = useState(true);

  // stores any errors getting the events
  const [error, setError] = useState("");

  // keeps track of whether the component is displayed
  const mountedRef = useRef(false);

  // prevents older requests from replacing newer data
  const requestRef = useRef(0);

  // gets the calendar events from the backend
  const loadEvents = useCallback(async () => {

    if (!mountedRef.current) {
      return;
    }

    const requestId = ++requestRef.current;

    setLoading(true);
    setError("");

    try {

      const data = await getEvents();

      // checks if the request is still current
      if (
        mountedRef.current &&
        requestId === requestRef.current
      ) {
        setEvents(data);
      }

    } catch (error) {

      if (
        mountedRef.current &&
        requestId === requestRef.current
      ) {

        setEvents([]);

        setError(
          error instanceof Error
            ? error.message
            : "Unable to load calendar events."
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

  // loads the events when the component opens
  useEffect(() => {

    mountedRef.current = true;

    loadEvents();

    // refreshes the events when returning to the browser
    window.addEventListener("focus", loadEvents);

    // refreshes the events after another component changes them
    window.addEventListener(
      "lyfe-check-events-changed",
      loadEvents
    );

    // removes the event listeners when leaving the page
    return () => {

      mountedRef.current = false;

      requestRef.current++;

      window.removeEventListener(
        "focus",
        loadEvents
      );

      window.removeEventListener(
        "lyfe-check-events-changed",
        loadEvents
      );
    };

  }, [loadEvents]);

  return {
    events,
    loading,
    error,
    loadEvents,
  };
}

// lets other calendar components know the events changed
export function notifyEventsChanged() {

  window.dispatchEvent(
    new Event("lyfe-check-events-changed")
  );
}
