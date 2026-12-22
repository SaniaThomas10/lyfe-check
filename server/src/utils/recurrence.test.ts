
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isValidDate,
  validateRecurrence,
  occursOnDate,
  type RecurrenceSchedule,
} from "./recurrence";

function schedule(
  overrides: Partial<RecurrenceSchedule> = {}
): RecurrenceSchedule {
  return {
    scheduled_date: "2026-12-18",
    recurrence_type: "none",
    recurrence_days: [],
    recurrence_end: null,
    ...overrides,
  };
}

test("Valid calendar dates", () => {
  assert.equal(isValidDate("2026-12-18"), true);
  assert.equal(isValidDate("2026-02-30"), false);
  assert.equal(isValidDate("12/18/2026"), false);
  assert.equal(isValidDate("2024-02-29"), true);
  assert.equal(isValidDate("2026-02-29"), false);
});

test("One-time tasks disappear the next day", () => {
  const task = schedule();

  assert.equal(
    occursOnDate(task, "2026-12-18"), true
  );

  assert.equal(
    occursOnDate(task, "2026-12-19"), false
  );
});

test("Daily tasks repeat every day", () => {
  const task = schedule({
    recurrence_type: "daily",
  });

  assert.equal(
    occursOnDate(task, "2026-12-19"), true
  );

  assert.equal(
    occursOnDate(task, "2027-01-01"), true
  );
});

test("Tasks do not appear before their start date", () => {
  const task = schedule({
    recurrence_type: "daily",
  });

  assert.equal(
    occursOnDate(task, "2026-12-17"), false
  );
});

test("Weekday tasks skip weekends", () => {
  const task = schedule({
    recurrence_type: "weekdays",
  });

  assert.equal(
    occursOnDate(task, "2026-12-18"), true
  );

  assert.equal(
    occursOnDate(task, "2026-12-19"), false
  );

  assert.equal(
    occursOnDate(task, "2026-12-20"), false
  );

  assert.equal(
    occursOnDate(task, "2026-12-21"), true
  );
});

test("Weekly tasks repeat on the same weekday", () => {
  const task = schedule({
    recurrence_type: "weekly",
  });

  assert.equal(
    occursOnDate(task, "2026-12-25"), true
  );

  assert.equal(
    occursOnDate(task, "2026-12-26"), false
  );
});

test("Monthly tasks skip nonexistent dates", () => {
  const task = schedule({
    scheduled_date: "2027-01-31",
    recurrence_type: "monthly",
  });

  assert.equal(
    occursOnDate(task, "2027-02-28"), false
  );

  assert.equal(
    occursOnDate(task, "2027-03-31"), true
  );
});

test("Custom tasks repeat on selected weekdays", () => {
  const task = schedule({
    recurrence_type: "custom",
    recurrence_days: [1, 3, 5],
  });

  assert.equal(
    occursOnDate(task, "2026-12-21"), true
  );

  assert.equal(
    occursOnDate(task, "2026-12-22"), false
  );

  assert.equal(
    occursOnDate(task, "2026-12-23"), true
  );
});

test("Recurrence end date is inclusive", () => {
  const task = schedule({
    recurrence_type: "daily",
    recurrence_end: "2026-12-25",
  });

  assert.equal(
    occursOnDate(task, "2026-12-25"), true
  );

  assert.equal(
    occursOnDate(task, "2026-12-26"), false
  );
});

test("Invalid recurrence schedules are rejected", () => {
  assert.notEqual(
    validateRecurrence(schedule({
      recurrence_type: "custom",
      recurrence_days: [],
    })),
    null
  );

  assert.notEqual(
    validateRecurrence(schedule({
      recurrence_type: "custom",
      recurrence_days: [1, 1, 8],
    })),
    null
  );

  assert.notEqual(
    validateRecurrence(schedule({
      recurrence_type: "daily",
      recurrence_end: "2026-12-17",
    })),
    null
  );

  assert.notEqual(
    validateRecurrence(schedule({
      recurrence_type: "none",
      recurrence_end: "2026-12-25",
    })),
    null
  );
});
