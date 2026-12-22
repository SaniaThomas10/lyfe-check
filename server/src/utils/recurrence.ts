
// Supported recurrence options.
export const RECURRENCE_TYPES = [
  "none",
  "daily",
  "weekdays",
  "weekly",
  "monthly",
  "custom",
] as const;

export type RecurrenceType =
  (typeof RECURRENCE_TYPES)[number];

// Shared scheduling structure for tasks and events.
export interface RecurrenceSchedule {
  scheduled_date: string;
  recurrence_type: RecurrenceType;
  recurrence_days: number[];
  recurrence_end: string | null;
}

// Validate a calendar date in YYYY-MM-DD format.
export function isValidDate(
  value: unknown
): value is string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000")
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

// Convert a validated date into a UTC Date object.
// UTC is used only for calendar calculations.
function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

// Check whether a recurrence type is supported.
export function isValidRecurrenceType(
  value: unknown
): value is RecurrenceType {
  return (
    typeof value === "string" &&
    RECURRENCE_TYPES.includes(
      value as RecurrenceType
    )
  );
}

// Validate custom recurrence weekdays.
// Sunday = 0, Saturday = 6.
export function isValidRecurrenceDays(
  value: unknown
): value is number[] {
  return (
    Array.isArray(value) &&
    value.length <= 7 &&
    value.every(
      (day) =>
        typeof day === "number" &&
        Number.isInteger(day) &&
        day >= 0 &&
        day <= 6
    ) &&
    new Set(value).size === value.length
  );
}

// Validate the complete recurrence schedule.
export function validateRecurrence(
  schedule: RecurrenceSchedule
): string | null {
  if (!isValidDate(schedule.scheduled_date)) {
    return "Invalid scheduled date.";
  }

  if (
    !isValidRecurrenceType(
      schedule.recurrence_type
    )
  ) {
    return "Invalid recurrence type.";
  }

  if (
    !isValidRecurrenceDays(
      schedule.recurrence_days
    )
  ) {
    return "Invalid recurrence days.";
  }

  if (
    schedule.recurrence_type === "custom" &&
    schedule.recurrence_days.length === 0
  ) {
    return "Select at least one recurrence day.";
  }

  if (
    schedule.recurrence_type !== "custom" &&
    schedule.recurrence_days.length > 0
  ) {
    return "Custom days require custom recurrence.";
  }

  if (schedule.recurrence_end !== null) {
    if (
      !isValidDate(schedule.recurrence_end)
    ) {
      return "Invalid recurrence end date.";
    }

    if (
      schedule.recurrence_type === "none"
    ) {
      return "One-time tasks cannot have a recurrence end date.";
    }

    if (
      schedule.recurrence_end <
      schedule.scheduled_date
    ) {
      return "End date cannot be before the start date.";
    }
  }

  return null;
}

// Determine whether a schedule occurs on a date.
export function occursOnDate(
  schedule: RecurrenceSchedule,
  targetDate: string
): boolean {
  if (
    !isValidDate(targetDate) ||
    validateRecurrence(schedule) !== null
  ) {
    return false;
  }

  // Tasks cannot occur before their start date.
  if (targetDate < schedule.scheduled_date) {
    return false;
  }

  // Tasks cannot occur after their end date.
  if (
    schedule.recurrence_end &&
    targetDate > schedule.recurrence_end
  ) {
    return false;
  }

  const start = parseDate(
    schedule.scheduled_date
  );

  const target = parseDate(targetDate);

  const weekday = target.getUTCDay();

  switch (schedule.recurrence_type) {
    case "none":
      return targetDate === schedule.scheduled_date;

    case "daily":
      return true;

    case "weekdays":
      return weekday >= 1 && weekday <= 5;

    case "weekly":
      return weekday === start.getUTCDay();

    case "monthly":
      return (
        target.getUTCDate() === start.getUTCDate()
      );

    case "custom":
      return schedule.recurrence_days.includes(
        weekday
      );

    default:
      return false;
  }
}
