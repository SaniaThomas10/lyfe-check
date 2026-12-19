
import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import {
  DEFAULT_CATEGORIES,
  isValidCategoryName,
  isReservedCategory,
} from "../utils/taskCategories";

const router = Router();

// makes sure the user is logged in
router.use(requireAuth);

// gets all the categories available to the user
router.get("/", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  // gets the custom categories from supabase
  const { data, error } = await req.supabase
    .from("task_categories")
    .select("name")
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: true });

  // checks if there was an error getting the categories
  if (error) {
    res.status(500).json({
      error: "Unable to get categories.",
    });

    return;
  }

  // combines the default and custom categories
  const categories = [
    ...DEFAULT_CATEGORIES,
    ...(data ?? []).map((category) => category.name),
  ];

  // sends the categories back to the frontend
  res.status(200).json(categories);
});

// creates a new custom category
router.post("/", async (req, res) => {

  if (!req.supabase || !req.user) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const { name } = req.body ?? {};

  // checks if the category name is valid
  if (!isValidCategoryName(name)) {
    res.status(400).json({
      error: "Category names must be between 1 and 30 characters.",
    });

    return;
  }

  const categoryName = name.trim();

  // prevents users from creating reserved categories
  if (isReservedCategory(categoryName)) {
    res.status(409).json({
      error: "This category name is already in use.",
    });

    return;
  }

  // saves the new category to supabase
  const { data, error } = await req.supabase
    .from("task_categories")
    .insert({
      user_id: req.user.id,
      name: categoryName,
    })
    .select()
    .single();

  // checks if the category already exists
  if (error?.code === "23505") {
    res.status(409).json({
      error: "This category name is already in use.",
    });

    return;
  }

  // checks if there was an error saving the category
  if (error) {
    res.status(500).json({
      error: "Unable to create category.",
    });

    return;
  }

  // sends the saved category back to the frontend
  res.status(201).json(data);
});

export default router;
