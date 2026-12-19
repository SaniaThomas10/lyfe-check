
import { apiRequest } from "./api";

// tests the connection between the frontend and backend
export async function testApiConnection() {
  try {

    // checks if the backend can verify the logged in user
    const authResult = await apiRequest("/auth/me");

    console.log("Authentication successful:", authResult);

    // checks if the backend can get data from supabase
    const databaseResult = await apiRequest("/database/test");

    console.log("Database connection successful:", databaseResult);

  } catch (error) {

    // displays any errors with the connection
    console.error("API connection failed:", error);

  }
}
