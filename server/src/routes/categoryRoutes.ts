
import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import {
  DEFAULT_CATEGORIES,
  isValidCategoryName,
  isReservedCategory,
} from "../utils/taskCategories";

const router = Router();

// Default emojis for built-in categories.
const DEFAULT_CATEGORY_EMOJIS: Record<string, string> = {
  Personal: "🏠",
  School: "📚",
  Work: "💼",
  Health: "❤️",
  Other: "📁",
  Uncategorized: "📋",
};

// Default emoji for custom categories.
const DEFAULT_EMOJI = "📁";

// Checks whether a category ID is a valid UUID.
function isValidId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  );
}

// Validates the selected emoji.
function isValidEmoji(emoji: unknown): emoji is string {
  if (typeof emoji !== "string") {
    return false;
  }

  const value = emoji.trim();

  return (
    value.length > 0 &&
    [...value].length <= 32 &&
    /[\p{Extended_Pictographic}\p{Regional_Indicator}\u20E3]/u.test(value) &&
    /^[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200D\uFE0F\uFE0E\u20E3#*0-9\u{E0020}-\u{E007F}]+$/u.test(value) &&
    [...new Intl.Segmenter(undefined, {
      granularity: "grapheme",
    }).segment(value)].length === 1
  );
}

// Makes sure the user is authenticated.
router.use(requireAuth);

// Gets all categories available to the user.
router.get("/", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { data, error } = await req.supabase
    .from("task_categories")
    .select("id, name, emoji, created_at")
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: true });

  if (error) {
    res.status(500).json({
      error: "Unable to get categories.",
    });

    return;
  }

  // Detailed format for the new category interface.
  if (req.query.details === "true") {
    const defaultCategories = DEFAULT_CATEGORIES.map(
      (name) => ({
        id: null,
        name,
        emoji: DEFAULT_CATEGORY_EMOJIS[name] || DEFAULT_EMOJI,
        isDefault: true,
      })
    );

    const customCategories = (data ?? []).map(
      (category) => ({
        ...category,
        isDefault: false,
      })
    );

    res.status(200).json([
      ...defaultCategories,
      ...customCategories,
    ]);

    return;
  }

  // Preserves compatibility with the current frontend.
  res.status(200).json([
    ...DEFAULT_CATEGORIES,
    ...(data ?? []).map((category) => category.name),
  ]);
});

// Creates a new custom category.
router.post("/", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { name, emoji = DEFAULT_EMOJI } = req.body ?? {};

  if (!isValidCategoryName(name)) {
    res.status(400).json({
      error: "Category names must be between 1 and 30 characters.",
    });

    return;
  }

  const categoryName = name.trim();

  if (isReservedCategory(categoryName)) {
    res.status(409).json({
      error: "This category name is already in use.",
    });

    return;
  }

  if (!isValidEmoji(emoji)) {
    res.status(400).json({
      error: "Please select a valid emoji.",
    });

    return;
  }

  const { data, error } = await req.supabase
    .from("task_categories")
    .insert({
      user_id: req.user.id,
      name: categoryName,
      emoji: emoji.trim(),
    })
    .select()
    .single();

  if (error?.code === "23505") {
    res.status(409).json({
      error: "This category name is already in use.",
    });

    return;
  }

  if (error) {
    res.status(500).json({
      error: "Unable to create category.",
    });

    return;
  }

  res.status(201).json(data);
});

// Updates a custom category's name or emoji.
router.patch("/:id", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;
  const { name, emoji } = req.body ?? {};

  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid category ID.",
    });

    return;
  }

  const updates: {
    name?: string;
    emoji?: string;
  } = {};

  // Validates the new category name.
  if (name !== undefined) {
    if (!isValidCategoryName(name)) {
      res.status(400).json({
        error: "Category names must be between 1 and 30 characters.",
      });

      return;
    }

    if (isReservedCategory(name.trim())) {
      res.status(409).json({
        error: "This category name is already in use.",
      });

      return;
    }

    updates.name = name.trim();
  }

  // Validates the new emoji.
  if (emoji !== undefined) {
    if (!isValidEmoji(emoji)) {
      res.status(400).json({
        error: "Please select a valid emoji.",
      });

      return;
    }

    updates.emoji = emoji.trim();
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({
      error: "No category changes were provided.",
    });

    return;
  }

  // The database trigger updates associated task names.
  const { data, error } = await req.supabase
    .from("task_categories")
    .update(updates)
    .eq("id", id)
    .eq("user_id", req.user.id)
    .select()
    .maybeSingle();

  if (error?.code === "23505") {
    res.status(409).json({
      error: "This category name is already in use.",
    });

    return;
  }

  if (error) {
    res.status(500).json({
      error: "Unable to update category.",
    });

    return;
  }

  if (!data) {
    res.status(404).json({
      error: "Category not found.",
    });

    return;
  }

  res.status(200).json(data);
});

// Deletes a custom category.
router.delete("/:id", async (req, res) => {
  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { id } = req.params;

  if (!isValidId(id)) {
    res.status(400).json({
      error: "Invalid category ID.",
    });

    return;
  }

  // The database trigger moves associated tasks
  // to Uncategorized without deleting them.
  const { data, error } = await req.supabase
    .from("task_categories")
    .delete()
    .eq("id", id)
    .eq("user_id", req.user.id)
    .select("id, name")
    .maybeSingle();

  if (error) {
    res.status(500).json({
      error: "Unable to delete category.",
    });

    return;
  }

  if (!data) {
    res.status(404).json({
      error: "Category not found.",
    });

    return;
  }

  res.status(200).json({
    message: "Category deleted successfully.",
    category: data,
  });
});

export default router;
