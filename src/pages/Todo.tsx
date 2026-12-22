import { useState } from "react";
import DailyTasks from "../components/DailyTasks";
import "./Todo.css";

// to-do page for lyfe check
function Todo() {
  const [completionCount, setCompletionCount] =
    useState("Loading...");

  return (
    <section className="todo-page">

      {/* page heading and today's completion count */}
      <header className="todo-page-header">

        <div className="todo-page-heading-row">
          <h1>My To-Do List</h1>

          <span
            className="todo-page-completion-count"
            role="status"
          >
            {completionCount}
          </span>
        </div>

        <p>
          Stay organized, manage your daily responsibilities,
          and keep track of your progress.
        </p>

      </header>

      {/* displays daily tasks and historical statistics */}
      <div className="todo-page-content">

        <DailyTasks
          showCategoryStats
          onCompletionCountChange={setCompletionCount}
        />

      </div>

    </section>
  );
}

export default Todo;