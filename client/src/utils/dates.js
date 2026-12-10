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
 * Formats a UTC timestamp as local time only (e.g. 2:30 PM).
 */
export function formatLocalTime(isoString) {
  if (!isoString) {
    return "—";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat(undefined, {
    timeStyle: "short",
  }).format(date);
}

/**
 * Converts a UTC ISO string into local HH:mm for <input type="time">.
 */
export function toTimeInputFromIso(isoString) {
  if (!isoString) {
    return "";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Combines local YYYY-MM-DD and HH:mm strings into a UTC ISO string.
 */
export function combineLocalDateAndTimeToIso(dateStr, timeStr) {
  if (!dateStr || !timeStr) {
    return null;
  }
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  const timeMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeStr);
  if (!dateMatch || !timeMatch) {
    return null;
  }
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);

  const localDate = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (
    Number.isNaN(localDate.getTime()) ||
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day
  ) {
    return null;
  }
  return localDate.toISOString();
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
