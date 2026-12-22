
import type { Task, TaskCategory } from "./DailyTasks";
import { getCategoryIcon } from "../lib/categoryIcons";

// Defines the information received from the parent.
type CategoryStatsProps = {
  tasks: Task[];
  categories: string[];
  defaultCategories: string[];
  categoryDetails?: TaskCategory[];
};

// Displays category progress using shared task state.
function CategoryStats({
  tasks,
  categories,
  defaultCategories,
  categoryDetails = [],
}: CategoryStatsProps) {

  // Retrieves the emoji saved for a category.
  function getSavedCategoryEmoji(categoryName: string) {
    const savedCategory = categoryDetails.find(
      (category) =>
        category.name.toLowerCase() ===
        categoryName.toLowerCase()
    );

    // Uses the saved emoji when available.
    if (savedCategory?.emoji) {
      return savedCategory.emoji;
    }

    // Provides a fallback for older categories.
    return getCategoryIcon(categoryName);
  }

  // Collects saved categories and categories used by tasks.
  const allCategories = [
    ...new Set([
      ...categories,
      ...tasks.map(
        (task) => task.category || "Uncategorized"
      ),
    ]),
  ];

  // Calculates the progress of each category.
  const categoryStats = allCategories
    .map((category) => {

      // Finds all tasks belonging to the category.
      const categoryTasks = tasks.filter(
        (task) =>
          (task.category || "Uncategorized") === category
      );

      // Counts completed tasks within the category.
      const completed = categoryTasks.filter(
        (task) => task.completed
      ).length;

      // Counts the total tasks within the category.
      const total = categoryTasks.length;

      // Calculates the completion percentage.
      const percentage =
        total > 0
          ? Math.round((completed / total) * 100)
          : 0;

      return {
        name: category,
        emoji: getSavedCategoryEmoji(category),
        completed,
        total,
        percentage,
      };
    })

    // Shows categories that have tasks or were
    // created by the user.
    .filter(
      (category) =>
        category.total > 0 ||
        !defaultCategories.includes(category.name)
    );

  return (
    <aside className="task-category-stats">

      {/* Category statistics heading */}
      <h3>BY CATEGORY</h3>

      {/* Message when no categories are being used */}
      {categoryStats.length === 0 && (
        <p className="category-stats-empty">
          Add a task to start tracking your category progress.
        </p>
      )}

      {/* Displays the progress of each category */}
      <div className="category-stats-list">

        {categoryStats.map((category) => (
          <div
            className="category-stat-item"
            key={category.name}
          >

            {/* Category name, emoji, and task count */}
            <div className="category-stat-header">

              <span className="category-stat-name">

                <span
                  className="category-stat-icon"
                  aria-hidden="true"
                >
                  {category.emoji}
                </span>

                {category.name}

              </span>

              {/* Completed tasks out of total tasks */}
              <span className="category-stat-count">
                {category.completed}/{category.total}
              </span>

            </div>

            {/* Category progress bar */}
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
