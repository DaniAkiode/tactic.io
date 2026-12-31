// Dashboard: today at a glance. Today's habits with checkboxes,
// today's progress, routines, and active goals with their 7-day progress.

import {
  getGoals,
  getHabits,
  getCompletions,
  getRoutines,
  getRoutineHabits,
  getBasicAttack,
  getBasicAttackUses,
} from './store.js';
import { formatDate, getLocalDate } from './utils.js';
import { el, safely, BASIC_ATTACK_UPDATED } from './ui.js';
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
const routinesList = document.getElementById('routines');
const routinesEmpty = document.getElementById('routines-empty');
const basicAttackBox = document.getElementById('basic-attack');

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

// ---------- Basic Attack ----------
// The banner already has the "I used it" button; this section adds the "why"
// and how often you've used it, as a reminder near the top of the dashboard.

async function renderBasicAttack() {
  const [basicAttack, uses] = await Promise.all([getBasicAttack(), getBasicAttackUses()]);

  if (!basicAttack) {
    const text = el('p', 'muted', 'No Basic Attack yet. ');
    const link = el('a', '', 'Set your Basic Attack →');
    link.href = 'basic-attack.html';
    text.append(link);
    basicAttackBox.replaceChildren(text);
    return;
  }

  const attack = el('p', 'attack-text');
  attack.append(el('strong', '', 'Whenever I procrastinate, I will '), basicAttack.attack);
  const parts = [attack];

  if (basicAttack.why) parts.push(el('p', 'muted', `Why: ${basicAttack.why}`));

  const recent = new Set(lastNDates(PROGRESS_DAYS));
  const count = uses.filter((use) => recent.has(use.used_on)).length;
  const times = count === 1 ? '1 time' : `${count} times`;
  const stats = el('p', '', `Used ${times} in the last ${PROGRESS_DAYS} days. `);
  const link = el('a', '', 'View or add notes →');
  link.href = 'basic-attack.html';
  stats.append(link);
  parts.push(stats);

  basicAttackBox.replaceChildren(...parts);
}

// ---------- Data ----------

// Load everything the dashboard needs in one go.
async function loadData() {
  const [goals, habits, completions, routines, routineLinks] = await Promise.all([
    getGoals(),
    getHabits(),
    getCompletions(),
    getRoutines(),
    getRoutineHabits(),
  ]);

  const today = getLocalDate();
  const activeHabits = habits
    .filter((habit) => !habit.archived_at)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const doneToday = new Set(
    completions.filter((c) => c.completed_on === today).map((c) => c.habit_id),
  );

  // Each routine with its active habits, in the routine's order.
  const activeById = new Map(activeHabits.map((habit) => [habit.id, habit]));
  const routinesWithHabits = [...routines]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((routine) => ({
      routine,
      habits: routineLinks
        .filter((link) => link.routine_id === routine.id)
        .sort((a, b) => a.position - b.position)
        .map((link) => activeById.get(link.habit_id))
        .filter(Boolean), // Skips archived habits.
    }));

  return { goals, activeHabits, completions, doneToday, routinesWithHabits };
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

function routineCountText(habits, doneToday) {
  const done = habits.filter((habit) => doneToday.has(habit.id)).length;
  return `${done} of ${habits.length} done`;
}

function renderRoutines({ routinesWithHabits, doneToday }) {
  const items = routinesWithHabits.map(({ routine, habits }) => {
    const item = el('li', 'item');

    const header = el('div', 'item-header');
    header.append(el('strong', '', routine.name));
    if (habits.length > 0) {
      const count = el('span', 'muted', routineCountText(habits, doneToday));
      count.dataset.routineCount = routine.id;
      header.append(count);
    }
    item.append(header);

    if (habits.length === 0) {
      const text = el('p', 'muted', 'No habits in this routine yet. ');
      const link = el('a', '', 'Add some →');
      link.href = 'routines.html';
      text.append(link);
      item.append(text);
      return item;
    }

    const list = el('ol', 'routine-habits');
    for (const habit of habits) {
      const done = doneToday.has(habit.id);
      const row = el('li', done ? 'habit-done' : '');
      row.append(buildDoneCheckbox(habit.id, done, habit.title, 'habit-check'));
      list.append(row);
    }
    item.append(list);
    return item;
  });

  routinesList.replaceChildren(...items);
  routinesEmpty.hidden = routinesWithHabits.length > 0;
}

// Update the "3 of 5 done" counts without rebuilding the routine lists.
function updateRoutineCounts({ routinesWithHabits, doneToday }) {
  for (const { routine, habits } of routinesWithHabits) {
    const count = routinesList.querySelector(`[data-routine-count="${routine.id}"]`);
    if (count) count.textContent = routineCountText(habits, doneToday);
  }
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

// Everything except the checkbox lists. Used after ticking a habit, so the
// checkbox you just clicked isn't rebuilt (which would lose keyboard focus).
async function renderSummaries() {
  const data = await loadData();
  renderTodayProgress(data);
  updateRoutineCounts(data);
  renderActiveGoals(data);
}

async function renderAll() {
  renderHeader();
  await renderBasicAttack();
  const data = await loadData();
  renderTodayProgress(data);
  renderTodayHabits(data);
  renderRoutines(data);
  renderActiveGoals(data);
}

// ---------- Events ----------

// A habit can appear more than once on the dashboard (in Today's habits and
// in routines), so ticking one updates every checkbox for that habit.
function syncHabitCheckboxes(habitId, done) {
  const selector = `input[type="checkbox"][data-habit-id="${habitId}"]`;
  for (const checkbox of document.querySelectorAll(selector)) {
    checkbox.checked = done;
    checkbox.closest('li').classList.toggle('habit-done', done);
  }
}

document.querySelector('main').addEventListener('change', (event) => {
  const checkbox = habitCheckboxFrom(event);
  if (!checkbox) return;

  safely(async () => {
    const done = await saveDoneCheckbox(checkbox);
    syncHabitCheckboxes(checkbox.dataset.habitId, done);
    await renderSummaries();
  });
});

// Logging a use from the banner updates the count here.
window.addEventListener(BASIC_ATTACK_UPDATED, () => safely(renderBasicAttack));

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
