// The "done today" checkbox for a habit, shared by the Habits page and the Dashboard.

import { completeHabit, uncompleteHabit } from './store.js';
import { getLocalDate } from './utils.js';
import { el } from './ui.js';

// Build a checkbox with a label. `data-habit-id` tells the page's change handler
// which habit it's for.
export function buildDoneCheckbox(habitId, done, labelText = 'Done today', className = 'done-toggle') {
  const label = el('label', className);
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = done;
  checkbox.dataset.habitId = habitId;
  label.append(checkbox, ` ${labelText}`);
  return label;
}

// Save a checkbox's new state for today. If saving fails, the tick is undone
// and the error is passed on, so the checkbox never shows something unsaved.
// Returns true if the habit is now done.
export async function saveDoneCheckbox(checkbox) {
  const done = checkbox.checked;
  const { habitId } = checkbox.dataset;

  try {
    if (done) {
      await completeHabit(habitId, getLocalDate());
    } else {
      await uncompleteHabit(habitId, getLocalDate());
    }
  } catch (error) {
    checkbox.checked = !done;
    throw error;
  }

  return done;
}

// Find the habit checkbox that triggered a change event, if any.
export function habitCheckboxFrom(event) {
  return event.target.closest('input[type="checkbox"][data-habit-id]');
}
