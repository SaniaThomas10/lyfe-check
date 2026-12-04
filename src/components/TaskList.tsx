
import type { Task } from "./DailyTasks";
import { getCategoryIcon } from "./CategoryStats";

// defines the information received from the parent component
type TaskListProps = {
  tasks: Task[];
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
};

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

// displays tasks received from the parent component
function TaskList({
  tasks,
  toggleTask,
  deleteTask,
}: TaskListProps) {

  return (
    <>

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

                  {/* displays the task category and icon */}
                  <span
                    className={
                      `task-category ${getCategoryClass(category)}`
                    }
                  >

                    <span aria-hidden="true">
                      {getCategoryIcon(category)}
                    </span>

                    {category}

                  </span>

                </span>

              </label>

              {/* calls the parent function to delete a task */}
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

    </>
  );
}

export default TaskList;
