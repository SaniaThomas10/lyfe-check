export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_BYTES = 72;
export const MAX_NAME_LENGTH = 50;

// checks if the email address has a valid format
export function isValidEmail(email: string): boolean {
  const trimmedEmail = email.trim();

  return (
    trimmedEmail.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
  );
}

// checks if the user entered a valid name
export function isValidName(name: string): boolean {
  const trimmedName = name.trim();

  return (
    trimmedName.length > 0 &&
    trimmedName.length <= MAX_NAME_LENGTH
  );
}

// checks if a new password meets the requirements
export function validatePassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Your password must have at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  // checks the password size in bytes
  const passwordBytes = new TextEncoder().encode(password).length;

  if (passwordBytes > MAX_PASSWORD_BYTES) {
    return "Your password is too long. Please use a shorter password.";
  }

  if (!password.trim()) {
    return "Your password cannot contain only spaces.";
  }

  return null;
}

// stores the pages users can return to after signing in
const allowedRoutes = new Set([
  "/",
  "/todo",
  "/calendar",
  "/journal",
  "/profile",
]);

// makes sure the user is redirected to a page within lyfe check
export function getSafeRedirect(state: unknown): string {
  if (!state || typeof state !== "object") {
    return "/";
  }

  const from = (state as { from?: unknown }).from;

  if (typeof from === "string") {
    return allowedRoutes.has(from) ? from : "/";
  }

  if (!from || typeof from !== "object") {
    return "/";
  }

  const pathname = (from as { pathname?: unknown }).pathname;

  if (
    typeof pathname === "string" &&
    allowedRoutes.has(pathname)
  ) {
    return pathname;
  }

  return "/";
}