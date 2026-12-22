
import "./RecurringTasks.css";

export type RecurrenceType =
  | "none"
  | "daily"
  | "weekdays"
  | "weekly"
  | "monthly"
  | "custom";

export type TaskScheduleValue = {
  scheduled_date: string;
  recurrence_type: RecurrenceType;
  recurrence_days: number[];
  recurrence_end: string | null;
};

type TaskScheduleProps = {
  value: TaskScheduleValue;
  onChange: (value: TaskScheduleValue) => void;
  disabled?: boolean;
};

const REPEAT_OPTIONS: {
  value: RecurrenceType;
  label: string;
}[] = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Every day" },
  { value: "weekdays", label: "Every weekday" },
  { value: "weekly", label: "Every week" },
  { value: "monthly", label: "Every month" },
  { value: "custom", label: "Custom days" },
];

const WEEKDAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

function TaskSchedule({
  value,
  onChange,
  disabled = false,
}: TaskScheduleProps) {
  function changeRecurrence(
    recurrence: RecurrenceType
  ) {
    onChange({
      ...value,
      recurrence_type: recurrence,
      recurrence_days:
        recurrence === "custom"
          ? value.recurrence_days
          : [],
      recurrence_end:
        recurrence === "none"
          ? null
          : value.recurrence_end,
    });
  }

  function toggleWeekday(day: number) {
    const selected =
      value.recurrence_days.includes(day);

    const days = selected
      ? value.recurrence_days.filter(
          (item) => item !== day
        )
      : [...value.recurrence_days, day];

    onChange({
      ...value,
      recurrence_days: days.sort((a, b) => a - b),
    });
  }

  return (
    <div className="task-schedule">
      <div className="task-schedule-grid">
        <label className="task-schedule-field">
          <span>Start date</span>

          <input
            type="date"
            value={value.scheduled_date}
            required
            disabled={disabled}
            onChange={(event) => {
              const date = event.target.value;

              onChange({
                ...value,
                scheduled_date: date,
                recurrence_end:
                  value.recurrence_end &&
                  value.recurrence_end < date
                    ? null
                    : value.recurrence_end,
              });
            }}
          />
        </label>

        <label className="task-schedule-field">
          <span>Repeat</span>

          <select
            value={value.recurrence_type}
            disabled={disabled}
            onChange={(event) =>
              changeRecurrence(
                event.target.value as RecurrenceType
              )
            }
          >
            {REPEAT_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {value.recurrence_type === "custom" && (
        <div className="task-custom-days">
          <span className="task-schedule-label">
            Repeat on
          </span>

          <div
            className="task-weekday-options"
            role="group"
            aria-label="Repeat on selected weekdays"
          >
            {WEEKDAYS.map((day) => {
              const selected =
                value.recurrence_days.includes(
                  day.value
                );

              return (
                <button
                  key={day.value}
                  type="button"
                  className={
                    selected
                      ? "task-weekday-button selected"
                      : "task-weekday-button"
                  }
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() =>
                    toggleWeekday(day.value)
                  }
                >
                  {day.label}
                </button>
              );
            })}
          </div>

          {value.recurrence_days.length === 0 && (
            <p className="task-schedule-hint">
              Select at least one day.
            </p>
          )}
        </div>
      )}

      {value.recurrence_type !== "none" && (
        <label className="task-schedule-field">
          <span>End date (optional)</span>

          <input
            type="date"
            min={value.scheduled_date}
            value={value.recurrence_end ?? ""}
            disabled={disabled}
            onChange={(event) =>
              onChange({
                ...value,
                recurrence_end:
                  event.target.value || null,
              })
            }
          />

          <small className="task-schedule-hint">
            Leave empty to repeat indefinitely.
          </small>
        </label>
      )}

      {value.recurrence_type === "monthly" && (
        <p className="task-schedule-hint">
          Months without the selected day will
          be skipped.
        </p>
      )}
    </div>
  );
}

export default TaskSchedule;
