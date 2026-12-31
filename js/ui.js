// Small helpers for building pages, shared by every page script.

// Create an element with an optional class and text.
// Using textContent (not innerHTML) keeps user-written text safe.
export function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

// A button for a list item. `data-action` and `data-id` tell the
// list's click handler what to do and which record it's for.
export function actionButton(label, action, id) {
  const button = el('button', '', label);
  button.type = 'button';
  button.dataset.action = action;
  button.dataset.id = id;
  return button;
}

// The Basic Attack shows in several places on one page (banner, dashboard,
// its own page). Whenever it's saved or a use is logged, this event is sent
// so every place can refresh itself.
export const BASIC_ATTACK_UPDATED = 'basic-attack-updated';

export function notifyBasicAttackUpdated() {
  window.dispatchEvent(new Event(BASIC_ATTACK_UPDATED));
}

// Messages use the <p id="message"> element at the top of each page.
export function showMessage(text) {
  const message = document.getElementById('message');
  if (!message) return;
  message.textContent = text;
  message.hidden = false;
}

export function clearMessage() {
  const message = document.getElementById('message');
  if (!message) return;
  message.hidden = true;
  message.textContent = '';
}

// Run an action, and show its error on the page instead of failing silently.
export async function safely(action) {
  clearMessage();
  try {
    await action();
  } catch (error) {
    console.error(error);
    showMessage(error.message || 'Something went wrong. Please try again.');
  }
}
