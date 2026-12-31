// Basic Attack page: set or edit your one go-to move against procrastination,
// log when you use it (with an optional note), and see or delete past uses.

import {
  getBasicAttack,
  saveBasicAttack,
  getBasicAttackUses,
  logBasicAttackUse,
  deleteBasicAttackUse,
} from './store.js';
import { formatDate } from './utils.js';
import { safely, BASIC_ATTACK_UPDATED, notifyBasicAttackUpdated } from './ui.js';
import { lastNDates } from './progress.js';
import {
  buildLogForm,
  openLogForm,
  closeLogForm,
  buildLogHistory,
  summariseLog,
} from './log-ui.js';

const RECENT_DAYS = 7;
const LOG_ID = 'basic-attack'; // ID for the log form (there's only one Basic Attack).

// ---------- Page elements ----------

const display = document.getElementById('attack-display');
const attackValue = document.getElementById('attack-value');
const whyValue = document.getElementById('why-value');
const editButton = document.getElementById('edit-button');
const form = document.getElementById('attack-form');
const attackPrompt = document.getElementById('attack-prompt');
const cancelEditButton = document.getElementById('cancel-edit');
const usesSection = document.getElementById('uses-section');
const usesStats = document.getElementById('uses-stats');
const logArea = document.getElementById('log-area');

let historyOpen = true;

// ---------- Your Basic Attack ----------

function showDisplay(basicAttack) {
  attackValue.textContent = basicAttack.attack;
  whyValue.textContent = basicAttack.why ? `Why: ${basicAttack.why}` : '';
  whyValue.hidden = !basicAttack.why;
  display.hidden = false;
  form.hidden = true;
}

// Show the form: empty with a prompt if none is set, or filled in for editing.
function showForm(basicAttack) {
  form.reset();
  if (basicAttack) {
    form.elements.attack.value = basicAttack.attack;
    form.elements.why.value = basicAttack.why ?? '';
  }
  attackPrompt.hidden = Boolean(basicAttack);
  cancelEditButton.hidden = !basicAttack;
  display.hidden = true;
  form.hidden = false;
}

editButton.addEventListener('click', () =>
  safely(async () => {
    showForm(await getBasicAttack());
    form.elements.attack.focus();
  }),
);

cancelEditButton.addEventListener('click', () =>
  safely(async () => showDisplay(await getBasicAttack())),
);

form.addEventListener('submit', (event) => {
  event.preventDefault();

  safely(async () => {
    await saveBasicAttack({
      attack: form.elements.attack.value,
      why: form.elements.why.value,
    });
    form.hidden = true; // Back to showing it; render() fills in the new text.
    notifyBasicAttackUpdated(); // Updates the banner and calls render() below.
  });
});

// ---------- Uses ----------

function statsText(uses) {
  if (uses.length === 0) return "Not used yet. Next time you catch yourself procrastinating, use it and log it here.";

  const { recentCount, lastDate } = summariseLog(uses, 'used_on', lastNDates(RECENT_DAYS));
  const times = recentCount === 1 ? '1 time' : `${recentCount} times`;
  return `Used ${times} in the last ${RECENT_DAYS} days · Last used: ${formatDate(lastDate)}`;
}

function renderUses(uses) {
  usesStats.textContent = statsText(uses);

  const parts = [
    buildLogForm(LOG_ID, {
      submitLabel: 'Log use',
      placeholder: 'What were you avoiding? Did it get you going?',
    }),
  ];
  const history = buildLogHistory(uses, {
    id: LOG_ID,
    dateField: 'used_on',
    summaryLabel: 'Past uses',
    deleteAction: 'delete-use',
    open: historyOpen,
  });
  if (history) parts.push(history);

  logArea.replaceChildren(...parts);
}

usesSection.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;

  safely(async () => {
    switch (action) {
      case 'log-open':
        openLogForm(usesSection, LOG_ID);
        return;
      case 'log-cancel':
        closeLogForm(usesSection, LOG_ID);
        return;
      case 'delete-use':
        if (!confirm('Delete this logged use?')) return;
        await deleteBasicAttackUse(id);
        notifyBasicAttackUpdated();
        return;
    }
  });
});

usesSection.addEventListener('submit', (event) => {
  const logForm = event.target.closest('form.log-form');
  if (!logForm) return;
  event.preventDefault();

  safely(async () => {
    await logBasicAttackUse(logForm.elements.note.value);
    notifyBasicAttackUpdated();
  });
});

usesSection.addEventListener(
  'toggle',
  (event) => {
    if (event.target.matches?.('details.log-history')) historyOpen = event.target.open;
  },
  true,
);

// ---------- Render ----------

async function render() {
  const [basicAttack, uses] = await Promise.all([getBasicAttack(), getBasicAttackUses()]);

  if (basicAttack) {
    // Don't throw away an edit in progress if a use is logged from the banner.
    if (form.hidden) showDisplay(basicAttack);
    usesSection.hidden = false;
    renderUses(uses);
  } else {
    showForm(null);
    usesSection.hidden = true;
  }
}

// Saving, logging (here or from the banner) and deleting a use all send this event.
window.addEventListener(BASIC_ATTACK_UPDATED, () => safely(render));

safely(render);
