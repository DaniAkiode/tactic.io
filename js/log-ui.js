// Shared pieces for logging things that happen, with an optional note:
// rule breaks (Stage 8), tactic uses (Stage 9) and Basic Attack uses (Stage 10).

import { el, actionButton } from './ui.js';
import { formatDate } from './utils.js';

// A small hidden form with an optional note, shown when you click e.g.
// "I broke this rule". `data-id` says which item it's for.
// Submitting it fires a normal "submit" event the page listens for.
export function buildLogForm(id, { submitLabel, placeholder }) {
  const form = el('form', 'log-form stacked-form');
  form.dataset.id = id;
  form.hidden = true;

  const label = el('label', '', 'Note ');
  label.append(el('span', 'muted', '(optional)'));
  const note = el('textarea');
  note.name = 'note';
  note.rows = 2;
  note.maxLength = 500;
  note.placeholder = placeholder;
  label.append(note);

  const buttons = el('div', 'button-row');
  const submit = el('button', '', submitLabel);
  submit.type = 'submit';
  buttons.append(submit, actionButton('Cancel', 'log-cancel', id));

  form.append(label, buttons);
  return form;
}

// Show an item's log form and put the cursor in the note box.
export function openLogForm(container, id) {
  const form = container.querySelector(`form.log-form[data-id="${id}"]`);
  if (!form) return;
  form.hidden = false;
  form.elements.note.focus();
}

export function closeLogForm(container, id) {
  const form = container.querySelector(`form.log-form[data-id="${id}"]`);
  if (!form) return;
  form.reset();
  form.hidden = true;
}

// A collapsible list of past entries, newest first, each with a Delete button.
// Returns null when there are no entries.
export function buildLogHistory(entries, { id, dateField, summaryLabel, deleteAction, open = false }) {
  if (entries.length === 0) return null;

  const details = el('details', 'log-history');
  details.dataset.id = id;
  details.open = open;
  details.append(el('summary', '', `${summaryLabel} (${entries.length})`));

  const sorted = [...entries].sort(
    (a, b) => b[dateField].localeCompare(a[dateField]) || b.created_at.localeCompare(a.created_at),
  );

  const list = el('ul', 'log-entries');
  for (const entry of sorted) {
    const row = el('li', 'log-entry');
    const text = el('span', '', formatDate(entry[dateField]));
    if (entry.note) text.append(el('span', 'muted', `: ${entry.note}`));
    row.append(text, actionButton('Delete', deleteAction, entry.id));
    list.append(row);
  }

  details.append(list);
  return details;
}

// Count entries whose date is in a set of dates (e.g. the last 7 days),
// and find the most recent date. Returns { recentCount, lastDate }.
export function summariseLog(entries, dateField, recentDates) {
  const recent = new Set(recentDates);
  let recentCount = 0;
  let lastDate = null;

  for (const entry of entries) {
    const date = entry[dateField];
    if (recent.has(date)) recentCount++;
    if (!lastDate || date > lastDate) lastDate = date;
  }

  return { recentCount, lastDate };
}
