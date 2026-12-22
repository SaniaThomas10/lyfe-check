
// Format a date using the user's local calendar date.
export function formatLocalDate(
  date: Date
): string {
  const year = String(
    date.getFullYear()
  ).padStart(4, "0");

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Return today's date in the user's local timezone.
export function getTodayDate(): string {
  return formatLocalDate(new Date());
}

// Parse a calendar date without shifting timezones.
export function parseLocalDate(
  value: string
): Date {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000")
  ) {
    throw new Error("Invalid calendar date.");
  }

  const [year, month, day] = value
    .split("-")
    .map(Number);

  const date = new Date(0);

  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);

  if (formatLocalDate(date) !== value) {
    throw new Error("Invalid calendar date.");
  }

  return date;
}

// Move forward or backward by calendar days.
export function addDays(
  value: string,
  amount: number
): string {
  if (!Number.isInteger(amount)) {
    throw new Error("Invalid day offset.");
  }

  const date = parseLocalDate(value);

  date.setDate(date.getDate() + amount);

  return formatLocalDate(date);
}

// Calculate the time remaining until local midnight.
export function millisecondsUntilMidnight(): number {
  const now = new Date();

  const midnight = new Date(now);

  midnight.setHours(24, 0, 0, 0);

  return Math.max(
    0,
    midnight.getTime() - now.getTime()
  );
}

// Format a calendar date for display.
export function formatDisplayDate(
  value: string
): string {
  return parseLocalDate(value)
    .toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
}
