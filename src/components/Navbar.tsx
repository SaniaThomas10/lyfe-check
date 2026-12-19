
import { NavLink } from "react-router-dom";
import { useAuthUser } from "../lib/authUser";
import "./Navbar.css";

function Navbar() {

  // gets the initials of the signed in user
  const { initials } = useAuthUser();

  return (
    <header className="navbar">

      {/* top section of the navbar */}
      <div className="navbar-top">

        {/* lyfe check logo */}
        <NavLink
          to="/"
          className="navbar-logo"
        >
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

          {/* profile circle with the users initials */}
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
