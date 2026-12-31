// Tactics page: create, edit and delete if-then plans, log when one is used
// (with an optional note), and view or delete past uses.

import {
  getTactics,
  createTactic,
  updateTactic,
  deleteTactic,
  getTacticUses,
  logTacticUse,
  deleteTacticUse,
} from './store.js';
import { formatDate } from './utils.js';
import { el, actionButton, safely } from './ui.js';
import { lastNDates } from './progress.js';
import {
  buildLogForm,
  openLogForm,
  closeLogForm,
  buildLogHistory,
  summariseLog,
} from './log-ui.js';

const RECENT_DAYS = 7;

// ---------- Page elements ----------

const form = document.getElementById('tactic-form');
const formHeading = document.getElementById('form-heading');
const submitButton = document.getElementById('submit-button');
const cancelEditButton = document.getElementById('cancel-edit');
const tacticList = document.getElementById('tactic-list');
const emptyMessage = document.getElementById('tactic-empty');

// ID of the tactic being edited, or null when creating a new one.
let editingId = null;

// Tactics whose "Past uses" list is open, so it stays open after the list redraws.
const openHistories = new Set();

// ---------- Form: create and edit ----------

function startEditing(tactic) {
  editingId = tactic.id;
  form.elements.trigger.value = tactic.trigger;
  form.elements.action.value = tactic.action;

  formHeading.textContent = 'Edit tactic';
  submitButton.textContent = 'Save changes';
  cancelEditButton.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
  form.elements.trigger.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  formHeading.textContent = 'New tactic';
  submitButton.textContent = 'Add tactic';
  cancelEditButton.hidden = true;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  safely(async () => {
    const fields = {
      trigger: form.elements.trigger.value,
      action: form.elements.action.value,
    };

    if (editingId) {
      await updateTactic(editingId, fields);
    } else {
      await createTactic(fields);
    }

    resetForm();
    await renderTactics();
  });
});

cancelEditButton.addEventListener('click', resetForm);

// ---------- List ----------

// "If I don't feel motivated to code, then I will code for at least 10 minutes",
// matching the form's "If…" / "…then I will" labels, with the keywords in bold.
function buildIfThen(tactic) {
  const line = el('p', 'if-then');
  line.append(el('strong', '', 'If '), tactic.trigger, el('strong', '', ', then I will '), tactic.action);
  return line;
}

function statsText(uses) {
  if (uses.length === 0) return 'Not used yet.';

  const { recentCount, lastDate } = summariseLog(uses, 'used_on', lastNDates(RECENT_DAYS));
  const times = recentCount === 1 ? '1 time' : `${recentCount} times`;
  return `Used ${times} in the last ${RECENT_DAYS} days · Last used: ${formatDate(lastDate)}`;
}

function buildTacticItem(tactic, uses) {
  const item = el('li', 'item');

  item.append(buildIfThen(tactic));
  item.append(el('p', 'muted', statsText(uses)));

  const actions = el('div', 'button-row');
  actions.append(
    actionButton('I used this tactic', 'log-open', tactic.id),
    actionButton('Edit', 'edit', tactic.id),
    actionButton('Delete', 'delete', tactic.id),
  );
  item.append(actions);

  item.append(
    buildLogForm(tactic.id, {
      submitLabel: 'Log use',
      placeholder: 'How did it go? Did it help?',
    }),
  );

  const history = buildLogHistory(uses, {
    id: tactic.id,
    dateField: 'used_on',
    summaryLabel: 'Past uses',
    deleteAction: 'delete-use',
    open: openHistories.has(tactic.id),
  });
  if (history) item.append(history);

  return item;
}

async function renderTactics() {
  const [tactics, uses] = await Promise.all([getTactics(), getTacticUses()]);
  const sorted = [...tactics].sort((a, b) => a.created_at.localeCompare(b.created_at));

  tacticList.replaceChildren(
    ...sorted.map((tactic) =>
      buildTacticItem(tactic, uses.filter((entry) => entry.tactic_id === tactic.id)),
    ),
  );
  emptyMessage.hidden = tactics.length > 0;
}

// ---------- Events ----------

tacticList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;

  safely(async () => {
    switch (action) {
      case 'log-open':
        openLogForm(tacticList, id);
        return;
      case 'log-cancel':
        closeLogForm(tacticList, id);
        return;
      case 'delete-use':
        if (!confirm('Delete this logged use?')) return;
        await deleteTacticUse(id);
        break;
      case 'edit':
      case 'delete': {
        const tactic = (await getTactics()).find((t) => t.id === id);
        if (!tactic) throw new Error('That tactic no longer exists.');

        if (action === 'edit') {
          startEditing(tactic);
          return;
        }
        if (!confirm(`Delete the tactic "If ${tactic.trigger}…"? This can't be undone, and its logged uses will be deleted too.`)) return;
        await deleteTactic(id);
        openHistories.delete(id);
        if (editingId === id) resetForm();
        break;
      }
    }

    await renderTactics();
  });
});

// Submitting a tactic's "Log use" form.
tacticList.addEventListener('submit', (event) => {
  const logForm = event.target.closest('form.log-form');
  if (!logForm) return;
  event.preventDefault();

  safely(async () => {
    await logTacticUse(logForm.dataset.id, logForm.elements.note.value);
    await renderTactics();
  });
});

// Remember which "Past uses" lists are open ("toggle" doesn't bubble, so catch it on the way down).
tacticList.addEventListener(
  'toggle',
  (event) => {
    const details = event.target;
    if (!details.matches?.('details.log-history')) return;
    if (details.open) {
      openHistories.add(details.dataset.id);
    } else {
      openHistories.delete(details.dataset.id);
    }
  },
  true,
);

// ---------- Start ----------

safely(renderTactics);
