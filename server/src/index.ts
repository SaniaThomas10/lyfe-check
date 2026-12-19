
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createSupabaseClient } from "./config/supabase";
import { requireAuth } from "./middleware/auth";
import moodRoutes from "./routes/moodRoutes";
import taskRoutes from "./routes/taskRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import journalRoutes from "./routes/journalRoutes";
import eventRoutes from "./routes/eventRoutes";

// loads the environment variables
dotenv.config();

// creates the express application
const app = express();

// sets the port for the backend
const PORT = Number(process.env.PORT || 3001);

// sets the url for the frontend
const FRONTEND_URL =
  process.env.FRONTEND_URL || "http://localhost:5173";

// allows the frontend to communicate with the backend
app.use(
  cors({
    origin: FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// allows the backend to receive json data
app.use(express.json({ limit: "100kb" }));

// displays information about the backend
app.get("/", (_req, res) => {
  res.json({
    application: "LYFE CHECK",
    service: "Backend API",
    version: "1.0.0",
    status: "running",
  });
});

// checks if the backend is running
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "LYFE CHECK API",
    timestamp: new Date().toISOString(),
  });
});

// checks if the supabase client can be created
app.get("/api/supabase/health", async (_req, res) => {

  try {

    const supabase = createSupabaseClient();

    const { error } = await supabase.auth.getUser();

    if (
      error &&
      error.name !== "AuthSessionMissingError"
    ) {
      res.status(503).json({
        status: "unavailable",
        service: "Supabase",
      });

      return;
    }

    res.status(200).json({
      status: "configured",
      service: "Supabase",
      message: "Supabase client initialized.",
      timestamp: new Date().toISOString(),
    });

  } catch {
    res.status(503).json({
      status: "unavailable",
      service: "Supabase",
    });
  }
});

// gets the information of the logged in user
app.get("/api/auth/me", requireAuth, (req, res) => {
  res.status(200).json({
    message: "Authentication successful.",
    user: {
      id: req.user?.id,
      email: req.user?.email,
      created_at: req.user?.created_at,
    },
  });
});

// checks if the backend can get data from supabase
app.get(
  "/api/database/test",
  requireAuth,
  async (req, res) => {

    try {

      if (!req.supabase || !req.user) {
        res.status(401).json({
          error: "Authentication required.",
        });

        return;
      }

      // gets the number of moods saved by the user
      const { count, error } = await req.supabase
        .from("mood_entries")
        .select("id", {
          count: "exact",
          head: true,
        })
        .eq("user_id", req.user.id);

      if (error) {
        res.status(503).json({
          status: "unavailable",
          error: "Database query failed.",
        });

        return;
      }

      res.status(200).json({
        status: "connected",
        database: "Supabase PostgreSQL",
        table: "mood_entries",
        recordCount: count ?? 0,
      });

    } catch {
      res.status(500).json({
        status: "error",
        error: "Database connection test failed.",
      });
    }
  }
);

// connects the mood routes to the backend
app.use("/api/moods", moodRoutes);

// connects the task routes to the backend
app.use("/api/tasks", taskRoutes);

// connects the category routes to the backend
app.use("/api/categories", categoryRoutes);

// connects the journal routes to the backend
app.use("/api/journals", journalRoutes);

// connects the calendar event routes to the backend
app.use("/api/events", eventRoutes);

// handles requests to endpoints that do not exist
app.use((_req, res) => {
  res.status(404).json({
    error: "Endpoint not found.",
  });
});

// starts the backend server
app.listen(PORT, "127.0.0.1", () => {
  console.log("--------------------------------");
  console.log("LYFE CHECK Backend");
  console.log("--------------------------------");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Frontend: ${FRONTEND_URL}`);
  console.log("--------------------------------");

  console.log("API Endpoints:");
  console.log("GET /api/health");
  console.log("GET /api/supabase/health");
  console.log("GET /api/auth/me");
  console.log("GET /api/database/test");
  console.log("--------------------------------");

  console.log("Mood Endpoints:");
  console.log("GET /api/moods");
  console.log("GET /api/moods/:date");
  console.log("POST /api/moods");
  console.log("DELETE /api/moods/:date");
  console.log("--------------------------------");

  console.log("Task Endpoints:");
  console.log("GET /api/tasks");
  console.log("POST /api/tasks");
  console.log("PATCH /api/tasks/:id");
  console.log("DELETE /api/tasks/:id");
  console.log("--------------------------------");

  console.log("Category Endpoints:");
  console.log("GET /api/categories");
  console.log("POST /api/categories");
  console.log("--------------------------------");

  console.log("Journal Endpoints:");
  console.log("GET /api/journals");
  console.log("GET /api/journals/:id");
  console.log("POST /api/journals");
  console.log("PATCH /api/journals/:id");
  console.log("DELETE /api/journals/:id");
  console.log("--------------------------------");

  console.log("Calendar Endpoints:");
  console.log("GET /api/events");
  console.log("GET /api/events/:id");
  console.log("POST /api/events");
  console.log("PATCH /api/events/:id");
  console.log("DELETE /api/events/:id");
  console.log("--------------------------------");
});
