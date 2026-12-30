// Dashboard: today at a glance. Today's habits with checkboxes,
// today's progress, and active goals with their 7-day progress.

import { getGoals, getHabits, getCompletions } from './store.js';
import { formatDate, getLocalDate } from './utils.js';
import { el, safely } from './ui.js';
import { buildDoneCheckbox, saveDoneCheckbox, habitCheckboxFrom } from './habit-checkbox.js';
import { lastNDates, habitProgress } from './progress.js';

const PROGRESS_DAYS = 7;

// ---------- Page elements ----------

const greeting = document.getElementById('greeting');
const todayDate = document.getElementById('today-date');
const todayProgress = document.getElementById('today-progress');
const todayHabits = document.getElementById('today-habits');
const habitsEmpty = document.getElementById('habits-empty');
const activeGoals = document.getElementById('active-goals');
const goalsEmpty = document.getElementById('goals-empty');

// ---------- Header ----------

function renderHeader() {
  const now = new Date();
  const hour = now.getHours();
  const timeOfDay = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  greeting.textContent = `Good ${timeOfDay}`;
  todayDate.textContent = now.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// ---------- Data ----------

// Load everything the dashboard needs in one go.
async function loadData() {
  const [goals, habits, completions] = await Promise.all([
    getGoals(),
    getHabits(),
    getCompletions(),
  ]);

  const today = getLocalDate();
  const activeHabits = habits
    .filter((habit) => !habit.archived_at)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const doneToday = new Set(
    completions.filter((c) => c.completed_on === today).map((c) => c.habit_id),
  );

  return { goals, activeHabits, completions, doneToday };
}

// ---------- Sections ----------

function renderTodayProgress({ activeHabits, doneToday }) {
  const total = activeHabits.length;
  if (total === 0) {
    todayProgress.textContent = 'Add a habit to start tracking your progress.';
    return;
  }

  const done = activeHabits.filter((habit) => doneToday.has(habit.id)).length;
  let text = `${done} of ${total} habits done`;
  if (done === total) text += '. All done for today!';
  todayProgress.textContent = text;
}

function renderTodayHabits({ goals, activeHabits, doneToday }) {
  const goalsById = new Map(goals.map((goal) => [goal.id, goal]));

  const items = activeHabits.map((habit) => {
    const done = doneToday.has(habit.id);
    const item = el('li', done ? 'item habit-done' : 'item');
    item.append(buildDoneCheckbox(habit.id, done, habit.title, 'habit-check'));

    const goal = goalsById.get(habit.goal_id);
    if (goal) item.append(el('p', 'muted', `Goal: ${goal.title}`));
    return item;
  });

  todayHabits.replaceChildren(...items);
  habitsEmpty.hidden = activeHabits.length > 0;
}

function renderActiveGoals({ goals, activeHabits, completions }) {
  const dates = lastNDates(PROGRESS_DAYS);
  const active = goals
    .filter((goal) => goal.status === 'active')
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const items = active.map((goal) => {
    const item = el('li', 'item');
    item.append(el('strong', '', goal.title));

    const details = [goal.category];
    if (goal.target_date) {
      let target = `Target: ${formatDate(goal.target_date)}`;
      if (goal.target_date < getLocalDate()) target += ' (overdue)';
      details.push(target);
    }
    item.append(el('p', 'muted', details.join(' · ')));

    const linkedHabits = activeHabits.filter((habit) => habit.goal_id === goal.id);
    const { done, possible, percent } = habitProgress(linkedHabits, completions, dates);
    const progressText =
      percent === null
        ? 'No habits linked yet. Link a habit to track progress.'
        : `Last ${PROGRESS_DAYS} days: ${percent}% (${done} of ${possible} check-ins)`;
    item.append(el('p', '', progressText));

    return item;
  });

  activeGoals.replaceChildren(...items);
  goalsEmpty.hidden = active.length > 0;
}

// Everything except the habit list. Used after ticking a habit, so the
// checkbox you just clicked isn't rebuilt (which would lose keyboard focus).
async function renderSummaries() {
  const data = await loadData();
  renderTodayProgress(data);
  renderActiveGoals(data);
}

async function renderAll() {
  renderHeader();
  const data = await loadData();
  renderTodayProgress(data);
  renderTodayHabits(data);
  renderActiveGoals(data);
}

// ---------- Events ----------

todayHabits.addEventListener('change', (event) => {
  const checkbox = habitCheckboxFrom(event);
  if (!checkbox) return;

  safely(async () => {
    const done = await saveDoneCheckbox(checkbox);
    checkbox.closest('.item').classList.toggle('habit-done', done);
    await renderSummaries();
  });
});

// If the page stays open past midnight, refresh it when you come back.
let shownDate = getLocalDate();
window.addEventListener('focus', () => {
  if (getLocalDate() !== shownDate) {
    shownDate = getLocalDate();
    safely(renderAll);
  }
});

// ---------- Start ----------

safely(renderAll);
