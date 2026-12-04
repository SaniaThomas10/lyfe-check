
import { useState, useEffect } from "react";
import "./JournalPrompt.css";

// defines the column used from the dataset
type PromptRow = {
  step_1_write: string;
};

// randomly selects a prompt from the dataset
function getRandomPrompt(
  prompts: string[],
  currentPrompt = ""
) {

  // removes the current prompt so it is not selected again
  const availablePrompts = prompts.filter(
    (prompt) => prompt !== currentPrompt
  );

  // checks if there are any other prompts available
  if (availablePrompts.length === 0) {
    return currentPrompt;
  }

  // selects a random prompt
  const randomIndex = Math.floor(
    Math.random() * availablePrompts.length
  );

  return availablePrompts[randomIndex];
}

function JournalPrompt() {

  // stores all valid prompts loaded from the dataset
  const [prompts, setPrompts] = useState<string[]>([]);

  // stores the current journal prompt
  const [prompt, setPrompt] = useState("");

  // tracks whether the dataset is loading
  const [loading, setLoading] = useState(true);

  // stores any errors that occur while loading
  const [error, setError] = useState("");

  // allows the user to retry loading the dataset
  const [retryCount, setRetryCount] = useState(0);

  // loads the json dataset when the component opens
  useEffect(() => {

    // allows the request to be cancelled
    const controller = new AbortController();

    // retrieves the journal prompts
    async function loadPrompts() {

      setLoading(true);
      setError("");
      setPrompts([]);
      setPrompt("");

      try {

        // fetches the real json dataset
        const response = await fetch(
          "/data/evidence-en.json",
          {
            signal: controller.signal,
          }
        );

        // checks whether the request was successful
        if (!response.ok) {
          throw new Error(
            `Unable to load dataset: ${response.status}`
          );
        }

        // converts the response into javascript data
        const data: PromptRow[] = await response.json();

        // verifies that the dataset contains an array
        if (!Array.isArray(data)) {
          throw new Error("Invalid dataset format.");
        }

        // gets the writing prompts and removes empty
        // or duplicate prompts
        const validPrompts = [
          ...new Set(
            data
              .map((row) =>
                typeof row?.step_1_write === "string"
                  ? row.step_1_write.trim()
                  : ""
              )
              .filter(
                (prompt) => prompt.length > 0
              )
          ),
        ];

        // prevents updating state after cancellation
        if (controller.signal.aborted) {
          return;
        }

        // stores the valid prompts in state
        setPrompts(validPrompts);

        // selects the first random prompt
        if (validPrompts.length > 0) {
          setPrompt(
            getRandomPrompt(validPrompts)
          );
        }

      } catch (error) {

        // ignores errors caused by cancelling the request
        if (controller.signal.aborted) {
          return;
        }

        console.error(
          "Unable to load journal prompts:",
          error
        );

        // displays an error message to the user
        setError(
          "Unable to load journal prompts. Please try again."
        );

      } finally {

        // stops loading after the request finishes
        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    }

    // starts loading the dataset
    loadPrompts();

    // cancels the request when the component closes
    return () => {
      controller.abort();
    };

  }, [retryCount]);

  // changes the current prompt to a new random prompt
  function changePrompt() {
    setPrompt((currentPrompt) =>
      getRandomPrompt(
        prompts,
        currentPrompt
      )
    );
  }

  // attempts to load the dataset again
  function retryLoading() {
    setRetryCount(
      (previousCount) => previousCount + 1
    );
  }

  return (
    <section className="journal-prompt-card">

      {/* journal inspiration heading */}
      <div className="journal-prompt-header">
        <h2>Journal Inspiration</h2>
      </div>

      {/* explains what the journal prompt is for */}
      <p className="journal-prompt-description">
        Not sure what to write about? Find a little
        inspiration to get your thoughts flowing.
      </p>

      {/* displays the current dataset state */}
      <div
        className={
          `journal-prompt-content${error ? " journal-prompt-error" : ""}`
        }
        aria-live="polite"
        aria-busy={loading}
      >

        {/* loading state */}
        {loading ? (

          <div className="journal-prompt-status">

            <span
              className="journal-prompt-spinner"
              aria-hidden="true"
            />

            <p>Loading journal prompts...</p>

          </div>

        ) : error ? (

          /* error state */
          <p role="alert">{error}</p>

        ) : prompts.length === 0 ? (

          /* empty state */
          <p className="journal-prompt-empty">
            No journal prompts available.
          </p>

        ) : (

          /* successful data state */
          <p>{prompt}</p>

        )}

      </div>

      {/* dataset source and action button */}
      <div className="journal-prompt-footer">

        <a
          className="journal-prompt-source"
          href="https://getsintera.com/resources/prompts/mental-health-journal-prompts"
          target="_blank"
          rel="noopener noreferrer"
        >
          Prompts by Sintera
        </a>

        {/* displays a retry button if loading fails */}
        {error ? (

          <button
            type="button"
            className="journal-prompt-button"
            onClick={retryLoading}
          >
            <span aria-hidden="true">↻</span>
            Try Again
          </button>

        ) : (

          /* selects another random prompt */
          <button
            type="button"
            className="journal-prompt-button"
            onClick={changePrompt}
            disabled={loading || prompts.length < 2}
          >
            <span aria-hidden="true">↻</span>
            New Prompt
          </button>

        )}

      </div>

    </section>
  );
}

export default JournalPrompt;
