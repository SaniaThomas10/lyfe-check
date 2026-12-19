
import { Router } from "express";
import { requireAuth } from "../middleware/auth";

const router = Router();

// available mood options
const moodOptions = [
  "Amazing",
  "Good",
  "Okay",
  "Low",
  "Stressed",
];

// checks if the date is in the correct format
function isValidDate(date: unknown): date is string {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);

  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
}

// makes sure the user is logged in before accessing any mood routes
router.use(requireAuth);

// gets all the moods saved by the user
router.get("/", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { data, error } = await req.supabase
    .from("mood_entries")
    .select("*")
    .eq("user_id", req.user.id)
    .order("entry_date", { ascending: false });

  // checks if there was an error getting the moods
  if (error) {
    res.status(500).json({
      error: "Unable to get mood entries.",
    });

    return;
  }

  // sends the moods back to the frontend
  res.status(200).json(data);
});

// gets the users mood for a specific date
router.get("/:date", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { date } = req.params;

  // checks if the date is valid
  if (!isValidDate(date)) {
    res.status(400).json({
      error: "Invalid date.",
    });

    return;
  }

  const { data, error } = await req.supabase
    .from("mood_entries")
    .select("*")
    .eq("user_id", req.user.id)
    .eq("entry_date", date)
    .maybeSingle();

  if (error) {
    res.status(500).json({
      error: "Unable to get mood entry.",
    });

    return;
  }

  // returns null if the user has not saved a mood for this date
  res.status(200).json(data);
});

// saves or updates the users mood
router.post("/", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { mood, entry_date } = req.body ?? {};

  // checks if the selected mood is valid
  if (
    typeof mood !== "string" ||
    !moodOptions.includes(mood)
  ) {
    res.status(400).json({
      error: "Invalid mood selection.",
    });

    return;
  }

  // checks if the date is valid
  if (!isValidDate(entry_date)) {
    res.status(400).json({
      error: "Invalid entry date.",
    });

    return;
  }

  // saves the mood or updates it if one already exists for that date
  const { data, error } = await req.supabase
    .from("mood_entries")
    .upsert(
      {
        user_id: req.user.id,
        mood: mood,
        entry_date: entry_date,
      },
      {
        onConflict: "user_id,entry_date",
      }
    )
    .select()
    .single();

  // checks if there was an error saving the mood
  if (error) {
    res.status(500).json({
      error: "Unable to save mood.",
    });

    return;
  }

  // sends the saved mood back to the frontend
  res.status(200).json(data);
});

// deletes the users mood for a specific date
router.delete("/:date", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { date } = req.params;

  if (!isValidDate(date)) {
    res.status(400).json({
      error: "Invalid date.",
    });

    return;
  }

  const { error } = await req.supabase
    .from("mood_entries")
    .delete()
    .eq("user_id", req.user.id)
    .eq("entry_date", date);

  if (error) {
    res.status(500).json({
      error: "Unable to delete mood.",
    });

    return;
  }

  res.status(200).json({
    message: "Mood deleted successfully.",
  });
});

export default router;
