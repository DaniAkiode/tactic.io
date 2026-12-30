// Goals page: create, list, edit, complete, archive and delete goals.

import {
  GOAL_CATEGORIES,
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
} from './store.js';
import { formatDate, getLocalDate } from './utils.js';

// ---------- Page elements ----------

const form = document.getElementById('goal-form');
const formHeading = document.getElementById('form-heading');
const submitButton = document.getElementById('submit-button');
const cancelEditButton = document.getElementById('cancel-edit');
const filterCategory = document.getElementById('filter-category');
const filterStatus = document.getElementById('filter-status');
const goalList = document.getElementById('goal-list');
const emptyMessage = document.getElementById('goal-empty');
const message = document.getElementById('message');

// ID of the goal being edited, or null when creating a new one.
let editingId = null;

// ---------- Small helpers ----------

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function showMessage(text) {
  message.textContent = text;
  message.hidden = false;
}

function clearMessage() {
  message.hidden = true;
  message.textContent = '';
}

// Run an action, and show its error on the page instead of failing silently.
async function safely(action) {
  clearMessage();
  try {
    await action();
  } catch (error) {
    console.error(error);
    showMessage(error.message || 'Something went wrong. Please try again.');
  }
}

function fillCategoryOptions(select) {
  for (const category of GOAL_CATEGORIES) {
    const option = el('option', '', category);
    option.value = category;
    select.append(option);
  }
}

// ---------- Form: create and edit ----------

function startEditing(goal) {
  editingId = goal.id;
  form.elements.title.value = goal.title;
  form.elements.description.value = goal.description ?? '';
  form.elements.category.value = goal.category;
  form.elements.target_date.value = goal.target_date ?? '';

  formHeading.textContent = 'Edit goal';
  submitButton.textContent = 'Save changes';
  cancelEditButton.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
  form.elements.title.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  formHeading.textContent = 'New goal';
  submitButton.textContent = 'Add goal';
  cancelEditButton.hidden = true;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  safely(async () => {
    const fields = {
      title: form.elements.title.value,
      description: form.elements.description.value,
      category: form.elements.category.value,
      target_date: form.elements.target_date.value,
    };

    if (editingId) {
      await updateGoal(editingId, fields);
    } else {
      await createGoal(fields);
    }

    resetForm();
    await renderGoals();
  });
});

cancelEditButton.addEventListener('click', resetForm);

// ---------- List ----------

function matchesFilters(goal) {
  const category = filterCategory.value;
  const status = filterStatus.value;

  if (category !== 'all' && goal.category !== category) return false;
  if (status === 'current') return goal.status !== 'archived';
  if (status !== 'all' && goal.status !== status) return false;
  return true;
}

// Buttons for each goal. `data-action` tells the click handler what to do.
function buildActions(goal) {
  const actions = el('div', 'button-row');

  const addButton = (label, action) => {
    const button = el('button', '', label);
    button.type = 'button';
    button.dataset.action = action;
    button.dataset.id = goal.id;
    actions.append(button);
  };

  addButton('Edit', 'edit');

  if (goal.status === 'active') addButton('Mark completed', 'complete');
  if (goal.status === 'completed') addButton('Reopen', 'reopen');

  if (goal.status === 'archived') {
    addButton('Unarchive', 'unarchive');
  } else {
    addButton('Archive', 'archive');
  }

  addButton('Delete', 'delete');
  return actions;
}

function buildGoalItem(goal) {
  const item = el('li', `item goal-${goal.status}`);

  const header = el('div', 'item-header');
  header.append(el('strong', '', goal.title));
  header.append(el('span', 'status-tag', goal.status));
  item.append(header);

  const details = [goal.category];
  if (goal.target_date) {
    let target = `Target: ${formatDate(goal.target_date)}`;
    if (goal.status === 'active' && goal.target_date < getLocalDate()) {
      target += ' (overdue)';
    }
    details.push(target);
  }
  item.append(el('p', 'muted', details.join(' · ')));

  if (goal.description) {
    item.append(el('p', '', goal.description));
  }

  item.append(buildActions(goal));
  return item;
}

async function renderGoals() {
  const allGoals = await getGoals();

  // Newest first.
  const goals = allGoals
    .filter(matchesFilters)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  goalList.replaceChildren(...goals.map(buildGoalItem));

  if (allGoals.length === 0) {
    emptyMessage.textContent = 'No goals yet. Add your first goal above.';
    emptyMessage.hidden = false;
  } else if (goals.length === 0) {
    emptyMessage.textContent = 'No goals match these filters.';
    emptyMessage.hidden = false;
  } else {
    emptyMessage.hidden = true;
  }
}

// One click handler for every button in the list.
goalList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;

  safely(async () => {
    const goal = (await getGoals()).find((g) => g.id === id);
    if (!goal) throw new Error('That goal no longer exists.');

    switch (action) {
      case 'edit':
        startEditing(goal);
        return;
      case 'complete':
        await updateGoal(id, { status: 'completed' });
        break;
      case 'reopen':
      case 'unarchive':
        await updateGoal(id, { status: 'active' });
        break;
      case 'archive':
        await updateGoal(id, { status: 'archived' });
        break;
      case 'delete':
        if (!confirm(`Delete "${goal.title}"? This can't be undone.`)) return;
        await deleteGoal(id);
        if (editingId === id) resetForm();
        break;
    }

    await renderGoals();
  });
});

filterCategory.addEventListener('change', renderGoals);
filterStatus.addEventListener('change', renderGoals);

// ---------- Start ----------

fillCategoryOptions(form.elements.category);
fillCategoryOptions(filterCategory);
safely(renderGoals);
