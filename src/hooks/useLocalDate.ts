
import { useEffect, useState } from "react";

import {
  getTodayDate,
  millisecondsUntilMidnight,
} from "../lib/dates";

// Tracks the user's current local calendar date.
export function useLocalDate(): string {
  const [today, setToday] = useState(getTodayDate);

  useEffect(() => {
    let midnightTimer:
      ReturnType<typeof setTimeout> | undefined;

    // Refresh the current date.
    function refreshDate() {
      const currentDate = getTodayDate();

      setToday((previousDate) =>
        previousDate === currentDate
          ? previousDate
          : currentDate
      );
    }

    // Schedule the next local midnight refresh.
    function scheduleMidnightRefresh() {
      if (midnightTimer !== undefined) {
        clearTimeout(midnightTimer);
      }

      midnightTimer = setTimeout(() => {
        refreshDate();
        scheduleMidnightRefresh();
      }, millisecondsUntilMidnight() + 100);
    }

    // Refresh when the user returns to the app.
    function handleFocus() {
      refreshDate();
      scheduleMidnightRefresh();
    }

    // Handle browser tabs returning from the background.
    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        handleFocus();
      }
    }

    refreshDate();
    scheduleMidnightRefresh();

    // Periodic fallback for timezone changes,
    // sleeping computers and delayed browser timers.
    const dateCheckInterval = setInterval(
      handleFocus,
      60_000
    );

    window.addEventListener("focus", handleFocus);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    // Clean up when the component is removed.
    return () => {
      if (midnightTimer !== undefined) {
        clearTimeout(midnightTimer);
      }

      clearInterval(dateCheckInterval);

      window.removeEventListener(
        "focus",
        handleFocus
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  return today;
}
