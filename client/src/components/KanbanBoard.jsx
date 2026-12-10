import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, GripVertical, MapPin } from "lucide-react";
import { APPLICATION_STATUSES } from "../utils/constants.js";
import { formatDateOnly, formatLocalDateTime } from "../utils/dates.js";
import { CompanyAvatar, StatusBadge } from "./StatusBadge.jsx";

const COLUMN_TOP_BORDER = {
  Saved: "border-t-slate-400",
  Applied: "border-t-sky-500",
  Assessment: "border-t-amber-500",
  Interview: "border-t-violet-500",
  Offer: "border-t-emerald-500",
  Rejected: "border-t-rose-500",
};

function getNextEvent(application) {
  const now = Date.now();
  const upcoming = (application.events || [])
    .filter(
      (evt) => !evt.completedAt && new Date(evt.scheduledAt).getTime() >= now
    )
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  return upcoming[0] || null;
}

export function KanbanBoard({
  applications,
  updatingStatusId,
  onStatusChange,
}) {
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);

  const grouped = APPLICATION_STATUSES.reduce((acc, status) => {
    acc[status] = applications.filter((app) => app.status === status);
    return acc;
  }, {});

  function handleDragStart(e, app) {
    setDraggingId(app._id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", app._id);
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverStatus(null);
  }

  function handleDragOver(e, status) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  }

  function handleDrop(e, targetStatus) {
    e.preventDefault();
    const appId = e.dataTransfer.getData("text/plain") || draggingId;
    setDraggingId(null);
    setDragOverStatus(null);

    const droppedApp = applications.find((item) => item._id === appId);
    if (!droppedApp || droppedApp.status === targetStatus) {
      return;
    }

    onStatusChange(droppedApp, targetStatus);
  }

  return (
    <div
      className="kanban-scroll flex gap-4 overflow-x-auto pb-4"
      role="region"
      aria-label="Kanban board"
    >
      {APPLICATION_STATUSES.map((status) => {
        const items = grouped[status] || [];
        const isTarget = dragOverStatus === status;

        return (
          <section
            key={status}
            aria-label={`${status} column`}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setDragOverStatus((prev) => (prev === status ? null : prev));
              }
            }}
            onDrop={(e) => handleDrop(e, status)}
            className={`flex min-h-[460px] w-72 shrink-0 flex-col rounded-2xl border border-t-4 p-3.5 transition-colors ${
              COLUMN_TOP_BORDER[status] || "border-t-slate-400"
            } ${
              isTarget
                ? "border-indigo-500 bg-indigo-50/50"
                : "border-slate-200/80 bg-slate-100/75"
            }`}
          >
            <div className="mb-3 flex items-center justify-between px-0.5">
              <StatusBadge status={status} />
              <span className="tabular-nums rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-600 shadow-2xs">
                {items.length}
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-3">
              {items.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300/90 px-3 py-8 text-center text-xs text-slate-400">
                  Drop card here or use dropdown
                </div>
              ) : (
                items.map((app) => {
                  const nextEvt = getNextEvent(app);
                  const isDragging = draggingId === app._id;

                  return (
                    <article
                      key={app._id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, app)}
                      onDragEnd={handleDragEnd}
                      className={`rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xs transition-all hover:shadow-sm ${
                        isDragging ? "scale-[0.98] opacity-50" : "opacity-100"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CompanyAvatar company={app.company} size="sm" />
                          <div className="min-w-0">
                            <Link
                              to={`/applications/${app._id}`}
                              className="block truncate text-sm font-bold text-slate-900 hover:text-indigo-600 focus:underline focus:outline-none"
                            >
                              {app.company}
                            </Link>
                            <p className="truncate text-xs text-slate-600">
                              {app.role}
                            </p>
                          </div>
                        </div>
                        <GripVertical
                          className="h-4 w-4 shrink-0 cursor-grab text-slate-400"
                          aria-hidden="true"
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          {app.jobType}
                        </span>
                        {app.location && (
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">{app.location}</span>
                          </span>
                        )}
                      </div>

                      {nextEvt ? (
                        <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-indigo-50/70 px-2.5 py-1.5 text-[11px] text-indigo-900">
                          <Calendar
                            className="h-3 w-3 shrink-0 text-indigo-600"
                            aria-hidden="true"
                          />
                          <span className="truncate font-semibold">
                            {nextEvt.title}
                          </span>
                          <span className="ml-auto shrink-0 text-indigo-700">
                            {formatLocalDateTime(nextEvt.scheduledAt)}
                          </span>
                        </div>
                      ) : app.status === "Saved" && app.deadline ? (
                        <p className="mt-2.5 inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          Deadline: {formatDateOnly(app.deadline)}
                        </p>
                      ) : null}

                      <div className="mt-3 border-t border-slate-100 pt-2.5">
                        <label
                          htmlFor={`kanban-status-${app._id}`}
                          className="sr-only"
                        >
                          Change status for {app.company} {app.role}
                        </label>
                        <select
                          id={`kanban-status-${app._id}`}
                          value={app.status}
                          disabled={updatingStatusId === app._id}
                          onChange={(e) =>
                            onStatusChange(app, e.target.value)
                          }
                          className="block w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                        >
                          {APPLICATION_STATUSES.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
