
import type {
  Task,
  TaskCategory,
} from "./DailyTasks";

import { getCategoryIcon } from "../lib/categoryIcons";
import "./RecurringTasks.css";

type TaskListProps = {
  tasks: Task[];
  categories?: TaskCategory[];
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
};

const RECURRENCE_LABELS = {
  none: "",
  daily: "Daily",
  weekdays: "Weekdays",
  weekly: "Weekly",
  monthly: "Monthly",
  custom: "Custom days",
};

const WEEKDAY_LABELS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
];

function getCategoryClass(category?: string) {
  switch (category?.toLowerCase()) {
    case "personal":
      return "personal";
    case "school":
      return "school";
    case "work":
      return "work";
    case "health":
      return "health";
    case "other":
      return "other";
    case "uncategorized":
      return "uncategorized";
    default:
      return "custom";
  }
}

function getTaskCategoryEmoji(
  category: string,
  categories: TaskCategory[]
): string {
  const savedCategory = categories.find(
    (item) =>
      item.name.toLowerCase() ===
      category.toLowerCase()
  );

  return (
    savedCategory?.emoji ??
    getCategoryIcon(category)
  );
}

function getRecurrenceLabel(task: Task): string {
  const recurrence = task.recurrence_type ?? "none";

  if (recurrence === "custom") {
    const days = (task.recurrence_days ?? [])
      .map((day) => WEEKDAY_LABELS[day])
      .filter(Boolean);

    return days.length
      ? days.join(", ")
      : "Custom days";
  }

  return RECURRENCE_LABELS[recurrence] ?? "";
}

function TaskList({
  tasks,
  categories = [],
  toggleTask,
  deleteTask,
}: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <p className="empty-tasks">
        No tasks scheduled for today.
        Add your first task!
      </p>
    );
  }

  return (
    <div className="tasks-list">
      {tasks.map((task) => {
        const category =
          task.category ?? "Uncategorized";

        const recurrenceLabel =
          getRecurrenceLabel(task);

        return (
          <div
            key={task.id}
            className="task-item"
          >
            <label className="task-label">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() =>
                  toggleTask(task.id)
                }
              />

              <div className="task-details">
                <span
                  className={
                    task.completed
                      ? "task-text completed"
                      : "task-text"
                  }
                >
                  {task.text}
                </span>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <span
                    className={`task-category ${getCategoryClass(category)}`}
                  >
                    {getTaskCategoryEmoji(
                      category,
                      categories
                    )}{" "}
                    {category}
                  </span>

                  {recurrenceLabel && (
                    <span
                      className="task-recurrence-badge"
                      title={`Repeats: ${recurrenceLabel}`}
                    >
                      <span aria-hidden="true">
                        ↻
                      </span>

                      {recurrenceLabel}
                    </span>
                  )}
                </div>
              </div>
            </label>

            <button
              type="button"
              className="delete-task"
              aria-label={`Archive ${task.text}`}
              title="Archive task"
              onClick={() =>
                deleteTask(task.id)
              }
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default TaskList;
