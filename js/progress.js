// Progress calculations. Plain functions with no page or storage code,
// so they're easy to test and reuse (Stage 11's overall progress uses them too).

import { getLocalDate } from './utils.js';

// The last `n` days as "YYYY-MM-DD", newest first, including today.
export function lastNDates(n, today = new Date()) {
  const dates = [];
  for (let i = 0; i < n; i++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    dates.push(getLocalDate(day));
  }
  return dates;
}

// How many check-ins were done out of how many were possible, for some habits
// over some dates.
//
// A habit only counts from the day it was created, so a habit added today
// counts as 1 possible check-in, not 7.
//
// Returns { done, possible, percent }. `percent` is null when nothing was possible.
export function habitProgress(habits, completions, dates) {
  let done = 0;
  let possible = 0;

  for (const habit of habits) {
    const startDate = getLocalDate(new Date(habit.created_at));
    const trackedDays = new Set(dates.filter((date) => date >= startDate));
    possible += trackedDays.size;

    done += completions.filter(
      (completion) => completion.habit_id === habit.id && trackedDays.has(completion.completed_on),
    ).length;
  }

  const percent = possible > 0 ? Math.round((done / possible) * 100) : null;
  return { done, possible, percent };
}
