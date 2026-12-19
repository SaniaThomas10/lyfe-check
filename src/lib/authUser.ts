
import { createContext, useContext } from "react";
import type { User } from "@supabase/supabase-js";

// shares the signed in user with protected pages
export const AuthUserContext =
  createContext<User | null>(null);

// gets a clean name from account metadata
function cleanName(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

// gets the information displayed for the signed in user
export function useAuthUser() {

  const user = useContext(AuthUserContext);

  if (!user) {
    throw new Error("Authentication required.");
  }

  // gets the users account information
  const metadata = user.user_metadata;
  const email = user.email || "";

  const firstAndLast = [
    cleanName(metadata.first_name),
    cleanName(metadata.last_name),
  ]
    .filter(Boolean)
    .join(" ");

  // gets the users name from their account
  const name =
    cleanName(metadata.full_name) ||
    cleanName(metadata.name) ||
    firstAndLast ||
    email.split("@")[0] ||
    "LYFE CHECK Member";

  // creates the initials from the users name
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map(part => Array.from(part)[0])
    .join("")
    .toUpperCase();

  // gets the date the account was created
  const created = new Date(user.created_at);

  const memberSince =
    Number.isNaN(created.getTime())
      ? ""
      : created.toLocaleDateString(
          "en-US",
          {
            month: "long",
            year: "numeric",
          }
        );

  return {
    name,
    email,
    initials,
    memberSince,
  };
}

