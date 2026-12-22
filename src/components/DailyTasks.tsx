import { useState, useEffect, useRef } from "react";
import { apiRequest } from "../lib/api";
import { useLocalDate } from "../hooks/useLocalDate";
import TaskSchedule, { type TaskScheduleValue } from "./TaskSchedule";
import TaskList from "./TaskList";
import CategoryStats from "./CategoryStats";
import TaskHistory from "./TaskHistory";
import EmojiPicker from "./EmojiPicker";
import "./DailyTasks.css";
import "./CategoryManagement.css";

export type Task = {
  id: string;
  text: string;
  completed: boolean;
  category?: string;
} & Partial<TaskScheduleValue> & {
  occurrence_date?: string | null;
  completed_at?: string | null;
};

export type TaskCategory = {
  id: string | null;
  name: string;
  emoji: string;
  isDefault: boolean;
  created_at?: string;
};

type DailyTasksProps = {
  showCategoryStats?: boolean;
  onCompletionCountChange?: (count: string) => void;
};

type CategoryPanel = "none" | "create" | "manage";

const DEFAULT_CATEGORIES = [
  "Personal",
  "School",
  "Work",
  "Health",
  "Other",
];

const DEFAULT_EMOJI = "📁";

// creates the default schedule for a new task
function initialSchedule(today: string): TaskScheduleValue {
  return {
    scheduled_date: today,
    recurrence_type: "none",
    recurrence_days: [],
    recurrence_end: null,
  };
}

// automatically reloads the task component
// when the user's local calendar date changes
function DailyTasks(props: DailyTasksProps) {
  const today = useLocalDate();

  return (
    <DailyTasksForDate
      key={today}
      {...props}
      today={today}
    />
  );
}

function DailyTasksForDate({
  showCategoryStats = false,
  onCompletionCountChange,
  today,
}: DailyTasksProps & { today: string }) {

  // task and category data
  const [tasks, setTasks] = useState<Task[]>([]);

  const [categories, setCategories] =
    useState<TaskCategory[]>([]);

  // task creation state
  const [newTask, setNewTask] = useState("");

  const [schedule, setSchedule] = useState(
    () => initialSchedule(today)
  );

  const [notice, setNotice] = useState("");

  const [selectedCategory, setSelectedCategory] =
    useState("Personal");

  // category management state
  const [categoryPanel, setCategoryPanel] =
    useState<CategoryPanel>("none");

  const [newCategory, setNewCategory] = useState("");

  const [newEmoji, setNewEmoji] =
    useState(DEFAULT_EMOJI);

  // category editing state
  const [editingCategory, setEditingCategory] =
    useState<TaskCategory | null>(null);

  const [editName, setEditName] = useState("");

  const [editEmoji, setEditEmoji] =
    useState(DEFAULT_EMOJI);

  // category deletion state
  const [deletingCategory, setDeletingCategory] =
    useState<TaskCategory | null>(null);

  // error and loading states
  const [categoryError, setCategoryError] =
    useState("");

  const [taskError, setTaskError] = useState("");

  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState(false);

  const [loadFailed, setLoadFailed] =
    useState(false);

  // controls historical data refreshes
  const [historyRefreshKey, setHistoryRefreshKey] =
    useState(0);

  // prevents overlapping requests
  const busyRef = useRef(false);

  // requests tasks for the user's local date
  const taskUrl =
    `/tasks?date=${encodeURIComponent(today)}`;

  // retrieves scheduled tasks and detailed categories
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [savedTasks, savedCategories] =
          await Promise.all([
            apiRequest<Task[]>(taskUrl),

            apiRequest<TaskCategory[]>(
              "/categories?details=true"
            ),
          ]);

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

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [taskUrl]);

  // starts a request and prevents duplicate submissions
  function startRequest() {
    if (busyRef.current || loading || loadFailed) {
      return false;
    }

    busyRef.current = true;
    setBusy(true);

    return true;
  }

  // ends the current request and refreshes task history
  function finishRequest() {
    busyRef.current = false;
    setBusy(false);

    if (showCategoryStats) {
      setHistoryRefreshKey(
        (previous) => previous + 1
      );
    }
  }

  // resets category editing and deletion controls
  function resetManagement() {
    setEditingCategory(null);
    setDeletingCategory(null);
    setEditName("");
    setEditEmoji(DEFAULT_EMOJI);
  }

  // selects a category for a new task
  function selectCategory(category: string) {
    setSelectedCategory(category);
    setCategoryError("");

    if (categoryPanel === "create") {
      setCategoryPanel("none");
    }
  }

  // opens or closes the category creation panel
  function toggleCreateCategory() {
    setCategoryError("");
    resetManagement();

    setNewCategory("");
    setNewEmoji(DEFAULT_EMOJI);

    setCategoryPanel(
      categoryPanel === "create"
        ? "none"
        : "create"
    );
  }

  // opens or closes the category management panel
  function toggleManageCategories() {
    setCategoryError("");
    resetManagement();

    setCategoryPanel(
      categoryPanel === "manage"
        ? "none"
        : "manage"
    );
  }

  // closes all category panels
  function closeCategoryPanel() {
    setCategoryPanel("none");
    setCategoryError("");
    resetManagement();
  }

  // validates category names before sending them to the api
  function validateCategoryName(
    name: string,
    excludedId?: string | null
  ) {
    const trimmedName = name.trim();

    if (!trimmedName) {
      return "Please enter a category name.";
    }

    if (trimmedName.length > 30) {
      return "Category names cannot exceed 30 characters.";
    }

    const normalizedName =
      trimmedName.toLowerCase();

    if (
      normalizedName === "__new__" ||
      normalizedName === "uncategorized"
    ) {
      return "This category name is reserved.";
    }

    const duplicate = categories.some(
      (category) =>
        (
          excludedId === undefined ||
          category.id !== excludedId
        ) &&
        category.name.toLowerCase() ===
          normalizedName
    );

    if (duplicate) {
      return "This category name is already in use.";
    }

    return "";
  }

  // creates a new custom category
  async function addCategory() {
    setCategoryError("");

    const validationError =
      validateCategoryName(newCategory);

    if (validationError) {
      setCategoryError(validationError);
      return;
    }

    if (!startRequest()) {
      return;
    }

    try {
      const savedCategory =
        await apiRequest<TaskCategory>(
          "/categories",
          {
            method: "POST",
            body: JSON.stringify({
              name: newCategory.trim(),
              emoji: newEmoji,
            }),
          }
        );

      setCategories((previous) => [
        ...previous,
        {
          ...savedCategory,
          isDefault: false,
        },
      ]);

      setSelectedCategory(savedCategory.name);
      setNewCategory("");
      setNewEmoji(DEFAULT_EMOJI);
      setCategoryPanel("none");

    } catch (error) {
      setCategoryError(
        error instanceof Error
          ? error.message
          : "Unable to create category."
      );
    } finally {
      finishRequest();
    }
  }

  // opens the editor for an existing category
  function beginEditing(category: TaskCategory) {
    if (category.isDefault || !category.id) {
      return;
    }

    setCategoryError("");
    setDeletingCategory(null);

    setEditingCategory(category);
    setEditName(category.name);
    setEditEmoji(category.emoji);
  }

  // saves a category's updated name and emoji
  async function updateCategory() {
    if (!editingCategory?.id) {
      return;
    }

    const originalCategory = editingCategory;

    setCategoryError("");

    const validationError = validateCategoryName(
      editName,
      originalCategory.id
    );

    if (validationError) {
      setCategoryError(validationError);
      return;
    }

    if (!startRequest()) {
      return;
    }

    try {
      const updatedCategory =
        await apiRequest<TaskCategory>(
          `/categories/${originalCategory.id}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              name: editName.trim(),
              emoji: editEmoji,
            }),
          }
        );

      setCategories((previous) =>
        previous.map((category) =>
          category.id === originalCategory.id
            ? {
                ...updatedCategory,
                isDefault: false,
              }
            : category
        )
      );

      // reflects the database trigger's category changes
      setTasks((previous) =>
        previous.map((task) =>
          task.category?.toLowerCase() ===
          originalCategory.name.toLowerCase()
            ? {
                ...task,
                category: updatedCategory.name,
              }
            : task
        )
      );

      setSelectedCategory((previous) =>
        previous === originalCategory.name
          ? updatedCategory.name
          : previous
      );

      setEditingCategory(null);

    } catch (error) {
      setCategoryError(
        error instanceof Error
          ? error.message
          : "Unable to update category."
      );
    } finally {
      finishRequest();
    }
  }

  // opens the category deletion confirmation
  function beginDeleting(category: TaskCategory) {
    if (category.isDefault || !category.id) {
      return;
    }

    setCategoryError("");
    setEditingCategory(null);
    setDeletingCategory(category);
  }

  // deletes a custom category without deleting its tasks
  async function deleteCategory() {
    if (!deletingCategory?.id) {
      return;
    }

    const categoryToDelete = deletingCategory;

    if (!startRequest()) {
      return;
    }

    setCategoryError("");

    try {
      await apiRequest<{ message: string }>(
        `/categories/${categoryToDelete.id}`,
        {
          method: "DELETE",
        }
      );

      setCategories((previous) =>
        previous.filter(
          (category) =>
            category.id !== categoryToDelete.id
        )
      );

      // reflects the database trigger's reassignment
      setTasks((previous) =>
        previous.map((task) =>
          task.category?.toLowerCase() ===
          categoryToDelete.name.toLowerCase()
            ? {
                ...task,
                category: "Uncategorized",
              }
            : task
        )
      );

      setSelectedCategory((previous) =>
        previous === categoryToDelete.name
          ? "Personal"
          : previous
      );

      setDeletingCategory(null);

    } catch (error) {
      setCategoryError(
        error instanceof Error
          ? error.message
          : "Unable to delete category."
      );
    } finally {
      finishRequest();
    }
  }

  // creates a one-time or recurring task
  async function addTask() {
    const taskText = newTask.trim();

    setTaskError("");
    setNotice("");

    if (!taskText) {
      return;
    }

    if (categoryPanel === "create") {
      setCategoryError(
        "Please save or cancel your new category first."
      );

      return;
    }

    // validates the selected schedule
    if (
      !schedule.scheduled_date ||
      (
        schedule.recurrence_type === "custom" &&
        !schedule.recurrence_days.length
      )
    ) {
      setTaskError(
        "Choose a start date and at least one weekday for custom recurrence."
      );

      return;
    }

    if (!startRequest()) {
      return;
    }

    try {
      const task = await apiRequest<Task>(
        "/tasks",
        {
          method: "POST",
          body: JSON.stringify({
            text: taskText,
            category: selectedCategory,
            ...schedule,
          }),
        }
      );

      // resets the task creation form
      setNewTask("");
      setSchedule(initialSchedule(today));
      setCategoryError("");

      // reloads only tasks scheduled for today
      try {
        const refreshed =
          await apiRequest<Task[]>(taskUrl);

        setTasks(refreshed);

        setNotice(
          refreshed.some(
            (item) => item.id === task.id
          )
            ? "Task added."
            : "Task saved. It will appear on its scheduled days."
        );

      } catch {
        setLoadFailed(true);

        setTaskError(
          "Task saved, but the list could not refresh. Reload the page."
        );
      }

    } catch (error) {
      setTaskError(
        error instanceof Error
          ? error.message
          : "Unable to create task."
      );
    } finally {
      finishRequest();
    }
  }

  // marks today's occurrence complete or incomplete
  async function toggleTask(id: string) {
    const task = tasks.find(
      (item) => item.id === id
    );

    if (!task || !startRequest()) {
      return;
    }

    setTaskError("");

    try {
      const updatedTask = await apiRequest<Task>(
        `/tasks/${id}/completion`,
        {
          method: "PATCH",
          body: JSON.stringify({
            date: today,
            completed: !task.completed,
          }),
        }
      );

      setTasks((previous) =>
        previous.map((item) =>
          item.id === id ? updatedTask : item
        )
      );

    } catch (error) {
      setTaskError(
        error instanceof Error
          ? error.message
          : "Unable to update task."
      );
    } finally {
      finishRequest();
    }
  }

  // archives a task while retaining recorded history
  async function deleteTask(id: string) {
    const confirmed = window.confirm(
      "Archive this task? Future occurrences will stop appearing. Recorded history will be retained."
    );

    if (!confirmed) {
      return;
    }

    if (!startRequest()) {
      return;
    }

    setTaskError("");

    try {
      // sends the user's local date to the archive endpoint
      await apiRequest<{ message: string }>(
        `/tasks/${id}?date=${encodeURIComponent(today)}`,
        {
          method: "DELETE",
        }
      );

      // removes the archived task from today's list
      setTasks((previous) =>
        previous.filter(
          (task) => task.id !== id
        )
      );

    } catch (error) {
      setTaskError(
        error instanceof Error
          ? error.message
          : "Unable to archive task."
      );
    } finally {
      finishRequest();
    }
  }

  // calculates today's task and category information
  const completedCount = tasks.filter(
    (task) => task.completed
  ).length;

  const customCategories = categories.filter(
    (category) => !category.isDefault
  );

  const categoryNames = categories.map(
    (category) => category.name
  );

  // creates the completion count displayed in the page heading
  const completionCountText = loading
    ? "Loading..."
    : loadFailed
      ? "Unavailable"
      : `${completedCount} of ${tasks.length} completed`;

  // shares today's completion count with the parent page
  useEffect(() => {
    onCompletionCountChange?.(completionCountText);
  }, [
    completionCountText,
    onCompletionCountChange,
  ]);

  const disabled =
    loading || busy || loadFailed;

  return (
    <div
      className={
        showCategoryStats
          ? "daily-tasks-layout with-category-stats"
          : "daily-tasks-layout"
      }
    >
      <section className="daily-tasks">

        {/* task section heading */}
        <div className="tasks-header">
          <h2>Today's Tasks</h2>

          {/* keeps the completion count on the home page */}
          {!onCompletionCountChange && (
            <span className="tasks-count">
              {completionCountText}
            </span>
          )}
        </div>

        {/* task creation form */}
        <form
          className="task-form"
          onSubmit={(event) => {
            event.preventDefault();
            addTask();
          }}
        >
          <input
            type="text"
            placeholder="Add a new task..."
            value={newTask}
            aria-label="New task"
            maxLength={500}
            disabled={disabled}
            onChange={(event) =>
              setNewTask(event.target.value)
            }
          />

          {/* category selection pills */}
          <div
            className="task-category-options"
            role="group"
            aria-label="Task category"
          >
            {categories.map((category) => (
              <button
                key={category.id ?? category.name}
                type="button"
                className={
                  selectedCategory === category.name &&
                  categoryPanel !== "create"
                    ? "task-category-pill selected"
                    : "task-category-pill"
                }
                onClick={() =>
                  selectCategory(category.name)
                }
                aria-pressed={
                  selectedCategory === category.name &&
                  categoryPanel !== "create"
                }
                disabled={disabled}
              >
                <span
                  className="task-category-pill-icon"
                  aria-hidden="true"
                >
                  {category.emoji}
                </span>

                {category.name}
              </button>
            ))}

            <button
              type="button"
              className={
                categoryPanel === "create"
                  ? "task-category-pill create-category-pill selected"
                  : "task-category-pill create-category-pill"
              }
              onClick={toggleCreateCategory}
              aria-expanded={
                categoryPanel === "create"
              }
              disabled={disabled}
            >
              + Create category
            </button>
          </div>

          {/* independent category creation panel */}
          {categoryPanel === "create" && (
            <div className="category-editor">

              <h3>Create a new category</h3>

              <input
                type="text"
                placeholder="New category name..."
                aria-label="New category name"
                value={newCategory}
                maxLength={30}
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

              <EmojiPicker
                value={newEmoji}
                onChange={setNewEmoji}
                disabled={busy}
              />

              <div className="category-preview">
                Preview:

                <span>
                  {newEmoji}{" "}
                  {newCategory || "Category name"}
                </span>
              </div>

              <div className="category-editor-actions">

                <button
                  type="button"
                  className="category-cancel-button"
                  onClick={closeCategoryPanel}
                  disabled={busy}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="category-save-button"
                  onClick={addCategory}
                  disabled={
                    busy || !newCategory.trim()
                  }
                >
                  {busy
                    ? "Saving..."
                    : "Create category"}
                </button>

              </div>
            </div>
          )}

          {/* task scheduling and recurrence controls */}
          <TaskSchedule
            value={schedule}
            onChange={setSchedule}
            disabled={disabled}
          />

          {/* task creation confirmation */}
          {notice && (
            <p
              className="task-schedule-hint"
              role="status"
            >
              {notice}
            </p>
          )}

          {/* adds a new task */}
          <button
            type="submit"
            className="add-task-button"
            disabled={
              disabled ||
              categoryPanel === "create"
            }
          >
            {busy ? "Saving..." : "+ Add"}
          </button>

          {/* independent category management dropdown */}
          <button
            type="button"
            className="manage-categories-toggle"
            onClick={toggleManageCategories}
            aria-expanded={
              categoryPanel === "manage"
            }
            aria-controls="category-management-panel"
            disabled={disabled}
          >
            <span aria-hidden="true">⚙</span>

            Manage Categories

            <span aria-hidden="true">
              {categoryPanel === "manage"
                ? "▴"
                : "▾"}
            </span>
          </button>

          {/* collapsible management panel */}
          {categoryPanel === "manage" && (
            <div
              id="category-management-panel"
              className="category-management-panel"
            >
              <h3>Your custom categories</h3>

              {customCategories.length === 0 && (
                <p className="category-management-empty">
                  No custom categories yet.
                </p>
              )}

              {customCategories.map((category) => (
                <div
                  key={category.id}
                  className="managed-category-row"
                >
                  <span className="managed-category-emoji">
                    {category.emoji}
                  </span>

                  <span className="managed-category-name">
                    {category.name}
                  </span>

                  <button
                    type="button"
                    className="category-edit-button"
                    aria-label={`Edit ${category.name}`}
                    title="Edit category"
                    disabled={busy}
                    onClick={() =>
                      beginEditing(category)
                    }
                  >
                    ✎
                  </button>

                  <button
                    type="button"
                    className="category-delete-button"
                    aria-label={`Delete ${category.name}`}
                    title="Delete category"
                    disabled={busy}
                    onClick={() =>
                      beginDeleting(category)
                    }
                  >
                    ×
                  </button>
                </div>
              ))}

              {/* category editing panel */}
              {editingCategory && (
                <div className="category-editor">

                  <h3>Edit category</h3>

                  <input
                    type="text"
                    aria-label="Edit category name"
                    value={editName}
                    maxLength={30}
                    disabled={busy}
                    onChange={(event) =>
                      setEditName(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        updateCategory();
                      }
                    }}
                  />

                  <EmojiPicker
                    value={editEmoji}
                    onChange={setEditEmoji}
                    disabled={busy}
                  />

                  <div className="category-preview">
                    Preview:

                    <span>
                      {editEmoji} {editName}
                    </span>
                  </div>

                  <div className="category-editor-actions">

                    <button
                      type="button"
                      className="category-cancel-button"
                      disabled={busy}
                      onClick={() => {
                        setEditingCategory(null);
                        setCategoryError("");
                      }}
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      className="category-save-button"
                      onClick={updateCategory}
                      disabled={
                        busy || !editName.trim()
                      }
                    >
                      {busy
                        ? "Saving..."
                        : "Save changes"}
                    </button>

                  </div>
                </div>
              )}

              {/* category deletion confirmation */}
              {deletingCategory && (
                <div className="category-delete-confirmation">

                  <h3>
                    Delete {deletingCategory.name}?
                  </h3>

                  <p>
                    Associated tasks will move to
                    Uncategorized. No tasks will be deleted.
                  </p>

                  <div className="category-editor-actions">

                    <button
                      type="button"
                      className="category-cancel-button"
                      disabled={busy}
                      onClick={() => {
                        setDeletingCategory(null);
                        setCategoryError("");
                      }}
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      className="category-confirm-delete"
                      onClick={deleteCategory}
                      disabled={busy}
                    >
                      {busy
                        ? "Deleting..."
                        : "Delete"}
                    </button>

                  </div>
                </div>
              )}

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

        </form>

        {/* loading state */}
        {loading && (
          <p className="empty-tasks">
            Loading your tasks...
          </p>
        )}

        {/* displays today's scheduled tasks */}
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
              categories={categories}
              toggleTask={toggleTask}
              deleteTask={deleteTask}
            />
          </fieldset>
        )}

      </section>

      {/* right column containing today's statistics and task history */}
      {showCategoryStats &&
        !loading &&
        !loadFailed && (
          <div className="task-stats-column">

            {/* displays today's category statistics */}
            <CategoryStats
              tasks={tasks}
              categories={categoryNames}
              defaultCategories={DEFAULT_CATEGORIES}
              categoryDetails={categories}
            />

            {/* displays historical tasks and completion statistics */}
            <TaskHistory
              today={today}
              categories={categories}
              refreshKey={historyRefreshKey}
            />

          </div>
        )}

    </div>
  );
}

export default DailyTasks;