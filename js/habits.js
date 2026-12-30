// Habits page: create, list, edit, archive and delete daily habits,
// each optionally linked to one goal.

import {
  getGoals,
  getHabits,
  createHabit,
  updateHabit,
  archiveHabit,
  unarchiveHabit,
  deleteHabit,
  getCompletionsForDate,
  completeHabit,
  uncompleteHabit,
} from './store.js';
import { getLocalDate } from './utils.js';
import { el, actionButton, safely } from './ui.js';

// ---------- Page elements ----------

const form = document.getElementById('habit-form');
const formHeading = document.getElementById('form-heading');
const submitButton = document.getElementById('submit-button');
const cancelEditButton = document.getElementById('cancel-edit');
const goalSelect = form.elements.goal_id;
const habitList = document.getElementById('habit-list');
const emptyMessage = document.getElementById('habit-empty');
const archivedSection = document.getElementById('archived-section');
const archivedSummary = document.getElementById('archived-summary');
const archivedList = document.getElementById('archived-list');

// ID of the habit being edited, or null when creating a new one.
let editingId = null;

// ---------- Goal dropdown ----------

// Fill the "Linked goal" dropdown. Archived goals are left out, unless
// `keepGoalId` is one of them (so editing a habit doesn't lose its link).
async function fillGoalOptions(keepGoalId = null) {
  const goals = await getGoals();
  const noGoal = el('option', '', 'No goal');
  noGoal.value = '';

  const options = goals
    .filter((goal) => goal.status !== 'archived' || goal.id === keepGoalId)
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((goal) => {
      const label = goal.status === 'active' ? goal.title : `${goal.title} (${goal.status})`;
      const option = el('option', '', label);
      option.value = goal.id;
      return option;
    });

  goalSelect.replaceChildren(noGoal, ...options);
}

// ---------- Form: create and edit ----------

async function startEditing(habit) {
  editingId = habit.id;
  await fillGoalOptions(habit.goal_id);

  form.elements.title.value = habit.title;
  form.elements.description.value = habit.description ?? '';
  goalSelect.value = habit.goal_id ?? '';

  formHeading.textContent = 'Edit habit';
  submitButton.textContent = 'Save changes';
  cancelEditButton.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
  form.elements.title.focus();
}

async function resetForm() {
  editingId = null;
  form.reset();
  formHeading.textContent = 'New habit';
  submitButton.textContent = 'Add habit';
  cancelEditButton.hidden = true;
  await fillGoalOptions();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  safely(async () => {
    const fields = {
      title: form.elements.title.value,
      description: form.elements.description.value,
      goal_id: goalSelect.value,
    };

    if (editingId) {
      await updateHabit(editingId, fields);
    } else {
      await createHabit(fields);
    }

    await resetForm();
    await renderHabits();
  });
});

cancelEditButton.addEventListener('click', () => safely(resetForm));

// ---------- Lists ----------

// "Done today" checkbox, only shown for active habits.
function buildDoneCheckbox(habit, doneToday) {
  const label = el('label', 'done-toggle');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = doneToday;
  checkbox.dataset.habitId = habit.id;
  label.append(checkbox, ' Done today');
  return label;
}

// `doneToday` is true/false for active habits, or null for archived ones (no checkbox).
function buildHabitItem(habit, goalsById, doneToday = null) {
  const item = el('li', doneToday ? 'item habit-done' : 'item');

  const header = el('div', 'item-header');
  header.append(el('strong', '', habit.title));
  if (doneToday !== null) header.append(buildDoneCheckbox(habit, doneToday));
  item.append(header);

  const goal = goalsById.get(habit.goal_id);
  item.append(el('p', 'muted', goal ? `Goal: ${goal.title}` : 'No goal'));

  if (habit.description) {
    item.append(el('p', '', habit.description));
  }

  const actions = el('div', 'button-row');
  actions.append(actionButton('Edit', 'edit', habit.id));
  if (habit.archived_at) {
    actions.append(actionButton('Unarchive', 'unarchive', habit.id));
  } else {
    actions.append(actionButton('Archive', 'archive', habit.id));
  }
  actions.append(actionButton('Delete', 'delete', habit.id));
  item.append(actions);

  return item;
}

async function renderHabits() {
  const [habits, goals, todaysCompletions] = await Promise.all([
    getHabits(),
    getGoals(),
    getCompletionsForDate(getLocalDate()),
  ]);
  const goalsById = new Map(goals.map((goal) => [goal.id, goal]));
  const doneToday = new Set(todaysCompletions.map((completion) => completion.habit_id));

  // Oldest first, so the daily list keeps a stable order as you add habits.
  const sorted = [...habits].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const active = sorted.filter((habit) => !habit.archived_at);
  const archived = sorted.filter((habit) => habit.archived_at);

  habitList.replaceChildren(
    ...active.map((habit) => buildHabitItem(habit, goalsById, doneToday.has(habit.id))),
  );
  emptyMessage.hidden = active.length > 0;

  archivedList.replaceChildren(...archived.map((habit) => buildHabitItem(habit, goalsById)));
  archivedSummary.textContent = `Archived habits (${archived.length})`;
  archivedSection.hidden = archived.length === 0;
}

// One click handler for the buttons in both lists.
async function handleListClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;

  await safely(async () => {
    const habit = (await getHabits()).find((h) => h.id === id);
    if (!habit) throw new Error('That habit no longer exists.');

    switch (action) {
      case 'edit':
        await startEditing(habit);
        return;
      case 'archive':
        await archiveHabit(id);
        break;
      case 'unarchive':
        await unarchiveHabit(id);
        break;
      case 'delete':
        if (!confirm(`Delete "${habit.title}"? This can't be undone, and its history will be lost.\n\nTip: archive it instead to keep its history.`)) return;
        await deleteHabit(id);
        if (editingId === id) await resetForm();
        break;
    }

    await renderHabits();
  });
}

habitList.addEventListener('click', handleListClick);
archivedList.addEventListener('click', handleListClick);

// Ticking or unticking "Done today". Uses today's date at the moment of the click.
habitList.addEventListener('change', (event) => {
  const checkbox = event.target.closest('input[type="checkbox"][data-habit-id]');
  if (!checkbox) return;

  const { habitId } = checkbox.dataset;
  const nowChecked = checkbox.checked;

  safely(async () => {
    try {
      if (nowChecked) {
        await completeHabit(habitId, getLocalDate());
      } else {
        await uncompleteHabit(habitId, getLocalDate());
      }
      checkbox.closest('.item').classList.toggle('habit-done', nowChecked);
    } catch (error) {
      checkbox.checked = !nowChecked; // Saving failed, so undo the tick.
      throw error;
    }
  });
});

// If the page stays open past midnight, refresh it when you come back,
// so yesterday's ticks don't look like today's.
let shownDate = getLocalDate();
window.addEventListener('focus', () => {
  if (getLocalDate() !== shownDate) {
    shownDate = getLocalDate();
    safely(renderHabits);
  }
});

// ---------- Start ----------

safely(async () => {
  await fillGoalOptions();
  await renderHabits();
});
