
// Returns a fallback emoji based on the category name.
export function getCategoryIcon(category: string): string {
  switch (category.toLowerCase()) {
    case "personal":
      return "🌱";

    case "school":
      return "📚";

    case "work":
      return "💼";

    case "health":
      return "💧";

    case "fitness":
    case "gym":
    case "exercise":
      return "🏃";

    case "productivity":
      return "⚡";

    case "shopping":
      return "🛍️";

    case "finance":
      return "💰";

    case "home":
      return "🏠";

    case "other":
      return "📌";

    case "uncategorized":
      return "📋";

    default:
      return "🏷️";
  }
}
