
import { useEffect, useState } from "react";
import {
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { AuthUserContext } from "../lib/authUser";
import { supabase } from "../lib/supabase";

// protects pages that require authentication
function ProtectedRoute() {

  const location = useLocation();

  // stores the current supabase session
  const [session, setSession] =
    useState<Session | null>(null);

  // waits until authentication has been checked
  const [loading, setLoading] = useState(true);

  // stores authentication errors
  const [error, setError] = useState("");

  useEffect(() => {

    let active = true;
    let authChanged = false;

    // listens for changes to the users session
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {

        if (!active) return;

        authChanged = true;

        setSession(newSession);
        setLoading(false);
        setError("");
      }
    );

    // checks for an existing login session
    async function checkSession() {

      try {

        const {
          data,
          error: sessionError,
        } = await supabase.auth.getSession();

        // prevents an older session from replacing a newer one
        if (!active || authChanged) return;

        if (sessionError) {
          throw sessionError;
        }

        setSession(data.session);

      } catch (err) {

        if (!active || authChanged) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to check your session."
        );

      } finally {

        if (active) {
          setLoading(false);
        }
      }
    }

    checkSession();

    // removes the listener when leaving the component
    return () => {

      active = false;

      subscription.unsubscribe();
    };

  }, []);

  // displays a loading screen while checking authentication
  if (loading) {

    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "transparent",
          color: "#d1c9d2",
          fontFamily: "Inter, Segoe UI, sans-serif",
        }}
        role="status"
      >
        Checking your LYFE CHECK session...
      </main>
    );
  }

  // displays an error instead of opening protected pages
  if (error) {

    return (
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
          padding: "24px",
          color: "#d1c9d2",
          textAlign: "center",
        }}
        role="alert"
      >

        <h2>Unable to verify your session</h2>

        <p>{error}</p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            padding: "12px 20px",
            border: "none",
            borderRadius: "12px",
            background:
              "linear-gradient(105deg, #d52278, #8952f5)",
            color: "#ffffff",
          }}
        >
          Try again
        </button>

      </main>
    );
  }

  // redirects users who are not signed in
  if (!session) {

    return (
      <Navigate
        to="/login"
        state={{ from: location }}
        replace
      />
    );
  }

  // shares the signed in user with protected pages
  // resets the protected pages when the account changes
  return (
    <AuthUserContext.Provider
      key={session.user.id}
      value={session.user}
    >
      <Outlet />
    </AuthUserContext.Provider>
  );
}

export default ProtectedRoute;
