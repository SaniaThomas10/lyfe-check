
import { Router } from "express";
import { requireAuth } from "../middleware/auth";

const router = Router();

// available moods for journal entries
const JOURNAL_MOODS = [
  "Happy",
  "Excited",
  "Relaxed",
  "Neutral",
  "Tired",
  "Sad",
  "Stressed",
  "Anxious",
  "Angry",
];

// checks if a journal id is a valid uuid
function isValidId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  );
}

// checks if the journal mood is valid
function isValidMood(mood: unknown): mood is string | null {
  return (
    mood === null ||
    (
      typeof mood === "string" &&
      JOURNAL_MOODS.includes(mood)
    )
  );
}

// makes sure the user is logged in
router.use(requireAuth);

// prevents journal responses from being cached
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// gets all the users journal entries
router.get("/", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  // gets the journal entries from supabase
  const { data, error } = await req.supabase
    .from("journal_entries")
    .select("*")
    .eq("user_id", req.user.id)
    .order("date", { ascending: false })
    .order("id", { ascending: false });

  // checks if there was an error getting the entries
  if (error) {
    res.status(500).json({
      error: "Unable to get journal entries.",
    });

    return;
  }

  // sends the entries back to the frontend
  res.status(200).json(data ?? []);
});

// gets an individual journal entry
router.get("/:id", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;

  // checks if the journal id is valid
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid journal id.",
    });

    return;
  }

  // gets the journal entry belonging to the user
  const { data, error } = await req.supabase
    .from("journal_entries")
    .select("*")
    .eq("id", id)
    .eq("user_id", req.user.id)
    .maybeSingle();

  // checks if there was an error getting the entry
  if (error) {
    res.status(500).json({
      error: "Unable to get journal entry.",
    });

    return;
  }

  // checks if the journal entry exists
  if (!data) {
    res.status(404).json({
      error: "Journal entry not found.",
    });

    return;
  }

  res.status(200).json(data);
});

// creates a new journal entry
router.post("/", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const {
    title,
    content,
    mood = null,
  } = req.body ?? {};

  // prevents empty journal entries
  if (
    typeof content !== "string" ||
    content.trim() === ""
  ) {
    res.status(400).json({
      error: "Please write something before saving.",
    });

    return;
  }

  // checks if the journal title is valid
  if (
    title !== undefined &&
    typeof title !== "string"
  ) {
    res.status(400).json({
      error: "Invalid journal title.",
    });

    return;
  }

  // prevents titles that are too long
  if (
    typeof title === "string" &&
    title.trim().length > 200
  ) {
    res.status(400).json({
      error: "Journal titles cannot exceed 200 characters.",
    });

    return;
  }

  // prevents journal entries that are too long
  if (content.trim().length > 10000) {
    res.status(400).json({
      error: "Journal entries cannot exceed 10000 characters.",
    });

    return;
  }

  // checks if the optional mood is valid
  if (!isValidMood(mood)) {
    res.status(400).json({
      error: "Invalid journal mood.",
    });

    return;
  }

  // saves the journal entry to supabase
  const { data, error } = await req.supabase
    .from("journal_entries")
    .insert({
      user_id: req.user.id,
      title: title?.trim() || "Untitled Entry",
      content: content.trim(),
      mood: mood,
      favorite: false,
    })
    .select()
    .single();

  // checks if there was an error saving the entry
  if (error) {
    res.status(500).json({
      error: "Unable to save journal entry.",
    });

    return;
  }

  // sends the saved entry back to the frontend
  res.status(201).json(data);
});

// updates an existing journal entry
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
    content,
    mood,
    favorite,
  } = req.body ?? {};

  // checks if the journal id is valid
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid journal id.",
    });

    return;
  }

  // stores the information being updated
  const updates: {
    title?: string;
    content?: string;
    mood?: string | null;
    favorite?: boolean;
    updated_at?: string;
  } = {};

  // checks if the title is being updated
  if (title !== undefined) {

    if (
      typeof title !== "string" ||
      title.trim().length > 200
    ) {
      res.status(400).json({
        error: "Invalid journal title.",
      });

      return;
    }

    updates.title =
      title.trim() || "Untitled Entry";
  }

  // checks if the content is being updated
  if (content !== undefined) {

    if (
      typeof content !== "string" ||
      content.trim() === "" ||
      content.trim().length > 10000
    ) {
      res.status(400).json({
        error: "Invalid journal content.",
      });

      return;
    }

    updates.content = content.trim();
  }

  // checks if the mood is being updated
  if (mood !== undefined) {

    if (!isValidMood(mood)) {
      res.status(400).json({
        error: "Invalid journal mood.",
      });

      return;
    }

    updates.mood = mood;
  }

  // checks if the favorite status is being updated
  if (favorite !== undefined) {

    if (typeof favorite !== "boolean") {
      res.status(400).json({
        error: "Invalid favorite status.",
      });

      return;
    }

    updates.favorite = favorite;
  }

  // prevents empty update requests
  if (Object.keys(updates).length === 0) {
    res.status(400).json({
      error: "No journal updates were provided.",
    });

    return;
  }

  // updates the time the entry was last changed
  updates.updated_at = new Date().toISOString();

  // updates the journal entry belonging to the user
  const { data, error } = await req.supabase
    .from("journal_entries")
    .update(updates)
    .eq("id", id)
    .eq("user_id", req.user.id)
    .select()
    .maybeSingle();

  // checks if there was an error updating the entry
  if (error) {
    res.status(500).json({
      error: "Unable to update journal entry.",
    });

    return;
  }

  // checks if the journal entry exists
  if (!data) {
    res.status(404).json({
      error: "Journal entry not found.",
    });

    return;
  }

  res.status(200).json(data);
});

// deletes a journal entry
router.delete("/:id", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;

  // checks if the journal id is valid
  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid journal id.",
    });

    return;
  }

  // deletes the journal entry belonging to the user
  const { data, error } = await req.supabase
    .from("journal_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", req.user.id)
    .select("id")
    .maybeSingle();

  // checks if there was an error deleting the entry
  if (error) {
    res.status(500).json({
      error: "Unable to delete journal entry.",
    });

    return;
  }

  // checks if the journal entry exists
  if (!data) {
    res.status(404).json({
      error: "Journal entry not found.",
    });

    return;
  }

  res.status(200).json({
    message: "Journal entry deleted successfully.",
  });
});

export default router;
