import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Plus,
} from "lucide-react";
import {
  createEvent,
  fetchApplications,
  updateEvent,
} from "../api/applications.js";
import { EventFormModal } from "../components/EventFormModal.jsx";
import { CompanyAvatar, EventTypeBadge } from "../components/StatusBadge.jsx";
import {
  formatDateOnly,
  formatLocalTime,
  toDateInputFromIso,
} from "../utils/dates.js";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const EVENT_PILL_STYLES = {
  assessment: "bg-amber-50 text-amber-800 border-amber-200",
  interview: "bg-violet-50 text-violet-800 border-violet-200",
  "follow-up": "bg-indigo-50 text-indigo-800 border-indigo-200",
};

function toDateKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}`;
}

function buildMonthCells(year, month) {
  const firstOfMonth = new Date(year, month, 1);
  const startDayOfWeek = (firstOfMonth.getDay() + 6) % 7; // Mon=0 ... Sun=6
  const startDate = new Date(year, month, 1 - startDayOfWeek);

  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i
    );
    cells.push({
      date: d,
      key: toDateKey(d),
      inCurrentMonth: d.getMonth() === month,
    });
  }
  return cells;
}

export function CalendarPage() {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewMonth, setViewMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedKey, setSelectedKey] = useState(todayKey);

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddEventModal, setShowAddEventModal] = useState(false);

  const loadApplications = useCallback(async () => {
    setError("");
    try {
      const res = await fetchApplications();
      setApplications(res.applications || []);
    } catch (err) {
      setError(err?.message || "Failed to load calendar events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApplications();
    const handleFocus = () => loadApplications();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [loadApplications]);

  const { eventsByDay, deadlinesByDay, allScheduledEvents } = useMemo(() => {
    const eventsMap = {};
    const deadlinesMap = {};
    const allEvents = [];

    for (const app of applications) {
      if (app.status === "Saved" && app.deadline) {
        if (!deadlinesMap[app.deadline]) {
          deadlinesMap[app.deadline] = [];
        }
        deadlinesMap[app.deadline].push({
          applicationId: app._id,
          company: app.company,
          role: app.role,
          jobType: app.jobType,
          deadline: app.deadline,
        });
      }

      for (const evt of app.events || []) {
        const dayKey = toDateInputFromIso(evt.scheduledAt);
        if (!dayKey) continue;
        const enriched = {
          ...evt,
          dayKey,
          applicationId: app._id,
          company: app.company,
          role: app.role,
        };
        allEvents.push(enriched);
        if (!eventsMap[dayKey]) {
          eventsMap[dayKey] = [];
        }
        eventsMap[dayKey].push(enriched);
      }
    }

    for (const key of Object.keys(eventsMap)) {
      eventsMap[key].sort(
        (a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt)
      );
    }
    allEvents.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));

    return {
      eventsByDay: eventsMap,
      deadlinesByDay: deadlinesMap,
      allScheduledEvents: allEvents,
    };
  }, [applications]);

  const cells = useMemo(
    () => buildMonthCells(viewMonth.getFullYear(), viewMonth.getMonth()),
    [viewMonth]
  );

  const monthTitle = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        month: "long",
        year: "numeric",
      }).format(viewMonth),
    [viewMonth]
  );

  const selectedDayEvents = eventsByDay[selectedKey] || [];
  const selectedDayDeadlines = deadlinesByDay[selectedKey] || [];

  function handlePrevMonth() {
    setViewMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  }

  function handleNextMonth() {
    setViewMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  }

  function handleGoToday() {
    setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedKey(todayKey);
  }

  async function handleToggleComplete(evt) {
    try {
      await updateEvent(evt.applicationId, evt._id, {
        completed: !evt.completedAt,
      });
      await loadApplications();
    } catch (err) {
      setError(err?.message || "Could not update event");
    }
  }

  function jumpToDate(dayKey) {
    if (!dayKey) return;
    setSelectedKey(dayKey);
    const [y, m] = dayKey.split("-").map(Number);
    if (y && m) {
      setViewMonth(new Date(y, m - 1, 1));
    }
  }

  async function handleCreateFromCalendar({ applicationId, ...eventPayload }) {
    await createEvent(applicationId, eventPayload);
    await loadApplications();
    const createdDay = toDateInputFromIso(eventPayload.scheduledAt);
    if (createdDay) {
      jumpToDate(createdDay);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-xs">
        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Schedule &amp; Deadlines
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            All assessments, interviews, follow-ups, and saved deadlines synced
            in your local timezone.
          </p>
        </div>

        <button
          type="button"
          disabled={applications.length === 0}
          onClick={() => setShowAddEventModal(true)}
          title={
            applications.length === 0
              ? "Add an application first before scheduling events"
              : "Schedule an event on the selected day"
          }
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Event</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadApplications}
            className="font-semibold underline hover:text-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-[480px] animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-2" />
          <div className="h-[480px] animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Monthly Grid */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {monthTitle}
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="Previous month"
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleGoToday}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Next month"
                  className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1.5">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {cells.map((cell) => {
                const dayEvents = eventsByDay[cell.key] || [];
                const dayDeadlines = deadlinesByDay[cell.key] || [];
                const isToday = cell.key === todayKey;
                const isSelected = cell.key === selectedKey;
                const totalItems = dayEvents.length + dayDeadlines.length;

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedKey(cell.key)}
                    aria-label={`${formatDateOnly(cell.key)}, ${totalItems} item${
                      totalItems === 1 ? "" : "s"
                    }`}
                    className={`flex min-h-[76px] min-w-0 flex-col overflow-hidden rounded-xl border p-1.5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:min-h-[92px] sm:p-2 ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600"
                        : cell.inCurrentMonth
                          ? "border-slate-200/80 bg-white hover:border-indigo-300 hover:bg-slate-50/70"
                          : "border-slate-100 bg-slate-50/60 text-slate-400 hover:border-slate-200"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${isToday
                          ? "bg-indigo-600 text-white"
                          : cell.inCurrentMonth
                            ? "text-slate-800"
                            : "text-slate-400"
                          }`}
                      >
                        {cell.date.getDate()}
                      </span>
                      {totalItems > 0 && (
                        <span className="text-[10px] font-bold text-indigo-600 sm:hidden">
                          {totalItems}
                        </span>
                      )}
                    </div>

                    {/* Desktop event pills */}
                    <div className="mt-1.5 hidden w-full space-y-1 sm:block">
                      {dayEvents.slice(0, 2).map((evt) => (
                        <div
                          key={evt._id}
                          className={`truncate rounded border px-1.5 py-0.5 text-[10px] font-semibold ${evt.completedAt
                            ? "border-slate-200 bg-slate-100 text-slate-400 line-through"
                            : EVENT_PILL_STYLES[evt.type] ||
                            "border-indigo-200 bg-indigo-50 text-indigo-800"
                            }`}
                          title={`${evt.company}: ${evt.title}`}
                        >
                          {evt.company} · {evt.title}
                        </div>
                      ))}

                      {dayEvents.length < 2 &&
                        dayDeadlines.slice(0, 2 - dayEvents.length).map((dl) => (
                          <div
                            key={dl.applicationId}
                            className="truncate rounded border border-amber-200 bg-amber-50/80 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                            title={`Deadline: ${dl.company}`}
                          >
                            Due: {dl.company}
                          </div>
                        ))}

                      {totalItems > 2 && (
                        <p className="px-1 text-[10px] font-semibold text-slate-500">
                          +{totalItems - 2} more
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Selected Day Agenda */}
          <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
                  Selected Day
                </p>
                <h2 className="font-display mt-0.5 text-base font-bold text-slate-900">
                  {formatDateOnly(selectedKey)}
                </h2>
              </div>
              {applications.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAddEventModal(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              )}
            </div>

            {selectedDayEvents.length === 0 &&
              selectedDayDeadlines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <CalendarDays className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No events on this day
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {applications.length === 0
                    ? "Save a job application first to schedule rounds."
                    : "Click Add to schedule an assessment, interview, or follow-up."}
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {selectedDayEvents.map((evt) => {
                  const isCompleted = Boolean(evt.completedAt);
                  return (
                    <article
                      key={evt._id}
                      className={`rounded-xl border p-3.5 transition-colors ${isCompleted
                        ? "border-slate-200/70 bg-slate-50/70"
                        : "border-slate-200 bg-white"
                        }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <CompanyAvatar company={evt.company} size="sm" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <EventTypeBadge type={evt.type} />
                              <span className="text-xs font-semibold text-indigo-600">
                                {formatLocalTime(evt.scheduledAt)}
                              </span>
                            </div>
                            <p
                              className={`mt-1 text-sm font-bold ${isCompleted
                                ? "text-slate-400 line-through"
                                : "text-slate-900"
                                }`}
                            >
                              {evt.title}
                            </p>
                            <Link
                              to={`/applications/${evt.applicationId}`}
                              className="mt-0.5 block truncate text-xs font-medium text-slate-600 hover:text-indigo-600 focus:underline focus:outline-none"
                            >
                              {evt.company} — {evt.role}
                            </Link>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleComplete(evt)}
                          aria-label={
                            isCompleted
                              ? `Mark ${evt.title} incomplete`
                              : `Mark ${evt.title} complete`
                          }
                          className="shrink-0 rounded-full p-1 text-slate-400 hover:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                      </div>

                      {evt.notes && (
                        <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs whitespace-pre-line text-slate-600">
                          {evt.notes}
                        </p>
                      )}
                    </article>
                  );
                })}

                {selectedDayDeadlines.map((dl) => (
                  <article
                    key={dl.applicationId}
                    className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Application Deadline (Saved)</span>
                    </div>
                    <Link
                      to={`/applications/${dl.applicationId}`}
                      className="mt-1 block text-sm font-bold text-slate-900 hover:text-indigo-600"
                    >
                      {dl.company} — {dl.role}
                    </Link>
                  </article>
                ))}
              </div>
            )}

            {/* Quick-jump list of all scheduled events across months */}
            {allScheduledEvents.length > 0 && (
              <div className="mt-6 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    All Scheduled Events ({allScheduledEvents.length})
                  </h3>
                </div>
                <ul className="mt-2.5 max-h-60 space-y-2 overflow-y-auto pr-1">
                  {allScheduledEvents.map((evt) => (
                    <li key={evt._id}>
                      <button
                        type="button"
                        onClick={() => jumpToDate(evt.dayKey)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                          evt.dayKey === selectedKey
                            ? "border-indigo-300 bg-indigo-50/70"
                            : "border-slate-200/80 bg-slate-50/60 hover:border-indigo-200 hover:bg-white"
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`truncate font-semibold ${
                              evt.completedAt
                                ? "text-slate-400 line-through"
                                : "text-slate-800"
                            }`}
                          >
                            {evt.company} · {evt.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {formatDateOnly(evt.dayKey)} at{" "}
                            {formatLocalTime(evt.scheduledAt)}
                          </p>
                        </div>
                        <EventTypeBadge type={evt.type} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}

      {showAddEventModal && applications.length > 0 && (
        <EventFormModal
          open={showAddEventModal}
          defaultDate={selectedKey}
          applications={applications}
          onClose={() => setShowAddEventModal(false)}
          onSubmit={handleCreateFromCalendar}
        />
      )}
    </div>
  );
}
