
import type { Task } from "./DailyTasks";

// defines the information received from the parent component
type CategoryStatsProps = {
  tasks: Task[];
  categories: string[];
  defaultCategories: string[];
};

// returns an icon based on the category
export function getCategoryIcon(category: string) {
  switch (category.toLowerCase()) {
    case "personal":
      return "🌱";

    case "school":
      return "📚";

    case "work":
      return "💼";

    case "health":
      return "💧";

    case "fitness":
    case "gym":
    case "exercise":
      return "🏃";

    case "productivity":
      return "⚡";

    case "shopping":
      return "🛍️";

    case "finance":
      return "💰";

    case "home":
      return "🏠";

    case "other":
      return "📌";

    case "uncategorized":
      return "📋";

    default:
      return "🏷️";
  }
}

// displays category progress using shared task state
function CategoryStats({
  tasks,
  categories,
  defaultCategories,
}: CategoryStatsProps) {

  // collects saved categories and categories used by tasks
  const allCategories = [
    ...new Set([
      ...categories,
      ...tasks.map(
        (task) => task.category || "Uncategorized"
      ),
    ]),
  ];

  // calculates the progress of each category
  const categoryStats = allCategories
    .map((category) => {

      // finds all tasks belonging to the category
      const categoryTasks = tasks.filter(
        (task) =>
          (task.category || "Uncategorized") === category
      );

      // counts completed tasks within the category
      const completed = categoryTasks.filter(
        (task) => task.completed
      ).length;

      // counts the total tasks within the category
      const total = categoryTasks.length;

      // calculates the completion percentage
      const percentage =
        total > 0
          ? Math.round((completed / total) * 100)
          : 0;

      return {
        name: category,
        completed,
        total,
        percentage,
      };
    })

    // shows categories that have tasks or were created by the user
    .filter(
      (category) =>
        category.total > 0 ||
        !defaultCategories.includes(category.name)
    );

  return (
    <aside className="task-category-stats">

      {/* category statistics heading */}
      <h3>BY CATEGORY</h3>

      {/* message when no categories are being used */}
      {categoryStats.length === 0 && (
        <p className="category-stats-empty">
          Add a task to start tracking your category progress.
        </p>
      )}

      {/* displays the progress of each category */}
      <div className="category-stats-list">

        {categoryStats.map((category) => (
          <div
            className="category-stat-item"
            key={category.name}
          >

            {/* displays the category name and task count */}
            <div className="category-stat-header">

              <span className="category-stat-name">

                <span
                  className="category-stat-icon"
                  aria-hidden="true"
                >
                  {getCategoryIcon(category.name)}
                </span>

                {category.name}

              </span>

              {/* displays completed tasks out of total tasks */}
              <span className="category-stat-count">
                {category.completed}/{category.total}
              </span>

            </div>

            {/* displays the category progress bar */}
            <div
              className="category-progress-track"
              role="progressbar"
              aria-label={`${category.name} completion`}
              aria-valuenow={category.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={
                `${category.completed} of ${category.total} tasks completed`
              }
            >

              <div
                className="category-progress-fill"
                style={{
                  width: `${category.percentage}%`,
                }}
              />

            </div>

          </div>
        ))}

      </div>

    </aside>
  );
}

export default CategoryStats;
