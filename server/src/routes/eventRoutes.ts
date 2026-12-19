
import { Router } from "express";
import { requireAuth } from "../middleware/auth";

const router = Router();

// checks if an event id is a valid uuid
function isValidId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  );
}

// checks if the event date is valid
function isValidDate(date: unknown): date is string {

  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    date.startsWith("0000")
  ) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

// checks if the optional event time is valid
function isValidTime(time: unknown): time is string | null {
  return (
    time === null ||
    (
      typeof time === "string" &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    )
  );
}

// checks if the event title is valid
function isValidTitle(title: unknown): title is string {
  return (
    typeof title === "string" &&
    title.trim().length > 0 &&
    title.trim().length <= 200
  );
}

// makes sure the user is logged in
router.use(requireAuth);

// prevents calendar responses from being cached
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// gets all the users calendar events
router.get("/", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  // gets the events from supabase
  const { data, error } = await req.supabase
    .from("calendar_events")
    .select("*")
    .eq("user_id", req.user.id)
    .order("date", { ascending: true })
    .order("time", {
      ascending: true,
      nullsFirst: true,
    })
    .order("id", { ascending: true });

  // checks if there was an error getting the events
  if (error) {
    res.status(500).json({
      error: "Unable to get calendar events.",
    });

    return;
  }

  res.status(200).json(data ?? []);
});

// gets an individual calendar event
router.get("/:id", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;

  // checks if the event id is valid
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid event id.",
    });

    return;
  }

  // gets the event belonging to the user
  const { data, error } = await req.supabase
    .from("calendar_events")
    .select("*")
    .eq("id", id)
    .eq("user_id", req.user.id)
    .maybeSingle();

  if (error) {
    res.status(500).json({
      error: "Unable to get calendar event.",
    });

    return;
  }

  // checks if the event exists
  if (!data) {
    res.status(404).json({
      error: "Calendar event not found.",
    });

    return;
  }

  res.status(200).json(data);
});

// creates a new calendar event
router.post("/", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const {
    title,
    date,
    time = null,
  } = req.body ?? {};

  // checks if the event title is valid
  if (!isValidTitle(title)) {
    res.status(400).json({
      error: "Event titles must contain 1 to 200 characters.",
    });

    return;
  }

  // checks if the event date is valid
  if (!isValidDate(date)) {
    res.status(400).json({
      error: "Invalid event date.",
    });

    return;
  }

  // checks if the event time is valid
  if (!isValidTime(time)) {
    res.status(400).json({
      error: "Invalid event time.",
    });

    return;
  }

  // saves the calendar event to supabase
  const { data, error } = await req.supabase
    .from("calendar_events")
    .insert({
      user_id: req.user.id,
      title: title.trim(),
      date: date,
      time: time,
    })
    .select()
    .single();

  // checks if there was an error saving the event
  if (error) {
    res.status(500).json({
      error: "Unable to create calendar event.",
    });

    return;
  }

  res.status(201).json(data);
});

// updates an existing calendar event
router.patch("/:id", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;

  const {
    title,
    date,
    time,
  } = req.body ?? {};

  // checks if the event id is valid
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid event id.",
    });

    return;
  }

  // stores the information being updated
  const updates: {
    title?: string;
    date?: string;
    time?: string | null;
    updated_at?: string;
  } = {};

  // checks if the title is being updated
  if (title !== undefined) {

    if (!isValidTitle(title)) {
      res.status(400).json({
        error: "Invalid event title.",
      });

      return;
    }

    updates.title = title.trim();
  }

  // checks if the date is being updated
  if (date !== undefined) {

    if (!isValidDate(date)) {
      res.status(400).json({
        error: "Invalid event date.",
      });

      return;
    }

    updates.date = date;
  }

  // checks if the time is being updated
  if (time !== undefined) {

    if (!isValidTime(time)) {
      res.status(400).json({
        error: "Invalid event time.",
      });

      return;
    }

    updates.time = time;
  }

  // prevents empty update requests
  if (Object.keys(updates).length === 0) {
    res.status(400).json({
      error: "No event updates were provided.",
    });

    return;
  }

  // updates the time the event was last changed
  updates.updated_at = new Date().toISOString();

  // updates the event belonging to the user
  const { data, error } = await req.supabase
    .from("calendar_events")
    .update(updates)
    .eq("id", id)
    .eq("user_id", req.user.id)
    .select()
    .maybeSingle();

  if (error) {
    res.status(500).json({
      error: "Unable to update calendar event.",
    });

    return;
  }

  // checks if the event exists
  if (!data) {
    res.status(404).json({
      error: "Calendar event not found.",
    });

    return;
  }

  res.status(200).json(data);
});

// deletes a calendar event
router.delete("/:id", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;

  // checks if the event id is valid
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid event id.",
    });

    return;
  }

  // deletes the event belonging to the user
  const { data, error } = await req.supabase
    .from("calendar_events")
    .delete()
    .eq("id", id)
    .eq("user_id", req.user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    res.status(500).json({
      error: "Unable to delete calendar event.",
    });

    return;
  }

  // checks if the event exists
  if (!data) {
    res.status(404).json({
      error: "Calendar event not found.",
    });

    return;
  }

  res.status(200).json({
    message: "Calendar event deleted successfully.",
  });
});

export default router;
