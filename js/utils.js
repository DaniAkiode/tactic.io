// Small helpers shared across the app.

// Today's date in the user's own timezone, as "YYYY-MM-DD".
// We don't use toISOString() because that gives the date in UTC,
// which can be a different day late at night or early in the morning.
export function getLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// A new unique ID, in the same format Supabase uses (a UUID).
export function newId() {
  return crypto.randomUUID();
}
