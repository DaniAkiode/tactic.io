// Shared header: the Basic Attack banner and the navigation bar.
// Every page loads this file, so the header only lives in one place.

import { getBasicAttack, logBasicAttackUse } from './store.js';
import { el, BASIC_ATTACK_UPDATED, notifyBasicAttackUpdated } from './ui.js';

const SITE_NAME = 'Ultimate Habit Tracker';

const NAV_LINKS = [
  { href: 'index.html', label: 'Dashboard' },
  { href: 'goals.html', label: 'Goals' },
  { href: 'habits.html', label: 'Habits' },
  { href: 'routines.html', label: 'Routines' },
  { href: 'rules.html', label: 'Rules' },
  { href: 'tactics.html', label: 'Tactics' },
  { href: 'basic-attack.html', label: 'Basic Attack' },
];

// The file name of the page we're on, e.g. "goals.html". "/" counts as the dashboard.
function currentPage() {
  const file = window.location.pathname.split('/').pop();
  return file === '' ? 'index.html' : file;
}

// ---------- Basic Attack banner ----------
// Always at the top of every page, so your Basic Attack is in front of you
// at the moment you need it.

const banner = el('div', 'basic-attack-banner');
banner.setAttribute('aria-live', 'polite');

// A short message after clicking "I used it", e.g. "Logged. Now go!".
let statusMessage = '';
let isLogging = false;

async function renderBanner() {
  let basicAttack = null;
  try {
    basicAttack = await getBasicAttack();
  } catch (error) {
    console.error(error);
  }

  if (!basicAttack) {
    const link = el('a', '', 'Set your Basic Attack →');
    link.href = 'basic-attack.html';
    banner.replaceChildren(el('strong', '', 'Basic Attack: '), el('span', '', 'Not set yet. '), link);
    return;
  }

  const text = el('span', 'banner-text');
  text.append(el('strong', '', 'Whenever I procrastinate, I will '), basicAttack.attack);

  const button = el('button', '', 'I used it');
  button.type = 'button';
  button.disabled = isLogging;
  button.addEventListener('click', logFromBanner);

  banner.replaceChildren(text, ' ', button, ' ', el('span', 'banner-status muted', statusMessage));
}

function showStatus(message) {
  statusMessage = message;
  renderBanner();
  setTimeout(() => {
    if (statusMessage === message) {
      statusMessage = '';
      renderBanner();
    }
  }, 3000);
}

// One click logs a use for today. (Notes can be added on the Basic Attack page.)
async function logFromBanner() {
  if (isLogging) return; // Ignore double-clicks.
  isLogging = true;

  try {
    await logBasicAttackUse();
    showStatus('Logged. Now go!');
    notifyBasicAttackUpdated();
  } catch (error) {
    console.error(error);
    showStatus(error.message || "Couldn't log that. Please try again.");
  } finally {
    // Wait a moment before allowing another log, so a double-click doesn't count twice.
    setTimeout(() => {
      isLogging = false;
      renderBanner();
    }, 1500);
  }
}

// Whenever the Basic Attack is saved (or a use is logged) anywhere on the page,
// redraw the banner so it shows the latest text.
window.addEventListener(BASIC_ATTACK_UPDATED, renderBanner);

// ---------- Navigation ----------

function buildNav() {
  const nav = el('nav', 'site-nav');
  nav.setAttribute('aria-label', 'Main');

  const title = el('a', 'site-title', SITE_NAME);
  title.href = 'index.html';
  nav.append(title);

  const list = el('ul', 'nav-links');
  const page = currentPage();

  for (const { href, label } of NAV_LINKS) {
    const link = el('a', '', label);
    link.href = href;
    if (href === page) link.setAttribute('aria-current', 'page');

    const item = el('li');
    item.append(link);
    list.append(item);
  }

  nav.append(list);
  return nav;
}

export function renderHeader() {
  const header = el('header', 'site-header');
  header.append(banner, buildNav());
  document.body.prepend(header);
  renderBanner();
}

renderHeader();
