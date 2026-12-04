
import { useState, useEffect } from "react";
import TaskList from "./TaskList";
import CategoryStats, { getCategoryIcon } from "./CategoryStats";
import "./DailyTasks.css";

// defines the information stored for each task
export type Task = {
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

// parent component that manages shared task state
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

  // changes the selected task category
  function selectCategory(category: string) {
    setSelectedCategory(category);
    setCategoryError("");
    setNewCategory("");
  }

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

    // adds the task to the shared state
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

  // deletes a task from the shared state
  function deleteTask(id: string) {
    setTasks((previousTasks) =>
      previousTasks.filter(
        (task) => task.id !== id
      )
    );
  }

  // counts the number of completed tasks
  const completedCount = tasks.filter(
    (task) => task.completed
  ).length;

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

          {/* displays categories as selectable pills */}
          <div
            className="task-category-options"
            role="group"
            aria-label="Task category"
          >

            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={
                  selectedCategory === category
                    ? "task-category-pill selected"
                    : "task-category-pill"
                }
                onClick={() =>
                  selectCategory(category)
                }
                aria-pressed={
                  selectedCategory === category
                }
              >

                <span
                  className="task-category-pill-icon"
                  aria-hidden="true"
                >
                  {getCategoryIcon(category)}
                </span>

                {category}

              </button>
            ))}

            {/* button for creating a custom category */}
            <button
              type="button"
              className={
                selectedCategory === "__new__"
                  ? "task-category-pill create-category-pill selected"
                  : "task-category-pill create-category-pill"
              }
              onClick={() =>
                selectCategory("__new__")
              }
              aria-pressed={
                selectedCategory === "__new__"
              }
            >
              + Create category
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

          {/* button for adding a task */}
          <button
            type="submit"
            className="add-task-button"
            disabled={selectedCategory === "__new__"}
          >
            + Add
          </button>

        </form>

        {/* shares task state with the first child component */}
        <TaskList
          tasks={tasks}
          toggleTask={toggleTask}
          deleteTask={deleteTask}
        />

      </section>

      {/* shares task state with the second child component */}
      {showCategoryStats && (
        <CategoryStats
          tasks={tasks}
          categories={categories}
          defaultCategories={DEFAULT_CATEGORIES}
        />
      )}

    </div>
  );
}

export default DailyTasks;
