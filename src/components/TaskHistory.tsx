import { useEffect, useState } from "react";

import { apiRequest } from "../lib/api";
import {
  addDays,
  formatDisplayDate,
} from "../lib/dates";

import { getCategoryIcon } from "../lib/categoryIcons";

import type {
  Task,
  TaskCategory,
} from "./DailyTasks";

import "./TaskHistory.css";

interface TaskHistoryProps {
  today: string;
  categories: TaskCategory[];
  refreshKey?: number;
}

export default function TaskHistory({
  today,
  categories,
  refreshKey = 0,
}: TaskHistoryProps) {
  // sets yesterday as the most recent historical date
  const yesterday = addDays(today, -1);

  const [selectedDate, setSelectedDate] =
    useState(yesterday);

  const [tasks, setTasks] = useState<Task[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retryCount, setRetryCount] = useState(0);

  // prevents navigation into today or future dates
  const historyDate =
    selectedDate > yesterday
      ? yesterday
      : selectedDate;

  // retrieves tasks for the selected historical date
  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError("");
      setTasks([]);

      try {
        const data = await apiRequest<Task[]>(
          `/tasks/history/day?date=${encodeURIComponent(historyDate)}`
        );

        if (!cancelled) {
          setTasks(data);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load task history.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadHistory();

    return () => {
      cancelled = true;
    };
  }, [historyDate, refreshKey, retryCount]);

  // calculates historical completion statistics
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;

  const completionPercentage =
    totalTasks > 0
      ? Math.round(
          (completedTasks / totalTasks) * 100
        )
      : 0;

  // retrieves the saved emoji for a category
  function getCategoryEmoji(
    categoryName: string
  ): string {
    const category = categories.find(
      (item) =>
        item.name.toLowerCase() ===
        categoryName.toLowerCase()
    );

    return (
      category?.emoji ??
      getCategoryIcon(categoryName)
    );
  }

  // groups historical tasks by category
  const categoryMap = new Map<
    string,
    {
      name: string;
      total: number;
      completed: number;
    }
  >();

  tasks.forEach((task) => {
    const name =
      task.category?.trim() || "Uncategorized";

    const key = name.toLowerCase();

    const category = categoryMap.get(key) ?? {
      name,
      total: 0,
      completed: 0,
    };

    category.total += 1;

    if (task.completed) {
      category.completed += 1;
    }

    categoryMap.set(key, category);
  });

  const categoryStats = Array.from(
    categoryMap.values()
  );

  // navigates to the previous day
  function previousDay() {
    setSelectedDate(
      addDays(historyDate, -1)
    );
  }

  // navigates forward without entering today
  function nextDay() {
    const nextDate = addDays(historyDate, 1);

    if (nextDate <= yesterday) {
      setSelectedDate(nextDate);
    }
  }

  return (
    <section
      className="task-history"
      aria-label="Task history"
    >
      <div className="task-history-header">
        <h3>TASK HISTORY</h3>

        <span className="task-history-icon">
          ↶
        </span>
      </div>

      {/* historical date navigation */}
      <div className="task-history-navigation">
        <button
          type="button"
          className="task-history-nav-button"
          onClick={previousDay}
          aria-label="Previous day"
        >
          ‹
        </button>

        <div
          className="task-history-date"
          aria-live="polite"
        >
          <span className="task-history-date-label">
            {historyDate === yesterday
              ? "Yesterday"
              : "Selected day"}
          </span>

          <span className="task-history-date-value">
            {formatDisplayDate(historyDate)}
          </span>
        </div>

        <button
          type="button"
          className="task-history-nav-button"
          onClick={nextDay}
          disabled={historyDate >= yesterday}
          aria-label="Next day"
        >
          ›
        </button>
      </div>

      {loading ? (
        <div
          className="task-history-message"
          role="status"
        >
          Loading task history...
        </div>
      ) : error ? (
        <div
          className="task-history-error"
          role="alert"
        >
          <p>{error}</p>

          <button
            type="button"
            className="task-history-retry"
            onClick={() =>
              setRetryCount(
                (previous) => previous + 1
              )
            }
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* historical completion summary */}
          <div className="task-history-summary">
            <div className="task-history-summary-header">
              <span>
                <strong>{completedTasks}</strong>
                {" / "}
                {totalTasks} completed
              </span>

              <strong className="task-history-percentage">
                {completionPercentage}%
              </strong>
            </div>

            <div
              className="task-history-progress-track"
              role="progressbar"
              aria-label="Historical task completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={completionPercentage}
            >
              <div
                className="task-history-progress-fill"
                style={{
                  width: `${completionPercentage}%`,
                }}
              />
            </div>
          </div>

          {/* read-only historical task list */}
          {tasks.length === 0 ? (
            <div className="task-history-message">
              No tasks were scheduled for this day.
            </div>
          ) : (
            <div className="task-history-list">
              {tasks.map((task) => {
                const category =
                  task.category ||
                  "Uncategorized";

                return (
                  <div
                    key={task.id}
                    className={`task-history-item ${
                      task.completed
                        ? "is-completed"
                        : ""
                    }`}
                  >
                    <span
                      className={`task-history-checkbox ${
                        task.completed
                          ? "is-checked"
                          : ""
                      }`}
                      role="img"
                      aria-label={
                        task.completed
                          ? "Completed"
                          : "Incomplete"
                      }
                    >
                      {task.completed ? "✓" : ""}
                    </span>

                    <div className="task-history-item-details">
                      <span className="task-history-item-text">
                        {task.text}
                      </span>

                      <span className="task-history-category">
                        {getCategoryEmoji(category)}
                        {" "}
                        {category}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* historical completion by category */}
          {categoryStats.length > 0 && (
            <div className="task-history-categories">
              <h4>COMPLETED BY CATEGORY</h4>

              {categoryStats.map((category) => {
                const percentage = Math.round(
                  (category.completed /
                    category.total) *
                    100
                );

                return (
                  <div
                    key={category.name}
                    className="task-history-category-stat"
                  >
                    <div className="task-history-category-header">
                      <span>
                        {getCategoryEmoji(
                          category.name
                        )}
                        {" "}
                        {category.name}
                      </span>

                      <span>
                        {category.completed}/
                        {category.total}
                      </span>
                    </div>

                    <div
                      className="task-history-progress-track"
                      role="progressbar"
                      aria-label={`${category.name} completion`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={percentage}
                    >
                      <div
                        className="task-history-progress-fill"
                        style={{
                          width: `${percentage}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}