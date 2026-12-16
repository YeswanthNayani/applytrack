// Dates travel as ISO strings. <input type="date"> uses "YYYY-MM-DD".
// We convert using the user's LOCAL time zone both ways so a date never shifts by one day.

const pad = (n) => String(n).padStart(2, '0');

// ISO string from the API -> "YYYY-MM-DD" for a date input ('' when empty)
export function toInputDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "YYYY-MM-DD" from a date input -> ISO string at local midnight
export function fromInputDate(value) {
  return new Date(`${value}T00:00:00`).toISOString();
}

// ISO string -> "15 Dec 2026" for display
export function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Only http(s) links are ever rendered as clickable (blocks "javascript:" URLs).
export function isSafeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}
