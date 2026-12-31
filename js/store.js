// ALL saving and loading in the app goes through this file.
//
// For now (Part A) data is saved in the browser's localStorage.
// In Stage 13 the insides of this file switch to Supabase, so pages
// should never touch localStorage themselves, only call functions from here.
//
// Every function is async, like Supabase calls will be, so pages
// can already use `await` and won't need changing later.

import { newId, getLocalDate } from './utils.js';

// Prefix for every key, so our data doesn't clash with anything else
// saved in localStorage on the same address (e.g. other Live Server projects).
const KEY_PREFIX = 'uht:';

// One list ("table") per type of data. The names match the future Supabase tables.
const TABLES = [
  'goals',
  'habits',
  'habit_completions',
  'routines',
  'routine_habits',
  'rules',
  'rule_breaks',
  'tactics',
  'tactic_uses',
  'basic_attacks',
  'basic_attack_uses',
];

// ---------- Internal helpers (not exported) ----------

function storageKey(table) {
  // Catch typos like "goal" instead of "goals" straight away.
  if (!TABLES.includes(table)) {
    throw new Error(`Unknown table "${table}". Expected one of: ${TABLES.join(', ')}`);
  }
  return KEY_PREFIX + table;
}

function readTable(table) {
  const raw = localStorage.getItem(storageKey(table));
  if (!raw) return [];

  try {
    const rows = JSON.parse(raw);
    return Array.isArray(rows) ? rows : [];
  } catch {
    console.warn(`Saved data for "${table}" is unreadable, so it's being treated as empty.`);
    return [];
  }
}

function writeTable(table, rows) {
  localStorage.setItem(storageKey(table), JSON.stringify(rows));
}

// ---------- Generic functions ----------
// Feature stages build on these, e.g. Stage 3 adds getGoals() = getAll('goals').

// Every record in a table.
export async function getAll(table) {
  return readTable(table);
}

// One record by its ID, or null if it doesn't exist.
export async function getById(table, id) {
  return readTable(table).find((row) => row.id === id) ?? null;
}

// Add a new record. `id` and `created_at` are filled in automatically.
// Returns the saved record.
export async function insert(table, fields) {
  const rows = readTable(table);
  const row = {
    ...fields,
    id: newId(),
    created_at: new Date().toISOString(),
  };
  rows.push(row);
  writeTable(table, rows);
  return row;
}

// Change some fields of an existing record. `id` and `created_at` can't be changed.
// Returns the updated record.
export async function update(table, id, changes) {
  const rows = readTable(table);
  const index = rows.findIndex((row) => row.id === id);
  if (index === -1) {
    throw new Error(`No record with id "${id}" in "${table}".`);
  }

  const existing = rows[index];
  const updated = {
    ...existing,
    ...changes,
    id: existing.id,
    created_at: existing.created_at,
  };
  rows[index] = updated;
  writeTable(table, rows);
  return updated;
}

// Delete a record by its ID. Returns true if something was deleted.
export async function remove(table, id) {
  const rows = readTable(table);
  const remaining = rows.filter((row) => row.id !== id);
  if (remaining.length === rows.length) return false;

  writeTable(table, remaining);
  return true;
}

// ---------- Goals (Stage 3) ----------

export const GOAL_CATEGORIES = [
  'Health & Fitness',
  'Career',
  'Education',
  'Finance',
  'Relationships',
  'Mindset',
  'Creativity',
  'Other',
];

export const GOAL_STATUSES = ['active', 'completed', 'archived'];

// Tidy up and check goal fields before saving.
// Only the fields passed in are checked, so this works for partial updates too.
function cleanGoalFields(fields) {
  const clean = {};

  if ('title' in fields) {
    clean.title = String(fields.title ?? '').trim();
    if (!clean.title) throw new Error('A goal needs a title.');
  }
  if ('description' in fields) {
    clean.description = String(fields.description ?? '').trim();
  }
  if ('category' in fields) {
    if (!GOAL_CATEGORIES.includes(fields.category)) {
      throw new Error(`"${fields.category}" isn't a valid category.`);
    }
    clean.category = fields.category;
  }
  if ('target_date' in fields) {
    // An empty date means "no target date".
    clean.target_date = fields.target_date || null;
  }
  if ('status' in fields) {
    if (!GOAL_STATUSES.includes(fields.status)) {
      throw new Error(`"${fields.status}" isn't a valid status.`);
    }
    clean.status = fields.status;
  }

  return clean;
}

export async function getGoals() {
  return getAll('goals');
}

// New goals always start as "active".
export async function createGoal({ title, description = '', category, target_date = null }) {
  const fields = cleanGoalFields({ title, description, category, target_date });
  return insert('goals', { ...fields, status: 'active' });
}

export async function updateGoal(id, changes) {
  return update('goals', id, cleanGoalFields(changes));
}

// Deleting a goal keeps its habits, but unlinks them (goal_id becomes null).
export async function deleteGoal(id) {
  const habits = readTable('habits');
  let changed = false;
  for (const habit of habits) {
    if (habit.goal_id === id) {
      habit.goal_id = null;
      changed = true;
    }
  }
  if (changed) writeTable('habits', habits);

  return remove('goals', id);
}

// ---------- Habits (Stage 4) ----------

// Tidy up and check habit fields before saving (partial updates too).
function cleanHabitFields(fields) {
  const clean = {};

  if ('title' in fields) {
    clean.title = String(fields.title ?? '').trim();
    if (!clean.title) throw new Error('A habit needs a title.');
  }
  if ('description' in fields) {
    clean.description = String(fields.description ?? '').trim();
  }
  if ('goal_id' in fields) {
    // An empty value means "not linked to a goal".
    clean.goal_id = fields.goal_id || null;
    if (clean.goal_id && !readTable('goals').some((goal) => goal.id === clean.goal_id)) {
      throw new Error('The linked goal no longer exists.');
    }
  }

  return clean;
}

export async function getHabits() {
  return getAll('habits');
}

// New habits start unarchived (archived_at is null).
export async function createHabit({ title, description = '', goal_id = null }) {
  const fields = cleanHabitFields({ title, description, goal_id });
  return insert('habits', { ...fields, archived_at: null });
}

export async function updateHabit(id, changes) {
  return update('habits', id, cleanHabitFields(changes));
}

// Archived habits are hidden from daily lists but keep their history.
export async function archiveHabit(id) {
  return update('habits', id, { archived_at: new Date().toISOString() });
}

export async function unarchiveHabit(id) {
  return update('habits', id, { archived_at: null });
}

// Deleting a habit also deletes its completions (its history)
// and removes it from every routine.
export async function deleteHabit(id) {
  const completions = readTable('habit_completions');
  const remaining = completions.filter((completion) => completion.habit_id !== id);
  if (remaining.length !== completions.length) writeTable('habit_completions', remaining);

  const links = readTable('routine_habits');
  const affectedRoutines = new Set(
    links.filter((link) => link.habit_id === id).map((link) => link.routine_id),
  );
  if (affectedRoutines.size > 0) {
    writeTable('routine_habits', links.filter((link) => link.habit_id !== id));
    for (const routineId of affectedRoutines) renumberRoutine(routineId);
  }

  return remove('habits', id);
}

// ---------- Habit completions (Stage 5) ----------
// One record per habit per day it was done. `completed_on` is the user's
// local date ("YYYY-MM-DD"), so late-night ticks count for the right day.

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

function checkDate(date) {
  if (!DATE_FORMAT.test(date)) {
    throw new Error(`"${date}" isn't a date in the format YYYY-MM-DD.`);
  }
}

export async function getCompletions() {
  return getAll('habit_completions');
}

// All completions on one day, e.g. getCompletionsForDate(getLocalDate()) for today.
export async function getCompletionsForDate(date) {
  checkDate(date);
  return readTable('habit_completions').filter((completion) => completion.completed_on === date);
}

// Mark a habit as done on a date (today by default).
// Only one completion per habit per day: if it's already done, the existing one is returned.
export async function completeHabit(habitId, date = getLocalDate()) {
  checkDate(date);
  if (!readTable('habits').some((habit) => habit.id === habitId)) {
    throw new Error('That habit no longer exists.');
  }

  const existing = readTable('habit_completions').find(
    (completion) => completion.habit_id === habitId && completion.completed_on === date,
  );
  if (existing) return existing;

  return insert('habit_completions', { habit_id: habitId, completed_on: date });
}

// Un-mark a habit for a date (today by default). Returns true if something was removed.
export async function uncompleteHabit(habitId, date = getLocalDate()) {
  checkDate(date);
  const completions = readTable('habit_completions');
  const remaining = completions.filter(
    (completion) => !(completion.habit_id === habitId && completion.completed_on === date),
  );
  if (remaining.length === completions.length) return false;

  writeTable('habit_completions', remaining);
  return true;
}

// ---------- Routines (Stage 7) ----------
// A routine is a named, ordered group of habits, e.g. "Morning routine".
// The order is stored in `routine_habits` links: { routine_id, habit_id, position }.
// A habit can be in more than one routine.

function cleanRoutineFields(fields) {
  const clean = {};

  if ('name' in fields) {
    clean.name = String(fields.name ?? '').trim();
    if (!clean.name) throw new Error('A routine needs a name.');
  }
  if ('description' in fields) {
    clean.description = String(fields.description ?? '').trim();
  }

  return clean;
}

// The links for one routine, in order.
function linksForRoutine(routineId, links = readTable('routine_habits')) {
  return links
    .filter((link) => link.routine_id === routineId)
    .sort((a, b) => a.position - b.position);
}

// Re-number a routine's links 0, 1, 2… so there are no gaps after a removal.
function renumberRoutine(routineId) {
  const links = readTable('routine_habits');
  linksForRoutine(routineId, links).forEach((link, index) => {
    link.position = index;
  });
  writeTable('routine_habits', links);
}

export async function getRoutines() {
  return getAll('routines');
}

// All routine-habit links. Sort by `position` to get each routine's order.
export async function getRoutineHabits() {
  return getAll('routine_habits');
}

export async function createRoutine({ name, description = '' }) {
  return insert('routines', cleanRoutineFields({ name, description }));
}

export async function updateRoutine(id, changes) {
  return update('routines', id, cleanRoutineFields(changes));
}

// Deleting a routine removes its links, but never the habits themselves.
export async function deleteRoutine(id) {
  const links = readTable('routine_habits');
  const remaining = links.filter((link) => link.routine_id !== id);
  if (remaining.length !== links.length) writeTable('routine_habits', remaining);

  return remove('routines', id);
}

// Add a habit to the end of a routine.
export async function addHabitToRoutine(routineId, habitId) {
  if (!readTable('routines').some((routine) => routine.id === routineId)) {
    throw new Error('That routine no longer exists.');
  }
  if (!readTable('habits').some((habit) => habit.id === habitId)) {
    throw new Error('That habit no longer exists.');
  }

  const existing = linksForRoutine(routineId);
  if (existing.some((link) => link.habit_id === habitId)) {
    throw new Error('That habit is already in this routine.');
  }

  return insert('routine_habits', {
    routine_id: routineId,
    habit_id: habitId,
    position: existing.length,
  });
}

// Take a habit out of a routine (the habit itself is kept).
export async function removeHabitFromRoutine(routineId, habitId) {
  const links = readTable('routine_habits');
  const remaining = links.filter(
    (link) => !(link.routine_id === routineId && link.habit_id === habitId),
  );
  if (remaining.length === links.length) return false;

  writeTable('routine_habits', remaining);
  renumberRoutine(routineId);
  return true;
}

// Move a habit one step up (direction -1) or down (direction +1) in a routine.
// Moving the first habit up, or the last one down, does nothing.
export async function moveHabitInRoutine(routineId, habitId, direction) {
  if (direction !== -1 && direction !== 1) {
    throw new Error('Direction must be -1 (up) or 1 (down).');
  }

  const links = readTable('routine_habits');
  const ordered = linksForRoutine(routineId, links);
  const index = ordered.findIndex((link) => link.habit_id === habitId);
  if (index === -1) throw new Error('That habit is not in this routine.');

  const swapWith = ordered[index + direction];
  if (!swapWith) return false;

  const moving = ordered[index];
  [moving.position, swapWith.position] = [swapWith.position, moving.position];
  writeTable('routine_habits', links);
  return true;
}

// ---------- Logs (shared by rule breaks, tactic uses and Basic Attack uses) ----------
// A log entry records that something happened on a date, with an optional note,
// e.g. "broke this rule on 2026-12-31: scrolled TikTok before work".

const NOTE_MAX_LENGTH = 500;

function cleanNote(note) {
  const clean = String(note ?? '').trim();
  if (clean.length > NOTE_MAX_LENGTH) {
    throw new Error(`Notes can be at most ${NOTE_MAX_LENGTH} characters.`);
  }
  return clean;
}

// Delete every record in a table that matches a test. Returns how many were deleted.
function removeWhere(table, shouldRemove) {
  const rows = readTable(table);
  const remaining = rows.filter((row) => !shouldRemove(row));
  if (remaining.length !== rows.length) writeTable(table, remaining);
  return rows.length - remaining.length;
}

// Add a log entry for a parent record (e.g. a rule), checking the parent exists.
// `parentField` and `dateField` are the entry's field names, e.g. 'rule_id' and 'broken_on'.
function addLogEntry({ table, parentTable, parentField, parentId, dateField, date, note }) {
  checkDate(date);
  if (!readTable(parentTable).some((row) => row.id === parentId)) {
    throw new Error('That item no longer exists.');
  }
  return insert(table, { [parentField]: parentId, [dateField]: date, note: cleanNote(note) });
}

// ---------- Personal rules (Stage 8) ----------

function cleanRuleFields(fields) {
  const clean = {};

  if ('title' in fields) {
    clean.title = String(fields.title ?? '').trim();
    if (!clean.title) throw new Error('A rule needs a title.');
  }
  if ('description' in fields) {
    clean.description = String(fields.description ?? '').trim();
  }

  return clean;
}

export async function getRules() {
  return getAll('rules');
}

export async function createRule({ title, description = '' }) {
  return insert('rules', cleanRuleFields({ title, description }));
}

export async function updateRule(id, changes) {
  return update('rules', id, cleanRuleFields(changes));
}

// Deleting a rule also deletes its logged breaks.
export async function deleteRule(id) {
  removeWhere('rule_breaks', (entry) => entry.rule_id === id);
  return remove('rules', id);
}

export async function getRuleBreaks() {
  return getAll('rule_breaks');
}

// Log that a rule was broken (today by default). A rule can be broken more than once a day.
export async function logRuleBreak(ruleId, note = '', date = getLocalDate()) {
  return addLogEntry({
    table: 'rule_breaks',
    parentTable: 'rules',
    parentField: 'rule_id',
    parentId: ruleId,
    dateField: 'broken_on',
    date,
    note,
  });
}

// Delete one logged break, e.g. one logged by mistake.
export async function deleteRuleBreak(id) {
  return remove('rule_breaks', id);
}

// ---------- Tactics (Stage 9) ----------
// If-then plans: "If <trigger>, then <action>".

function cleanTacticFields(fields) {
  const clean = {};

  if ('trigger' in fields) {
    clean.trigger = String(fields.trigger ?? '').trim();
    if (!clean.trigger) throw new Error('A tactic needs an "If…" part.');
  }
  if ('action' in fields) {
    clean.action = String(fields.action ?? '').trim();
    if (!clean.action) throw new Error('A tactic needs a "then…" part.');
  }

  return clean;
}

export async function getTactics() {
  return getAll('tactics');
}

export async function createTactic({ trigger, action }) {
  return insert('tactics', cleanTacticFields({ trigger, action }));
}

export async function updateTactic(id, changes) {
  return update('tactics', id, cleanTacticFields(changes));
}

// Deleting a tactic also deletes its logged uses.
export async function deleteTactic(id) {
  removeWhere('tactic_uses', (entry) => entry.tactic_id === id);
  return remove('tactics', id);
}

export async function getTacticUses() {
  return getAll('tactic_uses');
}

// Log that a tactic was used (today by default). It can be used more than once a day.
export async function logTacticUse(tacticId, note = '', date = getLocalDate()) {
  return addLogEntry({
    table: 'tactic_uses',
    parentTable: 'tactics',
    parentField: 'tactic_id',
    parentId: tacticId,
    dateField: 'used_on',
    date,
    note,
  });
}

// Delete one logged use, e.g. one logged by mistake.
export async function deleteTacticUse(id) {
  return remove('tactic_uses', id);
}

// ---------- Basic Attack (Stage 10) ----------
// One go-to move for whenever you procrastinate: "Whenever I procrastinate, I will <attack>".
// There is only ever ONE. Saving creates it the first time and updates it after that.

function cleanBasicAttackFields({ attack, why = '' }) {
  const clean = {
    attack: String(attack ?? '').trim(),
    why: String(why ?? '').trim(),
  };
  if (!clean.attack) throw new Error('Your Basic Attack needs an action.');
  return clean;
}

// The Basic Attack, or null if it hasn't been set yet.
export async function getBasicAttack() {
  return readTable('basic_attacks')[0] ?? null;
}

export async function saveBasicAttack(fields) {
  const clean = { ...cleanBasicAttackFields(fields), updated_at: new Date().toISOString() };
  const existing = readTable('basic_attacks')[0];

  if (existing) return update('basic_attacks', existing.id, clean);
  return insert('basic_attacks', clean);
}

export async function getBasicAttackUses() {
  return getAll('basic_attack_uses');
}

// Log that you used your Basic Attack (today by default). Needs one to be set first.
export async function logBasicAttackUse(note = '', date = getLocalDate()) {
  checkDate(date);
  if (readTable('basic_attacks').length === 0) {
    throw new Error('Set your Basic Attack first.');
  }
  return insert('basic_attack_uses', { used_on: date, note: cleanNote(note) });
}

// Delete one logged use, e.g. one logged by mistake.
export async function deleteBasicAttackUse(id) {
  return remove('basic_attack_uses', id);
}
