// Rules page: create, edit and delete personal rules, log when one is broken
// (with an optional note), and view or delete past breaks.

import {
  getRules,
  createRule,
  updateRule,
  deleteRule,
  getRuleBreaks,
  logRuleBreak,
  deleteRuleBreak,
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

const form = document.getElementById('rule-form');
const formHeading = document.getElementById('form-heading');
const submitButton = document.getElementById('submit-button');
const cancelEditButton = document.getElementById('cancel-edit');
const ruleList = document.getElementById('rule-list');
const emptyMessage = document.getElementById('rule-empty');

// ID of the rule being edited, or null when creating a new one.
let editingId = null;

// Rules whose "Past breaks" list is open, so it stays open after the list redraws.
const openHistories = new Set();

// ---------- Form: create and edit ----------

function startEditing(rule) {
  editingId = rule.id;
  form.elements.title.value = rule.title;
  form.elements.description.value = rule.description ?? '';

  formHeading.textContent = 'Edit rule';
  submitButton.textContent = 'Save changes';
  cancelEditButton.hidden = false;
  form.scrollIntoView({ behavior: 'smooth' });
  form.elements.title.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  formHeading.textContent = 'New rule';
  submitButton.textContent = 'Add rule';
  cancelEditButton.hidden = true;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  safely(async () => {
    const fields = {
      title: form.elements.title.value,
      description: form.elements.description.value,
    };

    if (editingId) {
      await updateRule(editingId, fields);
    } else {
      await createRule(fields);
    }

    resetForm();
    await renderRules();
  });
});

cancelEditButton.addEventListener('click', resetForm);

// ---------- List ----------

function statsText(breaks) {
  if (breaks.length === 0) return 'Not broken yet. Keep it up!';

  const { recentCount, lastDate } = summariseLog(breaks, 'broken_on', lastNDates(RECENT_DAYS));
  const times = recentCount === 1 ? '1 time' : `${recentCount} times`;
  return `Broken ${times} in the last ${RECENT_DAYS} days · Last broken: ${formatDate(lastDate)}`;
}

function buildRuleItem(rule, breaks) {
  const item = el('li', 'item');

  item.append(el('strong', '', rule.title));
  if (rule.description) item.append(el('p', 'muted', rule.description));
  item.append(el('p', '', statsText(breaks)));

  const actions = el('div', 'button-row');
  actions.append(
    actionButton('I broke this rule', 'log-open', rule.id),
    actionButton('Edit', 'edit', rule.id),
    actionButton('Delete', 'delete', rule.id),
  );
  item.append(actions);

  item.append(
    buildLogForm(rule.id, {
      submitLabel: 'Log break',
      placeholder: 'What happened? What made you break it?',
    }),
  );

  const history = buildLogHistory(breaks, {
    id: rule.id,
    dateField: 'broken_on',
    summaryLabel: 'Past breaks',
    deleteAction: 'delete-break',
    open: openHistories.has(rule.id),
  });
  if (history) item.append(history);

  return item;
}

async function renderRules() {
  const [rules, breaks] = await Promise.all([getRules(), getRuleBreaks()]);
  const sorted = [...rules].sort((a, b) => a.created_at.localeCompare(b.created_at));

  ruleList.replaceChildren(
    ...sorted.map((rule) =>
      buildRuleItem(rule, breaks.filter((entry) => entry.rule_id === rule.id)),
    ),
  );
  emptyMessage.hidden = rules.length > 0;
}

// ---------- Events ----------

ruleList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;

  safely(async () => {
    switch (action) {
      case 'log-open':
        openLogForm(ruleList, id);
        return;
      case 'log-cancel':
        closeLogForm(ruleList, id);
        return;
      case 'delete-break':
        if (!confirm('Delete this logged break?')) return;
        await deleteRuleBreak(id);
        break;
      case 'edit':
      case 'delete': {
        const rule = (await getRules()).find((r) => r.id === id);
        if (!rule) throw new Error('That rule no longer exists.');

        if (action === 'edit') {
          startEditing(rule);
          return;
        }
        if (!confirm(`Delete "${rule.title}"? This can't be undone, and its logged breaks will be deleted too.`)) return;
        await deleteRule(id);
        openHistories.delete(id);
        if (editingId === id) resetForm();
        break;
      }
    }

    await renderRules();
  });
});

// Submitting a rule's "Log break" form.
ruleList.addEventListener('submit', (event) => {
  const logForm = event.target.closest('form.log-form');
  if (!logForm) return;
  event.preventDefault();

  safely(async () => {
    await logRuleBreak(logForm.dataset.id, logForm.elements.note.value);
    await renderRules();
  });
});

// Remember which "Past breaks" lists are open. The "toggle" event doesn't
// bubble, so it's caught on the way down instead (the `true` argument).
ruleList.addEventListener(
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

safely(renderRules);
