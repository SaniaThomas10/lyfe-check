
import { supabase } from "./supabase";

// gets the backend api url
const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:3001/api";

// sends authenticated requests to the backend
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {

  // gets the current users session
  const { data, error } = await supabase.auth.getSession();

  // checks if the user is logged in
  if (error || !data.session) {
    throw new Error("You must be logged in.");
  }

  // gets the users access token
  const accessToken = data.session.access_token;

  // sets the headers for the request
  const headers = new Headers(options.headers);

  headers.set("Content-Type", "application/json");
  headers.set("Authorization", `Bearer ${accessToken}`);

  // sends the request to the backend
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // gets the response from the backend
  const result = await response.json();

  // checks if there was an error with the request
  if (!response.ok) {
    throw new Error(
      result.error || "Something went wrong."
    );
  }

  // returns the data from the backend
  return result as T;
}
