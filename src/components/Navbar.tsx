
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { supabase } from "../lib/supabase";
import "./Navbar.css";

// gets the initials from the user's name
function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function Navbar() {

  // stores the initials of the signed in user
  const [initials, setInitials] = useState("");

  // gets the information of the user signed into the app
  useEffect(() => {

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {

        const user = session?.user;

        // checks if there is a signed in user
        if (!user) {
          setInitials("");
          return;
        }

        // gets the user's name from their account
        const name =
          user.user_metadata?.full_name ||
          user.user_metadata?.name;

        // uses the user's name if available
        if (typeof name === "string" && name.trim()) {
          setInitials(getInitials(name));
        } else {

          // uses the email if the account does not have a name
          const emailName = (user.email || "")
            .split("@")[0]
            .replace(/[._-]+/g, " ")
            .replace(/[0-9]/g, "");

          setInitials(getInitials(emailName) || "U");
        }
      });

    // removes the listener when leaving the component
    return () => subscription.unsubscribe();

  }, []);

  return (
    <header className="navbar">

      {/* top section of the navbar */}
      <div className="navbar-top">

        {/* lyfe check logo */}
        <NavLink to="/" className="navbar-logo">
          <img
            src="/images/lyfe-check-logo.png"
            alt="LYFE CHECK Logo"
          />
        </NavLink>

        {/* buttons on the right */}
        <div className="navbar-actions">

          {/* ai assistant button */}
          <button
            className="navbar-ai-button"
            type="button"
          >
            AI Assistant
          </button>

          {/* profile circle with the user's initials */}
          <NavLink
            to="/profile"
            className="navbar-profile"
            aria-label="Profile"
          >
            {initials}
          </NavLink>

        </div>
      </div>

      {/* navigation links */}
      <nav className="navbar-links">

        <NavLink to="/" end>
          Home
        </NavLink>

        <NavLink to="/calendar">
          Calendar
        </NavLink>

        <NavLink to="/todo">
          To-Do
        </NavLink>

        <NavLink to="/journal">
          Journal
        </NavLink>

      </nav>
    </header>
  );
}

export default Navbar;
