// ALL saving and loading in the app goes through this file.
//
// For now (Part A) data is saved in the browser's localStorage.
// In Stage 13 the insides of this file switch to Supabase, so pages
// should never touch localStorage themselves, only call functions from here.
//
// Every function is async, like Supabase calls will be, so pages
// can already use `await` and won't need changing later.

import { newId } from './utils.js';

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

// Stage 4 adds: unlink this goal's habits (they're kept, not deleted).
export async function deleteGoal(id) {
  return remove('goals', id);
}
