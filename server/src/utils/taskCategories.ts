
import type { SupabaseClient } from "@supabase/supabase-js";

// default categories available to every user
export const DEFAULT_CATEGORIES = [
  "Personal",
  "School",
  "Work",
  "Health",
  "Other",
];

// names that cannot be used for custom categories
const RESERVED_CATEGORIES = [
  ...DEFAULT_CATEGORIES.map(
    (category) => category.toLowerCase()
  ),
  "uncategorized",
  "__new__",
];

// checks if a category name is valid
export function isValidCategoryName(
  name: unknown
): name is string {
  return (
    typeof name === "string" &&
    name.trim().length > 0 &&
    name.trim().length <= 30
  );
}

// checks if a category name is reserved
export function isReservedCategory(name: string) {
  return RESERVED_CATEGORIES.includes(
    name.trim().toLowerCase()
  );
}

// checks if a category is available to the user
export async function findUserCategory(
  supabase: SupabaseClient,
  userId: string,
  name: string
): Promise<string | null> {

  const categoryName = name.trim();

  // checks if the category is one of the default categories
  const defaultCategory = DEFAULT_CATEGORIES.find(
    (category) =>
      category.toLowerCase() ===
      categoryName.toLowerCase()
  );

  if (defaultCategory) {
    return defaultCategory;
  }

  // gets the custom categories created by the user
  const { data, error } = await supabase
    .from("task_categories")
    .select("name")
    .eq("user_id", userId);

  if (error) {
    throw new Error("Unable to get user categories.");
  }

  // finds the category without worrying about capitalization
  const customCategory = data?.find(
    (category) =>
      category.name.toLowerCase() ===
      categoryName.toLowerCase()
  );

  return customCategory?.name ?? null;
}
