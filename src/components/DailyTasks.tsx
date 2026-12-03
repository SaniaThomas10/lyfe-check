
import { useState, useEffect } from "react";
import "./DailyTasks.css";

// defines the information stored for each task
type Task = {
  id: string;
  text: string;
  completed: boolean;
  category?: string;
};

// controls whether category statistics are displayed
type DailyTasksProps = {
  showCategoryStats?: boolean;
};

// keys used to save information in browser storage
const STORAGE_KEY = "lyfe-check-tasks";
const CATEGORY_KEY = "lyfe-check-task-categories";

// default categories available to the user
const DEFAULT_CATEGORIES = [
  "Personal",
  "School",
  "Work",
  "Health",
  "Other",
];

// daily tasks component
function DailyTasks({
  showCategoryStats = false,
}: DailyTasksProps) {

  // loads previously saved tasks
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const savedTasks = localStorage.getItem(STORAGE_KEY);

      if (savedTasks) {
        const parsedTasks = JSON.parse(savedTasks);

        if (Array.isArray(parsedTasks)) {
          return parsedTasks;
        }
      }
    } catch (error) {
      console.error("Unable to load saved tasks:", error);
    }

    return [];
  });

  // loads previously saved categories
  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const savedCategories =
        localStorage.getItem(CATEGORY_KEY);

      if (savedCategories) {
        const parsedCategories =
          JSON.parse(savedCategories);

        if (
          Array.isArray(parsedCategories) &&
          parsedCategories.every(
            (category) => typeof category === "string"
          )
        ) {
          return [
            ...new Set([
              ...DEFAULT_CATEGORIES,
              ...parsedCategories,
            ]),
          ];
        }
      }
    } catch (error) {
      console.error(
        "Unable to load saved categories:",
        error
      );
    }

    return DEFAULT_CATEGORIES;
  });

  // stores the task the user is typing
  const [newTask, setNewTask] = useState("");

  // stores the selected category
  const [selectedCategory, setSelectedCategory] =
    useState("Personal");

  // stores the name of a new custom category
  const [newCategory, setNewCategory] = useState("");

  // stores category error messages
  const [categoryError, setCategoryError] = useState("");

  // automatically saves tasks whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(tasks)
      );
    } catch (error) {
      console.error("Unable to save tasks:", error);
    }
  }, [tasks]);

  // automatically saves categories whenever they change
  useEffect(() => {
    try {
      localStorage.setItem(
        CATEGORY_KEY,
        JSON.stringify(categories)
      );
    } catch (error) {
      console.error("Unable to save categories:", error);
    }
  }, [categories]);

  // creates a new custom category
  function addCategory() {
    const categoryName = newCategory.trim();

    setCategoryError("");

    // prevents empty category names
    if (!categoryName) {
      setCategoryError("Please enter a category name.");
      return;
    }

    // prevents duplicate categories
    const existingCategory = categories.find(
      (category) =>
        category.toLowerCase() ===
        categoryName.toLowerCase()
    );

    if (
      existingCategory ||
      categoryName === "__new__" ||
      categoryName.toLowerCase() === "uncategorized"
    ) {
      setCategoryError("This category name is already in use.");
      return;
    }

    // adds the category to the existing list
    setCategories((previousCategories) => [
      ...previousCategories,
      categoryName,
    ]);

    // automatically selects the new category
    setSelectedCategory(categoryName);

    // clears the category input
    setNewCategory("");
  }

  // adds a new task
  function addTask() {
    const taskText = newTask.trim();

    // prevents empty tasks
    if (taskText === "") {
      return;
    }

    // prevents adding a task before saving a category
    if (selectedCategory === "__new__") {
      setCategoryError("Please save your new category first.");
      return;
    }

    // creates a task with its selected category
    const task: Task = {
      id: crypto.randomUUID(),
      text: taskText,
      completed: false,
      category: selectedCategory,
    };

    // adds the task to the existing list
    setTasks((previousTasks) => [
      ...previousTasks,
      task,
    ]);

    // clears the task input
    setNewTask("");
    setCategoryError("");
  }

  // marks a task complete or incomplete
  function toggleTask(id: string) {
    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        task.id === id
          ? {
              ...task,
              completed: !task.completed,
            }
          : task
      )
    );
  }

  // deletes a task
  function deleteTask(id: string) {
    setTasks((previousTasks) =>
      previousTasks.filter(
        (task) => task.id !== id
      )
    );
  }

  // returns a color class based on the task category
  function getCategoryClass(category: string) {
    switch (category.toLowerCase()) {
      case "personal":
        return "category-personal";

      case "school":
        return "category-school";

      case "work":
        return "category-work";

      case "health":
        return "category-health";

      case "other":
      case "uncategorized":
        return "category-other";

      default:
        return "category-custom";
    }
  }

  // returns an icon based on the category
  function getCategoryIcon(category: string) {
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

  // counts the number of completed tasks
  const completedCount = tasks.filter(
    (task) => task.completed
  ).length;

  // collects all saved categories and categories used by tasks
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
        !DEFAULT_CATEGORIES.includes(category.name)
    );

  return (
    <div
      className={
        showCategoryStats
          ? "daily-tasks-layout with-category-stats"
          : "daily-tasks-layout"
      }
    >

      <section className="daily-tasks">

        {/* section heading */}
        <div className="tasks-header">
          <h2>Today's Tasks</h2>

          {/* displays the completed task count */}
          <span className="tasks-count">
            {completedCount} of {tasks.length} completed
          </span>
        </div>

        {/* form for adding tasks */}
        <form
          className="task-form"
          onSubmit={(event) => {
            event.preventDefault();
            addTask();
          }}
        >

          {/* input for the task name */}
          <input
            type="text"
            placeholder="Add a new task..."
            value={newTask}
            onChange={(event) =>
              setNewTask(event.target.value)
            }
            aria-label="New task"
          />

          {/* category selection and add button */}
          <div className="task-form-bottom">

            <select
              className="task-category-select"
              value={selectedCategory}
              aria-label="Task category"
              onChange={(event) => {
                setSelectedCategory(event.target.value);
                setCategoryError("");
                setNewCategory("");
              }}
            >

              {/* displays all available categories */}
              {categories.map((category) => (
                <option
                  key={category}
                  value={category}
                >
                  {category}
                </option>
              ))}

              {/* option for creating a custom category */}
              <option value="__new__">
                + Create category
              </option>

            </select>

            {/* button for adding a task */}
            <button
              type="submit"
              disabled={selectedCategory === "__new__"}
            >
              + Add
            </button>

          </div>

          {/* displays the custom category input */}
          {selectedCategory === "__new__" && (
            <div className="new-category-form">

              <input
                type="text"
                placeholder="New category name..."
                value={newCategory}
                maxLength={30}
                aria-label="New category name"
                onChange={(event) =>
                  setNewCategory(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addCategory();
                  }
                }}
              />

              <button
                type="button"
                className="save-category-button"
                onClick={addCategory}
              >
                Save
              </button>

            </div>
          )}

          {/* displays category errors */}
          {categoryError && (
            <p
              className="category-error"
              role="alert"
            >
              {categoryError}
            </p>
          )}

        </form>

        {/* message when no tasks exist */}
        {tasks.length === 0 && (
          <p className="empty-tasks">
            No tasks yet. Add your first task!
          </p>
        )}

        {/* displays all tasks */}
        <div className="tasks-list">

          {tasks.map((task) => {

            // gives older tasks a default category
            const category =
              task.category || "Uncategorized";

            return (
              <div
                className="task-item"
                key={task.id}
              >

                {/* task completion checkbox */}
                <label className="task-label">

                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() =>
                      toggleTask(task.id)
                    }
                  />

                  {/* holds the task name and category */}
                  <span className="task-details">

                    <span
                      className={
                        task.completed
                          ? "task-text completed"
                          : "task-text"
                      }
                    >
                      {task.text}
                    </span>

                    {/* displays the task category */}
                    <span
                      className={
                        `task-category ${getCategoryClass(category)}`
                      }
                    >
                      {category}
                    </span>

                  </span>

                </label>

                {/* button for deleting a task */}
                <button
                  type="button"
                  className="delete-task"
                  onClick={() =>
                    deleteTask(task.id)
                  }
                  aria-label={`Delete ${task.text}`}
                >
                  ×
                </button>

              </div>
            );
          })}

        </div>

      </section>

      {/* only displays category statistics on the to-do page */}
      {showCategoryStats && (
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
      )}

    </div>
  );
}

export default DailyTasks;
