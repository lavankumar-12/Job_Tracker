const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Formats a date-only YYYY-MM-DD string without any timezone shift.
 */
export function formatDateOnly(dateOnlyStr) {
  if (!dateOnlyStr || typeof dateOnlyStr !== "string") {
    return "—";
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOnlyStr);
  if (!match) {
    return dateOnlyStr;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = MONTH_NAMES[monthIndex] ?? "";
  return `${day} ${month} ${year}`;
}

/**
 * Formats a UTC timestamp in the user's local timezone.
 */
export function formatLocalDateTime(isoString) {
  if (!isoString) {
    return "—";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/**
 * Formats a UTC timestamp as local date only (for appliedAt display).
 */
export function formatLocalDate(isoString) {
  if (!isoString) {
    return "—";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(date);
}

/**
 * Converts a UTC ISO string into the local YYYY-MM-DDTHH:mm string
 * expected by <input type="datetime-local">.
 */
export function toDateTimeLocalInput(isoString) {
  if (!isoString) {
    return "";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Converts a UTC ISO string into local YYYY-MM-DD for <input type="date">.
 */
export function toDateInputFromIso(isoString) {
  if (!isoString) {
    return "";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;
}

/**
 * Converts a local YYYY-MM-DD value from <input type="date"> into a UTC ISO timestamp
 * at local noon so it stays on the intended local calendar date.
 */
export function localDateInputToIso(dateStr) {
  if (!dateStr) {
    return null;
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const localNoon = new Date(year, month - 1, day, 12, 0, 0, 0);
  return localNoon.toISOString();
}

/**
 * Computes days until a YYYY-MM-DD deadline relative to today's local calendar date.
 */
export function daysUntilDeadline(dateOnlyStr) {
  if (!dateOnlyStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOnlyStr);
  if (!match) return null;
  const targetUtc = Date.UTC(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetUtc - todayUtc) / (24 * 60 * 60 * 1000));
}
