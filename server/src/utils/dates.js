export function isValidDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parseValidDate(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date;
}

/**
 * Computes the Monday 00:00:00.000 to Sunday 23:59:59.999 bounds
 * for the user's local week, returned as UTC Date objects.
 *
 * @param {number} tzOffsetMinutes - Result of Date.prototype.getTimezoneOffset() (UTC - local, e.g. -330 for IST)
 * @param {Date} [now]
 */
export function getLocalWeekBounds(tzOffsetMinutes, now = new Date()) {
  const offset = Number.isFinite(tzOffsetMinutes)
    ? tzOffsetMinutes
    : now.getTimezoneOffset();
  const localMs = now.getTime() - offset * 60 * 1000;
  const pseudoLocal = new Date(localMs);

  const dayOfWeek = pseudoLocal.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const mondayPseudoMs = Date.UTC(
    pseudoLocal.getUTCFullYear(),
    pseudoLocal.getUTCMonth(),
    pseudoLocal.getUTCDate() - daysSinceMonday,
    0,
    0,
    0,
    0
  );
  const sundayEndPseudoMs = mondayPseudoMs + 7 * 24 * 60 * 60 * 1000 - 1;

  return {
    weekStart: new Date(mondayPseudoMs + offset * 60 * 1000),
    weekEnd: new Date(sundayEndPseudoMs + offset * 60 * 1000),
  };
}

/**
 * Returns today's YYYY-MM-DD string in the user's local timezone.
 */
export function getLocalTodayDateOnly(tzOffsetMinutes, now = new Date()) {
  const offset = Number.isFinite(tzOffsetMinutes)
    ? tzOffsetMinutes
    : now.getTimezoneOffset();
  const pseudoLocal = new Date(now.getTime() - offset * 60 * 1000);
  const year = pseudoLocal.getUTCFullYear();
  const month = String(pseudoLocal.getUTCMonth() + 1).padStart(2, "0");
  const day = String(pseudoLocal.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
