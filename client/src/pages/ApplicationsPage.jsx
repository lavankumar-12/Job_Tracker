import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  Calendar,
  ChevronRight,
  Columns3,
  List,
  MapPin,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  createApplication,
  deleteApplication,
  fetchApplications,
  updateApplication,
} from "../api/applications.js";
import { ApplicationFormModal } from "../components/ApplicationFormModal.jsx";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";
import { KanbanBoard } from "../components/KanbanBoard.jsx";
import { CompanyAvatar, StatusBadge } from "../components/StatusBadge.jsx";
import { APPLICATION_STATUSES, JOB_TYPES } from "../utils/constants.js";
import { formatDateOnly, formatLocalDateTime } from "../utils/dates.js";

function getNextEvent(application) {
  const now = Date.now();
  const upcoming = (application.events || [])
    .filter(
      (evt) => !evt.completedAt && new Date(evt.scheduledAt).getTime() >= now
    )
    .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  return upcoming[0] || null;
}

export function ApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [jobTypeFilter, setJobTypeFilter] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [viewMode, setViewMode] = useState("list");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const loadApplications = useCallback(async () => {
    setError("");
    try {
      const res = await fetchApplications({
        search,
        status: statusFilter,
        location: locationFilter,
        jobType: jobTypeFilter,
      });
      setApplications(res.applications || []);
    } catch (err) {
      setError(err?.message || "Failed to load applications");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, locationFilter, jobTypeFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadApplications();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadApplications]);

  async function handleCreate(payload) {
    await createApplication(payload);
    await loadApplications();
  }

  async function handleStatusChange(app, nextStatus) {
    if (nextStatus === app.status) return;
    const prevStatus = app.status;
    setUpdatingStatusId(app._id);
    setApplications((prev) =>
      prev.map((item) =>
        item._id === app._id ? { ...item, status: nextStatus } : item
      )
    );

    try {
      const res = await updateApplication(app._id, {
        status: nextStatus,
        previousStatus: prevStatus,
      });
      setApplications((prev) =>
        prev.map((item) => (item._id === app._id ? res.application : item))
      );
    } catch (err) {
      setApplications((prev) =>
        prev.map((item) =>
          item._id === app._id ? { ...item, status: prevStatus } : item
        )
      );
      setError(err?.message || "Could not update status");
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteApplication(deleteTarget._id);
      setApplications((prev) =>
        prev.filter((item) => item._id !== deleteTarget._id)
      );
      setDeleteTarget(null);
    } catch (err) {
      setError(err?.message || "Failed to delete application");
    } finally {
      setDeleting(false);
    }
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setLocationFilter("");
    setJobTypeFilter("");
  }

  const hasActiveFilters =
    Boolean(search) ||
    Boolean(statusFilter) ||
    Boolean(locationFilter) ||
    Boolean(jobTypeFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-xs">
        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Pipeline Manager
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Applications
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Save openings, filter opportunities, and track every stage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1"
            role="group"
            aria-label="Applications view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                viewMode === "list"
                  ? "bg-[#141132] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              aria-pressed={viewMode === "kanban"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                viewMode === "kanban"
                  ? "bg-[#141132] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kanban</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Application</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <section
        aria-label="Search and filters"
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
      >
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="filter-search"
              className="block text-xs font-semibold text-slate-600"
            >
              Search company or role
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="filter-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="e.g. Stripe, Backend..."
                className="block w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-status"
              className="block text-xs font-semibold text-slate-600"
            >
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            >
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-location"
              className="block text-xs font-semibold text-slate-600"
            >
              Location
            </label>
            <input
              id="filter-location"
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="e.g. Bengaluru, Remote"
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            />
          </div>

          <div>
            <label
              htmlFor="filter-jobType"
              className="block text-xs font-semibold text-slate-600"
            >
              Job Type
            </label>
            <select
              id="filter-jobType"
              value={jobTypeFilter}
              onChange={(e) => setJobTypeFilter(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            >
              <option value="">All types</option>
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Status Filter Chips */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("")}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                statusFilter === ""
                  ? "bg-[#141132] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All
            </button>
            {APPLICATION_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === s ? "" : s))
                }
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === s
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 focus:underline focus:outline-none"
            >
              Clear filters ({applications.length})
            </button>
          )}
        </div>
      </section>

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

      {/* Applications List or Kanban */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Briefcase className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display mt-4 text-base font-bold text-slate-900">
            {hasActiveFilters
              ? "No matching applications found"
              : "No job applications yet"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {hasActiveFilters
              ? "Try adjusting your search or filter selections."
              : "Save your first internship or full-time opening to start tracking."}
          </p>
          {!hasActiveFilters && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Application</span>
            </button>
          )}
        </div>
      ) : viewMode === "kanban" ? (
        <KanbanBoard
          applications={applications}
          updatingStatusId={updatingStatusId}
          onStatusChange={handleStatusChange}
        />
      ) : (
        <div className="space-y-3">
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs md:block">
            <table className="min-w-full divide-y divide-slate-200/80 text-left">
              <thead className="bg-slate-50/90 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3.5">Company &amp; Role</th>
                  <th className="px-4 py-3.5">Location</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Next Event / Deadline</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {applications.map((app) => {
                  const nextEvt = getNextEvent(app);
                  return (
                    <tr
                      key={app._id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <CompanyAvatar company={app.company} size="md" />
                          <div className="min-w-0">
                            <Link
                              to={`/applications/${app._id}`}
                              className="font-semibold text-slate-900 hover:text-indigo-600 focus:underline focus:outline-none"
                            >
                              {app.company}
                            </Link>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                              <span>{app.role}</span>
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                                {app.jobType}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-slate-600">
                        {app.location ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin
                              className="h-3.5 w-3.5 text-slate-400"
                              aria-hidden="true"
                            />
                            {app.location}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <label
                          htmlFor={`status-select-${app._id}`}
                          className="sr-only"
                        >
                          Status for {app.company} {app.role}
                        </label>
                        <select
                          id={`status-select-${app._id}`}
                          value={app.status}
                          disabled={updatingStatusId === app._id}
                          onChange={(e) =>
                            handleStatusChange(app, e.target.value)
                          }
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                        >
                          {APPLICATION_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-4">
                        {nextEvt ? (
                          <div>
                            <p className="text-xs font-semibold text-slate-800">
                              {nextEvt.title}
                            </p>
                            <p className="mt-0.5 text-xs text-indigo-600">
                              {formatLocalDateTime(nextEvt.scheduledAt)}
                            </p>
                          </div>
                        ) : app.status === "Saved" && app.deadline ? (
                          <div>
                            <p className="text-xs font-semibold text-amber-800">
                              Deadline
                            </p>
                            <p className="mt-0.5 text-xs text-slate-600">
                              {formatDateOnly(app.deadline)}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            No upcoming event
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/applications/${app._id}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <span>Open</span>
                            <ChevronRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            aria-label={`Delete ${app.company} ${app.role}`}
                            className="rounded-xl border border-slate-200 p-1.5 text-slate-400 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {applications.map((app) => {
              const nextEvt = getNextEvent(app);
              return (
                <article
                  key={app._id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <CompanyAvatar company={app.company} size="md" />
                      <div className="min-w-0">
                        <Link
                          to={`/applications/${app._id}`}
                          className="block truncate text-base font-bold text-slate-900 hover:text-indigo-600"
                        >
                          {app.company}
                        </Link>
                        <p className="truncate text-sm text-slate-600">
                          {app.role}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                      <Briefcase className="h-3 w-3" aria-hidden="true" />
                      {app.jobType}
                    </span>
                    {app.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {app.location}
                      </span>
                    )}
                  </div>

                  {nextEvt && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl bg-indigo-50/70 px-3 py-2 text-xs text-indigo-900">
                      <Calendar
                        className="h-3.5 w-3.5 shrink-0 text-indigo-600"
                        aria-hidden="true"
                      />
                      <span className="truncate font-semibold">
                        {nextEvt.title}
                      </span>
                      <span className="ml-auto shrink-0 text-indigo-700">
                        {formatLocalDateTime(nextEvt.scheduledAt)}
                      </span>
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div>
                      <label
                        htmlFor={`mobile-status-${app._id}`}
                        className="sr-only"
                      >
                        Status
                      </label>
                      <select
                        id={`mobile-status-${app._id}`}
                        value={app.status}
                        disabled={updatingStatusId === app._id}
                        onChange={(e) =>
                          handleStatusChange(app, e.target.value)
                        }
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                      >
                        {APPLICATION_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/applications/${app._id}`}
                        className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(app)}
                        aria-label={`Delete ${app.company} ${app.role}`}
                        className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {showAddModal && (
        <ApplicationFormModal
          open={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSubmit={handleCreate}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete application?"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.company} — ${deleteTarget.role}? This will also remove its events and status history.`
            : ""
        }
        confirmLabel="Delete Application"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
