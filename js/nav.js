// Shared header: the Basic Attack banner and the navigation bar.
// Every page loads this file, so the header only lives in one place.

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

// Small helper to create an element with a class and text.
// Using textContent (not innerHTML) keeps user-written text safe later on.
function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

// The file name of the page we're on, e.g. "goals.html". "/" counts as the dashboard.
function currentPage() {
  const file = window.location.pathname.split('/').pop();
  return file === '' ? 'index.html' : file;
}

// Placeholder for now. Stage 10 makes this show the user's real Basic Attack.
function buildBanner() {
  const banner = el('div', 'basic-attack-banner');
  banner.append(el('strong', '', 'Basic Attack: '));
  banner.append(el('span', '', 'Not set yet. '));

  const link = el('a', '', 'Set your Basic Attack →');
  link.href = 'basic-attack.html';
  banner.append(link);

  return banner;
}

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
  header.append(buildBanner(), buildNav());
  document.body.prepend(header);
}

renderHeader();
