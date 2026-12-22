import { Router } from "express";
import { requireAuth } from "../middleware/auth";

import {
  findUserCategory,
  isValidCategoryName,
} from "../utils/taskCategories";

import {
  isValidDate,
  validateRecurrence,
  occursOnDate,
  type RecurrenceSchedule,
} from "../utils/recurrence";

const router = Router();

// checks if a task id is a valid uuid
function isValidId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  );
}

// provides a fallback date for older frontend requests
// new frontend requests provide the user's local date
function getFallbackDate(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find(
    (part) => part.type === "year"
  )?.value;

  const month = parts.find(
    (part) => part.type === "month"
  )?.value;

  const day = parts.find(
    (part) => part.type === "day"
  )?.value;

  return `${year}-${month}-${day}`;
}

// requires authentication for every task endpoint
router.use(requireAuth);

// --------------------------------------------------
// GET /tasks
// retrieves tasks scheduled for a specific date
// --------------------------------------------------

router.get("/", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const date = req.query.date ?? getFallbackDate();

  if (!isValidDate(date)) {
    res.status(400).json({
      error: "Invalid task date.",
    });

    return;
  }

  // retrieves active task definitions belonging to the user
  const { data: tasks, error: taskError } =
    await req.supabase
      .from("daily_tasks")
      .select("*")
      .eq("user_id", req.user.id)
      .eq("is_active", true)
      .lte("scheduled_date", date)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

  if (taskError) {
    res.status(500).json({
      error: "Unable to get tasks.",
    });

    return;
  }

  // filters tasks using their recurrence rules
  const scheduledTasks = (tasks ?? []).filter(
    (task) =>
      occursOnDate(
        task as RecurrenceSchedule,
        date
      )
  );

  // retrieves completion records for the selected date
  const {
    data: occurrences,
    error: occurrenceError,
  } = await req.supabase
    .from("task_occurrences")
    .select(
      "task_id, completed, completed_at"
    )
    .eq("user_id", req.user.id)
    .eq("scheduled_date", date);

  if (occurrenceError) {
    res.status(500).json({
      error: "Unable to get task completion records.",
    });

    return;
  }

  // maps completion records to their task ids
  const occurrenceMap = new Map(
    (occurrences ?? []).map((occurrence) => [
      occurrence.task_id,
      occurrence,
    ])
  );

  // combines task definitions with daily completion records
  const results = scheduledTasks.map((task) => {
    const occurrence = occurrenceMap.get(task.id);

    return {
      ...task,
      occurrence_date: date,
      completed: occurrence?.completed ?? false,
      completed_at: occurrence?.completed_at ?? null,
    };
  });

  res.status(200).json(results);
});

// --------------------------------------------------
// GET /tasks/history/day
// retrieves all scheduled tasks for a historical date
// --------------------------------------------------

router.get("/history/day", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { date } = req.query;

  // validates the selected calendar date
  if (!isValidDate(date)) {
    res.status(400).json({
      error: "Invalid history date.",
    });

    return;
  }

  // retrieves task definitions including archived tasks
  const { data: tasks, error: taskError } =
    await req.supabase
      .from("daily_tasks")
      .select("*")
      .eq("user_id", req.user.id)
      .lte("scheduled_date", date)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

  if (taskError) {
    res.status(500).json({
      error: "Unable to retrieve historical tasks.",
    });

    return;
  }

  // retrieves completion records for the selected date
  const {
    data: occurrences,
    error: occurrenceError,
  } = await req.supabase
    .from("task_occurrences")
    .select(
      "task_id, completed, completed_at"
    )
    .eq("user_id", req.user.id)
    .eq("scheduled_date", date);

  if (occurrenceError) {
    res.status(500).json({
      error: "Unable to retrieve historical completions.",
    });

    return;
  }

  // associates completion records with their task definitions
  const occurrenceMap = new Map(
    (occurrences ?? []).map((occurrence) => [
      occurrence.task_id,
      occurrence,
    ])
  );

  // determines which tasks belong to the selected date
  const historicalTasks = (tasks ?? []).filter(
    (task) => {
      // preserves existing recorded occurrences
      if (occurrenceMap.has(task.id)) {
        return true;
      }

      // checks whether the task was scheduled for this date
      if (
        !occursOnDate(
          task as RecurrenceSchedule,
          date
        )
      ) {
        return false;
      }

      // includes active tasks that match their schedule
      if (task.is_active) {
        return true;
      }

      // avoids inventing history for legacy archived tasks
      if (!task.archived_on) {
        return false;
      }

      // includes scheduled days before or on the archive date
      return date <= task.archived_on;
    }
  );

  // combines historical tasks with their completion status
  const results = historicalTasks.map((task) => {
    const occurrence = occurrenceMap.get(task.id);

    return {
      ...task,
      occurrence_date: date,
      completed: occurrence?.completed ?? false,
      completed_at: occurrence?.completed_at ?? null,
    };
  });

  res.status(200).json(results);
});

// --------------------------------------------------
// GET /tasks/history
// retrieves recorded occurrences within a date range
// --------------------------------------------------

router.get("/history", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { from, to } = req.query;

  if (
    !isValidDate(from) ||
    !isValidDate(to) ||
    from > to
  ) {
    res.status(400).json({
      error: "Please provide a valid date range.",
    });

    return;
  }

  const { data, error } = await req.supabase
    .from("task_occurrences")
    .select(`
      id,
      task_id,
      scheduled_date,
      completed,
      completed_at,
      daily_tasks (
        text,
        category,
        recurrence_type,
        is_active
      )
    `)
    .eq("user_id", req.user.id)
    .gte("scheduled_date", from)
    .lte("scheduled_date", to)
    .order("scheduled_date", {
      ascending: false,
    })
    .order("id", {
      ascending: true,
    });

  if (error) {
    res.status(500).json({
      error: "Unable to retrieve task history.",
    });

    return;
  }

  res.status(200).json(data ?? []);
});

// --------------------------------------------------
// POST /tasks
// creates a one-time or recurring task
// --------------------------------------------------

router.post("/", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const {
    text,
    category,
    scheduled_date = getFallbackDate(),
    recurrence_type = "none",
    recurrence_days = [],
    recurrence_end = null,
  } = req.body ?? {};

  // validates task text
  if (
    typeof text !== "string" ||
    text.trim().length === 0 ||
    text.trim().length > 500
  ) {
    res.status(400).json({
      error: "Task text must contain 1 to 500 characters.",
    });

    return;
  }

  // validates the selected category
  if (!isValidCategoryName(category)) {
    res.status(400).json({
      error: "Please select a valid category.",
    });

    return;
  }

  // stores the recurrence schedule
  const schedule = {
    scheduled_date,
    recurrence_type,
    recurrence_days,
    recurrence_end,
  };

  // validates the recurrence schedule
  // a valid schedule returns null
  // an invalid schedule returns an error message
  const recurrenceError = validateRecurrence(schedule);

  if (recurrenceError !== null) {
    res.status(400).json({
      error: recurrenceError,
    });

    return;
  }

  try {
    // checks if the selected category belongs to the user
    // or is one of the default categories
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

    // saves the task definition and recurrence settings
    const { data, error } = await req.supabase
      .from("daily_tasks")
      .insert({
        user_id: req.user.id,
        text: text.trim(),
        category: taskCategory,
        completed: false,
        is_active: true,
        scheduled_date,
        recurrence_type,
        recurrence_days,
        recurrence_end,
      })
      .select()
      .single();

    if (error) {
      res.status(500).json({
        error: "Unable to create task.",
      });

      return;
    }

    // returns the newly created task
    res.status(201).json({
      ...data,
      occurrence_date: null,
      completed: false,
      completed_at: null,
    });

  } catch {
    res.status(500).json({
      error: "Unable to create task.",
    });
  }
});

// --------------------------------------------------
// PATCH /tasks/:id/completion
// updates completion for a specific task occurrence
// --------------------------------------------------

router.patch("/:id/completion", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;
  const { date, completed } = req.body ?? {};

  // validates the task id
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid task ID.",
    });

    return;
  }

  // validates the occurrence date
  if (!isValidDate(date)) {
    res.status(400).json({
      error: "Invalid occurrence date.",
    });

    return;
  }

  // validates completion status
  if (typeof completed !== "boolean") {
    res.status(400).json({
      error: "Invalid completion status.",
    });

    return;
  }

  // retrieves the active task belonging to the user
  const { data: task, error: taskError } =
    await req.supabase
      .from("daily_tasks")
      .select("*")
      .eq("id", id)
      .eq("user_id", req.user.id)
      .eq("is_active", true)
      .maybeSingle();

  if (taskError) {
    res.status(500).json({
      error: "Unable to retrieve task.",
    });

    return;
  }

  if (!task) {
    res.status(404).json({
      error: "Task not found.",
    });

    return;
  }

  // prevents completion on unscheduled dates
  if (
    !occursOnDate(
      task as RecurrenceSchedule,
      date
    )
  ) {
    res.status(400).json({
      error: "This task is not scheduled for that date.",
    });

    return;
  }

  // records the completion timestamp
  // incomplete tasks have no completion timestamp
  const completedAt = completed
    ? new Date().toISOString()
    : null;

  // attempts to create the occurrence
  // a unique constraint prevents duplicate daily records
  const {
    data: insertedOccurrence,
    error: insertError,
  } = await req.supabase
    .from("task_occurrences")
    .insert({
      task_id: id,
      user_id: req.user.id,
      scheduled_date: date,
      completed,
      completed_at: completedAt,
    })
    .select(
      "task_id, scheduled_date, completed, completed_at"
    )
    .single();

  // returns the newly created occurrence
  if (!insertError && insertedOccurrence) {
    res.status(200).json({
      ...task,
      occurrence_date:
        insertedOccurrence.scheduled_date,
      completed:
        insertedOccurrence.completed,
      completed_at:
        insertedOccurrence.completed_at,
    });

    return;
  }

  // postgresql error 23505 indicates a duplicate record
  // other errors must not be treated as duplicates
  if (insertError?.code !== "23505") {
    res.status(500).json({
      error: "Unable to save task completion.",
    });

    return;
  }

  // updates only the columns that authenticated users
  // have permission to modify
  const {
    data: updatedOccurrence,
    error: updateError,
  } = await req.supabase
    .from("task_occurrences")
    .update({
      completed,
      completed_at: completedAt,
    })
    .eq("task_id", id)
    .eq("user_id", req.user.id)
    .eq("scheduled_date", date)
    .select(
      "task_id, scheduled_date, completed, completed_at"
    )
    .maybeSingle();

  if (updateError || !updatedOccurrence) {
    res.status(500).json({
      error: "Unable to update task completion.",
    });

    return;
  }

  // returns the updated occurrence
  res.status(200).json({
    ...task,
    occurrence_date:
      updatedOccurrence.scheduled_date,
    completed:
      updatedOccurrence.completed,
    completed_at:
      updatedOccurrence.completed_at,
  });
});

// --------------------------------------------------
// PATCH /tasks/:id
// updates task text or category
// --------------------------------------------------

router.patch("/:id", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;

  const {
    text,
    category,
    completed,
  } = req.body ?? {};

  // validates the task id
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid task ID.",
    });

    return;
  }

  // completion must be updated through its own endpoint
  if (completed !== undefined) {
    res.status(400).json({
      error: "Use the task completion endpoint.",
    });

    return;
  }

  // stores the task fields being updated
  const updates: {
    text?: string;
    category?: string;
    updated_at?: string;
  } = {};

  // validates updated task text
  if (text !== undefined) {
    if (
      typeof text !== "string" ||
      text.trim().length === 0 ||
      text.trim().length > 500
    ) {
      res.status(400).json({
        error: "Task text must contain 1 to 500 characters.",
      });

      return;
    }

    updates.text = text.trim();
  }

  try {
    // validates updated category
    if (category !== undefined) {
      if (!isValidCategoryName(category)) {
        res.status(400).json({
          error: "Invalid category.",
        });

        return;
      }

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

      updates.category = taskCategory;
    }

    // prevents empty update requests
    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        error: "No task updates were provided.",
      });

      return;
    }

    // updates the last modified timestamp
    updates.updated_at =
      new Date().toISOString();

    // updates the active task belonging to the user
    const { data, error } = await req.supabase
      .from("daily_tasks")
      .update(updates)
      .eq("id", id)
      .eq("user_id", req.user.id)
      .eq("is_active", true)
      .select()
      .maybeSingle();

    if (error) {
      res.status(500).json({
        error: "Unable to update task.",
      });

      return;
    }

    if (!data) {
      res.status(404).json({
        error: "Task not found.",
      });

      return;
    }

    // returns the updated task
    res.status(200).json(data);

  } catch {
    res.status(500).json({
      error: "Unable to update task.",
    });
  }
});

// --------------------------------------------------
// DELETE /tasks/:id
// archives a task while preserving historical records
// --------------------------------------------------

router.delete("/:id", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;

  // retrieves the user's local archive date
  const archiveDate =
    req.query.date ?? getFallbackDate();

  // validates the task id
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid task ID.",
    });

    return;
  }

  // validates the archive date
  if (!isValidDate(archiveDate)) {
    res.status(400).json({
      error: "Invalid archive date.",
    });

    return;
  }

  // archives the task without deleting its occurrences
  const { data, error } = await req.supabase
    .from("daily_tasks")
    .update({
      is_active: false,
      archived_on: archiveDate,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", req.user.id)
    .eq("is_active", true)
    .select("id")
    .maybeSingle();

  if (error) {
    res.status(500).json({
      error: "Unable to archive task.",
    });

    return;
  }

  if (!data) {
    res.status(404).json({
      error: "Task not found.",
    });

    return;
  }

  // confirms that the task was archived
  res.status(200).json({
    message: "Task archived successfully.",
  });
});

export default router;