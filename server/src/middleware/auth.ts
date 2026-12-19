
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import type {
  User,
  SupabaseClient,
} from "@supabase/supabase-js";

import {
  createSupabaseClient,
} from "../config/supabase";

// Extend the Express request interface.
declare global {
  namespace Express {
    interface Request {
      user?: User;
      supabase?: SupabaseClient;
    }
  }
}

// Verify the user's authentication token.
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {

  const authHeader = req.headers.authorization;

  // Check whether an access token was provided.
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Authentication required.",
    });

    return;
  }

  const accessToken = authHeader
    .slice(7)
    .trim();

  if (!accessToken) {
    res.status(401).json({
      error: "Missing access token.",
    });

    return;
  }

  try {

    // Create a client using the user's access token.
    const supabase =
      createSupabaseClient(accessToken);

    // Verify the token with Supabase Authentication.
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(accessToken);

    // Reject invalid or expired authentication.
    if (error || !user) {
      res.status(401).json({
        error: "Invalid or expired session.",
      });

      return;
    }

    // Attach the verified user to the request.
    req.user = user;

    // Attach the authenticated Supabase client.
    req.supabase = supabase;

    // Continue to the requested API endpoint.
    next();

  } catch {

    res.status(500).json({
      error: "Unable to verify authentication.",
    });

  }
}
