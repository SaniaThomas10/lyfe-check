
import DailyTasks from "../components/DailyTasks";
import "./Todo.css";

// to-do page for lyfe check
function Todo() {
  return (
    <section className="todo-page">

      {/* page heading */}
      <header className="todo-page-header">
        <h1>My To-Do List</h1>

        <p>
          Stay organized, manage your daily responsibilities,
          and keep track of your progress.
        </p>
      </header>

      {/* displays daily tasks and category statistics */}
      <div className="todo-page-content">

        <DailyTasks showCategoryStats />

      </div>

    </section>
  );
}

export default Todo;
