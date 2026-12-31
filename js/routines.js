// Routines page: create, edit and delete routines, and add, remove
// and reorder the habits in each one.

import {
  getHabits,
  getRoutines,
  getRoutineHabits,
  createRoutine,
  updateRoutine,
  deleteRoutine,
  addHabitToRoutine,
  removeHabitFromRoutine,
  moveHabitInRoutine,
} from './store.js';
import { el, actionButton, safely } from './ui.js';

// ---------- Page elements ----------

const form = document.getElementById('routine-form');
const formHeading = document.getElementById('form-heading');
const submitButton = document.getElementById('submit-button');
const cancelEditButton = document.getElementById('cancel-edit');
const routineList = document.getElementById('routine-list');
const emptyMessage = document.getElementById('routine-empty');

// ID of the routine being edited, or null when creating a new one.
let editingId = null;

// ---------- Form: create and edit ----------

function startEditing(routine) {
  editingId = routine.id;
  form.elements.name.value = routine.name;
  form.elements.description.value = routine.description ?? '';

  formHeading.textContent = 'Edit routine';
  submitButton.textContent = 'Save changes';
  cancelEditButton.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
  form.elements.name.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  formHeading.textContent = 'New routine';
  submitButton.textContent = 'Add routine';
  cancelEditButton.hidden = true;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  safely(async () => {
    const fields = {
      name: form.elements.name.value,
      description: form.elements.description.value,
    };

    if (editingId) {
      await updateRoutine(editingId, fields);
    } else {
      await createRoutine(fields);
    }

    resetForm();
    await renderRoutines();
  });
});

cancelEditButton.addEventListener('click', resetForm);

// ---------- List ----------

// A button for one habit inside a routine. It carries both IDs.
function habitButton(label, action, routineId, habitId) {
  const button = actionButton(label, action, routineId);
  button.dataset.habitId = habitId;
  return button;
}

// The ordered habits in a routine, each with up / down / remove buttons.
function buildRoutineHabits(routine, links, habitsById) {
  if (links.length === 0) {
    return el('p', 'muted', 'No habits in this routine yet. Add one below.');
  }

  const list = el('ol', 'routine-habits');
  links.forEach((link, index) => {
    const habit = habitsById.get(link.habit_id);
    if (!habit) return;

    const row = el('li', 'routine-habit');
    const name = habit.archived_at ? `${habit.title} (archived)` : habit.title;
    row.append(el('span', '', name));

    const buttons = el('span', 'button-row');
    const up = habitButton('↑', 'move-up', routine.id, habit.id);
    up.disabled = index === 0;
    up.setAttribute('aria-label', `Move ${habit.title} up`);
    const down = habitButton('↓', 'move-down', routine.id, habit.id);
    down.disabled = index === links.length - 1;
    down.setAttribute('aria-label', `Move ${habit.title} down`);
    buttons.append(up, down, habitButton('Remove', 'remove-habit', routine.id, habit.id));

    row.append(buttons);
    list.append(row);
  });
  return list;
}

// A dropdown of active habits not already in this routine, plus an "Add" button.
function buildAddHabit(routine, links, habits) {
  const inRoutine = new Set(links.map((link) => link.habit_id));
  const available = habits.filter((habit) => !habit.archived_at && !inRoutine.has(habit.id));

  const row = el('div', 'button-row add-habit');

  if (habits.filter((habit) => !habit.archived_at).length === 0) {
    const text = el('p', 'muted', 'You have no habits yet. ');
    const link = el('a', '', 'Create a habit →');
    link.href = 'habits.html';
    text.append(link);
    row.append(text);
    return row;
  }

  if (available.length === 0) {
    row.append(el('p', 'muted', 'All your habits are already in this routine.'));
    return row;
  }

  const select = el('select', 'add-habit-select');
  select.setAttribute('aria-label', `Habit to add to ${routine.name}`);
  for (const habit of available) {
    const option = el('option', '', habit.title);
    option.value = habit.id;
    select.append(option);
  }

  row.append(select, actionButton('Add habit', 'add-habit', routine.id));
  return row;
}

function buildRoutineItem(routine, links, habits, habitsById) {
  const item = el('li', 'item');

  item.append(el('strong', '', routine.name));
  if (routine.description) item.append(el('p', 'muted', routine.description));

  item.append(buildRoutineHabits(routine, links, habitsById));
  item.append(buildAddHabit(routine, links, habits));

  const actions = el('div', 'button-row');
  actions.append(
    actionButton('Edit', 'edit', routine.id),
    actionButton('Delete routine', 'delete', routine.id),
  );
  item.append(actions);

  return item;
}

async function renderRoutines() {
  const [routines, links, habits] = await Promise.all([
    getRoutines(),
    getRoutineHabits(),
    getHabits(),
  ]);

  const sortedHabits = [...habits].sort((a, b) => a.title.localeCompare(b.title));
  const habitsById = new Map(habits.map((habit) => [habit.id, habit]));
  const sortedRoutines = [...routines].sort((a, b) => a.created_at.localeCompare(b.created_at));

  routineList.replaceChildren(
    ...sortedRoutines.map((routine) => {
      const routineLinks = links
        .filter((link) => link.routine_id === routine.id)
        .sort((a, b) => a.position - b.position);
      return buildRoutineItem(routine, routineLinks, sortedHabits, habitsById);
    }),
  );
  emptyMessage.hidden = routines.length > 0;
}

// One click handler for every button in the list.
routineList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id: routineId, habitId } = button.dataset;

  safely(async () => {
    const routine = (await getRoutines()).find((r) => r.id === routineId);
    if (!routine) throw new Error('That routine no longer exists.');

    switch (action) {
      case 'edit':
        startEditing(routine);
        return;
      case 'delete':
        if (!confirm(`Delete "${routine.name}"? This can't be undone.\n\nIts habits will be kept.`)) return;
        await deleteRoutine(routineId);
        if (editingId === routineId) resetForm();
        break;
      case 'add-habit': {
        const select = button.closest('.item').querySelector('.add-habit-select');
        await addHabitToRoutine(routineId, select.value);
        break;
      }
      case 'remove-habit':
        await removeHabitFromRoutine(routineId, habitId);
        break;
      case 'move-up':
        await moveHabitInRoutine(routineId, habitId, -1);
        break;
      case 'move-down':
        await moveHabitInRoutine(routineId, habitId, 1);
        break;
    }

    await renderRoutines();
  });
});

// ---------- Start ----------

safely(renderRoutines);
