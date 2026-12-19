
import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import {
  findUserCategory,
  isValidCategoryName,
} from "../utils/taskCategories";

const router = Router();

// checks if a task id is a valid uuid
function isValidId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  );
}

// makes sure the user is logged in
router.use(requireAuth);

// gets all the tasks saved by the user
router.get("/", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  // gets the users tasks from supabase
  const { data, error } = await req.supabase
    .from("daily_tasks")
    .select("*")
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  // checks if there was an error getting the tasks
  if (error) {
    res.status(500).json({
      error: "Unable to get tasks.",
    });

    return;
  }

  res.status(200).json(data ?? []);
});

// creates a new task
router.post("/", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { text, category } = req.body ?? {};

  // prevents users from creating empty tasks
  if (
    typeof text !== "string" ||
    text.trim().length === 0
  ) {
    res.status(400).json({
      error: "Please enter a task.",
    });

    return;
  }

  // checks if the category name is valid
  if (!isValidCategoryName(category)) {
    res.status(400).json({
      error: "Please select a valid category.",
    });

    return;
  }

  try {

    // checks if the category is available to the user
    const taskCategory = await findUserCategory(
      req.supabase,
      req.user.id,
      category
    );

    if (!taskCategory) {
      res.status(400).json({
        error: "This category does not exist.",
      });

      return;
    }

    // saves the new task to supabase
    const { data, error } = await req.supabase
      .from("daily_tasks")
      .insert({
        user_id: req.user.id,
        text: text.trim(),
        completed: false,
        category: taskCategory,
      })
      .select()
      .single();

    // checks if there was an error saving the task
    if (error) {
      res.status(500).json({
        error: "Unable to create task.",
      });

      return;
    }

    // sends the saved task back to the frontend
    res.status(201).json(data);

  } catch {
    res.status(500).json({
      error: "Unable to create task.",
    });
  }
});

// updates an existing task
router.patch("/:id", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;
  const { completed, text, category } = req.body ?? {};

  // checks if the task id is valid
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid task id.",
    });

    return;
  }

  // stores the information being updated
  const updates: {
    completed?: boolean;
    text?: string;
    category?: string;
    updated_at?: string;
  } = {};

  // checks if the task completion status is being updated
  if (completed !== undefined) {

    if (typeof completed !== "boolean") {
      res.status(400).json({
        error: "Invalid completion status.",
      });

      return;
    }

    updates.completed = completed;
  }

  // checks if the task text is being updated
  if (text !== undefined) {

    if (
      typeof text !== "string" ||
      text.trim().length === 0
    ) {
      res.status(400).json({
        error: "Task text cannot be empty.",
      });

      return;
    }

    updates.text = text.trim();
  }

  try {

    // checks if the task category is being updated
    if (category !== undefined) {

      if (!isValidCategoryName(category)) {
        res.status(400).json({
          error: "Invalid category.",
        });

        return;
      }

      const taskCategory = await findUserCategory(
        req.supabase,
        req.user.id,
        category
      );

      if (!taskCategory) {
        res.status(400).json({
          error: "This category does not exist.",
        });

        return;
      }

      updates.category = taskCategory;
    }

    // prevents empty update requests
    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        error: "No task updates were provided.",
      });

      return;
    }

    // updates the time the task was last changed
    updates.updated_at = new Date().toISOString();

    // updates the task belonging to the user
    const { data, error } = await req.supabase
      .from("daily_tasks")
      .update(updates)
      .eq("id", id)
      .eq("user_id", req.user.id)
      .select()
      .maybeSingle();

    // checks if there was an error updating the task
    if (error) {
      res.status(500).json({
        error: "Unable to update task.",
      });

      return;
    }

    // checks if the task exists
    if (!data) {
      res.status(404).json({
        error: "Task not found.",
      });

      return;
    }

    res.status(200).json(data);

  } catch {
    res.status(500).json({
      error: "Unable to update task.",
    });
  }
});

// deletes a task belonging to the user
router.delete("/:id", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;

  // checks if the task id is valid
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid task id.",
    });

    return;
  }

  // deletes the task from supabase
  const { data, error } = await req.supabase
    .from("daily_tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", req.user.id)
    .select("id")
    .maybeSingle();

  // checks if there was an error deleting the task
  if (error) {
    res.status(500).json({
      error: "Unable to delete task.",
    });

    return;
  }

  // checks if the task exists
  if (!data) {
    res.status(404).json({
      error: "Task not found.",
    });

    return;
  }

  res.status(200).json({
    message: "Task deleted successfully.",
  });
});

export default router;
