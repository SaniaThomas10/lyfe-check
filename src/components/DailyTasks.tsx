
import { useState, useEffect, useRef } from "react";
import { apiRequest } from "../lib/api";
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

// defines the information stored for a custom category
type TaskCategory = {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
};

// controls whether category statistics are displayed
type DailyTasksProps = {
  showCategoryStats?: boolean;
};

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

  // stores the tasks retrieved from supabase
  const [tasks, setTasks] = useState<Task[]>([]);

  // stores the default and custom categories
  const [categories, setCategories] =
    useState<string[]>(DEFAULT_CATEGORIES);

  // stores the task the user is typing
  const [newTask, setNewTask] = useState("");

  // stores the selected category
  const [selectedCategory, setSelectedCategory] =
    useState("Personal");

  // stores the name of a new custom category
  const [newCategory, setNewCategory] = useState("");

  // stores category error messages
  const [categoryError, setCategoryError] = useState("");

  // stores task error messages
  const [taskError, setTaskError] = useState("");

  // keeps track of loading and saving
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // keeps track of whether the data could be loaded
  const [loadFailed, setLoadFailed] = useState(false);

  // prevents multiple changes from happening at the same time
  const busyRef = useRef(false);

  // gets the tasks and categories when the page opens
  useEffect(() => {
    let cancelled = false;

    async function loadData() {

      setLoading(true);
      setTaskError("");
      setLoadFailed(false);

      try {

        // gets the tasks and categories at the same time
        const [savedTasks, savedCategories] =
          await Promise.all([
            apiRequest<Task[]>("/tasks"),
            apiRequest<string[]>("/categories"),
          ]);

        // checks if the component is still being displayed
        if (cancelled) {
          return;
        }

        setTasks(savedTasks);
        setCategories(savedCategories);

      } catch (error) {

        if (!cancelled) {
          setLoadFailed(true);

          setTaskError(
            error instanceof Error
              ? error.message
              : "Unable to load tasks."
          );
        }

      } finally {

        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };

  }, []);

  // changes the selected task category
  function selectCategory(category: string) {
    setSelectedCategory(category);
    setCategoryError("");
    setNewCategory("");
  }

  // creates a new custom category
  async function addCategory() {

    if (busyRef.current || loading || loadFailed) {
      return;
    }

    const categoryName = newCategory.trim();

    setCategoryError("");

    // prevents empty category names
    if (!categoryName) {
      setCategoryError("Please enter a category name.");
      return;
    }

    // prevents category names that are too long
    if (categoryName.length > 30) {
      setCategoryError(
        "Category names cannot exceed 30 characters."
      );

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
      categoryName.toLowerCase() === "__new__" ||
      categoryName.toLowerCase() === "uncategorized"
    ) {
      setCategoryError(
        "This category name is already in use."
      );

      return;
    }

    busyRef.current = true;
    setBusy(true);

    try {

      // saves the new category through the backend
      const category = await apiRequest<TaskCategory>(
        "/categories",
        {
          method: "POST",
          body: JSON.stringify({
            name: categoryName,
          }),
        }
      );

      // adds the saved category to the existing list
      setCategories((previousCategories) => [
        ...previousCategories,
        category.name,
      ]);

      // automatically selects the new category
      setSelectedCategory(category.name);

      // clears the category input
      setNewCategory("");

    } catch (error) {

      setCategoryError(
        error instanceof Error
          ? error.message
          : "Unable to create category."
      );

    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  // adds a new task
  async function addTask() {

    if (busyRef.current || loading || loadFailed) {
      return;
    }

    const taskText = newTask.trim();

    setTaskError("");

    // prevents empty tasks
    if (taskText === "") {
      return;
    }

    // prevents adding a task before saving a category
    if (selectedCategory === "__new__") {
      setCategoryError(
        "Please save your new category first."
      );

      return;
    }

    busyRef.current = true;
    setBusy(true);

    try {

      // saves the task to supabase
      const task = await apiRequest<Task>(
        "/tasks",
        {
          method: "POST",
          body: JSON.stringify({
            text: taskText,
            category: selectedCategory,
          }),
        }
      );

      // adds the saved task to the shared state
      setTasks((previousTasks) => [
        ...previousTasks,
        task,
      ]);

      // clears the task input
      setNewTask("");
      setCategoryError("");

    } catch (error) {

      setTaskError(
        error instanceof Error
          ? error.message
          : "Unable to create task."
      );

    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  // marks a task complete or incomplete
  async function toggleTask(id: string) {

    if (busyRef.current || loading || loadFailed) {
      return;
    }

    // finds the task being updated
    const task = tasks.find(
      (item) => item.id === id
    );

    if (!task) {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setTaskError("");

    try {

      // updates the task completion status in supabase
      const updatedTask = await apiRequest<Task>(
        `/tasks/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            completed: !task.completed,
          }),
        }
      );

      // updates the task displayed on the page
      setTasks((previousTasks) =>
        previousTasks.map((item) =>
          item.id === id
            ? updatedTask
            : item
        )
      );

    } catch (error) {

      setTaskError(
        error instanceof Error
          ? error.message
          : "Unable to update task."
      );

    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  // deletes a task from supabase
  async function deleteTask(id: string) {

    if (busyRef.current || loading || loadFailed) {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setTaskError("");

    try {

      // sends the delete request to the backend
      await apiRequest<{ message: string }>(
        `/tasks/${id}`,
        {
          method: "DELETE",
        }
      );

      // removes the deleted task from the shared state
      setTasks((previousTasks) =>
        previousTasks.filter(
          (task) => task.id !== id
        )
      );

    } catch (error) {

      setTaskError(
        error instanceof Error
          ? error.message
          : "Unable to delete task."
      );

    } finally {
      busyRef.current = false;
      setBusy(false);
    }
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
            {loading
              ? "Loading..."
              : loadFailed
                ? "Unavailable"
                : `${completedCount} of ${tasks.length} completed`}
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
            disabled={loading || busy || loadFailed}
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
                disabled={loading || busy || loadFailed}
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
              disabled={loading || busy || loadFailed}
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
                disabled={busy}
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
                disabled={busy}
              >
                {busy ? "Saving..." : "Save"}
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

          {/* displays task errors */}
          {taskError && (
            <p
              className="category-error"
              role="alert"
            >
              {taskError}
            </p>
          )}

          {/* button for adding a task */}
          <button
            type="submit"
            className="add-task-button"
            disabled={
              selectedCategory === "__new__" ||
              loading ||
              busy ||
              loadFailed
            }
          >
            {busy ? "Saving..." : "+ Add"}
          </button>

        </form>

        {/* displays a message while the tasks are loading */}
        {loading && (
          <p className="empty-tasks">
            Loading your tasks...
          </p>
        )}

        {/* shares task state with the first child component */}
        {!loading && !loadFailed && (
          <fieldset
            disabled={busy}
            style={{
              border: "none",
              padding: 0,
              margin: 0,
              minWidth: 0,
            }}
          >
            <TaskList
              tasks={tasks}
              toggleTask={toggleTask}
              deleteTask={deleteTask}
            />
          </fieldset>
        )}

      </section>

      {/* shares task state with the second child component */}
      {showCategoryStats && !loading && !loadFailed && (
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
