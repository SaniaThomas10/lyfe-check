
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import "./Login.css";

type AuthMode = "signin" | "signup";

function Login() {
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>("signin");

  // stores the user's first and last name
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isSignUp = mode === "signup";

  // switches between sign in and sign up
  function switchMode() {
    setMode(isSignUp ? "signin" : "signup");
    setPassword("");
    setError("");
    setMessage("");
    setShowPassword(false);
  }

  // handles signing in and creating an account
  async function handleEmailAuth(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setMessage("");

    // checks if the user entered their first name
    if (isSignUp && !firstName.trim()) {
      setError("Please enter your first name.");
      return;
    }

    // checks if the user entered their last name
    if (isSignUp && !lastName.trim()) {
      setError("Please enter your last name.");
      return;
    }

    // checks if the user entered their email and password
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    // makes sure the password has at least 6 characters
    if (password.length < 6) {
      setError(
        "Your password must have at least 6 characters."
      );
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {

        // creates an account and saves the user's information
        const { data, error: signUpError } =
          await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {

              // saves the user's name to their account
              data: {
                first_name: firstName.trim(),
                last_name: lastName.trim(),

                // combines both names for the profile icon
                full_name: `${firstName.trim()} ${lastName.trim()}`,
              },

              emailRedirectTo:
                `${window.location.origin}/login`,
            },
          });

        if (signUpError) {
          throw signUpError;
        }

        // takes the user to the home page if signed in
        if (data.session) {
          navigate("/", { replace: true });
        } else {

          // tells the user to confirm their email
          setMessage(
            "Check your email for a confirmation link. " +
            "Once confirmed, return here to sign in."
          );

          setPassword("");
        }
      } else {

        // signs the user into their existing account
        const { error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });

        if (signInError) {
          throw signInError;
        }

        navigate("/", { replace: true });
      }
    } catch (err) {

      // displays an error if something goes wrong
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // allows the user to sign in with google
  async function handleGoogleSignIn() {
    setError("");
    setMessage("");
    setGoogleLoading(true);

    try {
      const { error: googleError } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: window.location.origin,
          },
        });

      if (googleError) {
        throw googleError;
      }

      // browser redirects to google automatically

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to Google."
      );

      setGoogleLoading(false);
    }
  }

  // sends the user an email to reset their password
  async function handlePasswordReset() {
    setError("");
    setMessage("");

    // checks if the user entered their email
    if (!email.trim()) {
      setError(
        "Enter your email address first, then click Forgot password."
      );
      return;
    }

    setLoading(true);

    try {
      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo:
              `${window.location.origin}/reset-password`,
          }
        );

      if (resetError) {
        throw resetError;
      }

      setMessage(
        "If an account exists for this email, " +
        "you'll receive password reset instructions."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send password reset email."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <div className="login-container">

        {/* left side of the login page */}
        <section className="login-branding">

          {/* lyfe check logo */}
          <img
            src="/images/lyfe-check-logo.png"
            alt="LYFE CHECK"
            className="login-logo"
          />

          <div className="login-tagline">
            <span className="tagline-dot" />
            YOUR DAY, IN FOCUS
          </div>

          <h1>
            Make space for what
            <br />
            matters <span>most.</span>
          </h1>

          <p className="login-description">
            Bring your plans, habits, moods, and reflections
            together in one calm place built to help you
            move through each day with intention.
          </p>

          {/* displays the main features of lyfe check */}
          <div className="login-features">

            <div className="login-feature">
              <span className="feature-number">01</span>
              <strong>Plan</strong>
              <p>your time</p>
            </div>

            <div className="login-feature">
              <span className="feature-number">02</span>
              <strong>Check in</strong>
              <p>with yourself</p>
            </div>

            <div className="login-feature">
              <span className="feature-number">03</span>
              <strong>Reflect</strong>
              <p>on progress</p>
            </div>

          </div>
        </section>

        {/* right side of the login page */}
        <section className="login-card">

          {/* security icon at the top of the login card */}
          <div className="login-security-icon">
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>

          <p className="login-eyebrow">
            WELCOME TO LYFECHECK
          </p>

          {/* changes the heading depending on the selected mode */}
          <h2>
            {isSignUp
              ? "Create your space"
              : "Sign in to your space"}
          </h2>

          <p className="login-card-description">
            {isSignUp
              ? "Start tracking your routines, reflections, and daily progress."
              : "Keep your routines, reflections, and daily progress together."}
          </p>

          {/* displays error messages */}
          {error && (
            <div
              className="auth-alert auth-error"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* displays success messages */}
          {message && (
            <div
              className="auth-alert auth-success"
              role="status"
            >
              {message}
            </div>
          )}

          {/* form for signing in or creating an account */}
          <form
            className="login-form"
            onSubmit={handleEmailAuth}
          >

            {/* only displays the name fields when signing up */}
            {isSignUp && (
              <>

                {/* first name label */}
                <label htmlFor="login-first-name">
                  First Name
                </label>

                <div className="login-input-wrapper">

                  {/* first name icon */}
                  <span
                    className="input-icon"
                    aria-hidden="true"
                  >
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                    </svg>
                  </span>

                  {/* gets the user's first name */}
                  <input
                    id="login-first-name"
                    type="text"
                    placeholder="Enter your first name"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(event) =>
                      setFirstName(event.target.value)
                    }
                    required
                  />

                </div>

                {/* last name label */}
                <label htmlFor="login-last-name">
                  Last Name
                </label>

                <div className="login-input-wrapper">

                  {/* last name icon */}
                  <span
                    className="input-icon"
                    aria-hidden="true"
                  >
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                    </svg>
                  </span>

                  {/* gets the user's last name */}
                  <input
                    id="login-last-name"
                    type="text"
                    placeholder="Enter your last name"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(event) =>
                      setLastName(event.target.value)
                    }
                    required
                  />

                </div>

              </>
            )}

            {/* email address label */}
            <label htmlFor="login-email">
              Email address
            </label>

            <div className="login-input-wrapper">

              {/* email icon */}
              <span
                className="input-icon"
                aria-hidden="true"
              >
                ✉
              </span>

              {/* gets the user's email address */}
              <input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                required
              />
            </div>

            {/* password label and requirements */}
            <div className="password-label-row">
              <label htmlFor="login-password">
                Password
              </label>

              <span>6+ characters</span>
            </div>

            <div className="login-input-wrapper">

              {/* password icon */}
              <span
                className="input-icon"
                aria-hidden="true"
              >
                ♙
              </span>

              {/* gets the user's password */}
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete={
                  isSignUp
                    ? "new-password"
                    : "current-password"
                }
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                minLength={6}
                required
              />

              {/* allows the user to show or hide their password */}
              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showPassword ? "Hide" : "Show"}
              </button>

            </div>

            {/* only displays forgot password when signing in */}
            {!isSignUp && (
              <button
                type="button"
                className="forgot-password"
                onClick={handlePasswordReset}
                disabled={loading || googleLoading}
              >
                Forgot password?
              </button>
            )}

            {/* button for signing in or creating an account */}
            <button
              type="submit"
              className="login-submit"
              disabled={loading || googleLoading}
            >
              {loading
                ? "Please wait..."
                : isSignUp
                  ? "Create account"
                  : "Sign in"}
            </button>

          </form>

          {/* separates the email and google login options */}
          <div className="login-divider">
            <span>OR CONTINUE WITH</span>
          </div>

          {/* allows the user to continue with google */}
          <button
            type="button"
            className="google-login"
            onClick={handleGoogleSignIn}
            disabled={loading || googleLoading}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 5.38 6.56 13.22 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.27 5.48-4.8 7.18l7.73 6C44.38 38.03 46.98 31.89 46.98 24.55Z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48Z"
              />
            </svg>

            {googleLoading
              ? "Connecting to Google..."
              : "Continue with Google"}
          </button>

          {/* allows the user to switch between sign in and sign up */}
          <div className="login-switch">

            {isSignUp
              ? "Already have an account?"
              : "Don't have an account?"}

            <button
              type="button"
              onClick={switchMode}
              disabled={loading || googleLoading}
            >
              {isSignUp ? "Sign in" : "Sign up"}
            </button>

          </div>

          {/* information about account security */}
          <div className="login-info">
            <span aria-hidden="true">ⓘ</span>

            <p>
              Your account is secured through Supabase
              Authentication. Your personal information
              is protected by account-based access controls.
            </p>
          </div>

          {/* text at the bottom of the login card */}
          <p className="login-footer">
            A personal space to plan, check in, and reflect.
          </p>

        </section>
      </div>
    </main>
  );
}

export default Login;
