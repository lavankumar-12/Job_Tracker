import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  FileSearch,
  History,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createEvent,
  deleteApplication,
  deleteEvent,
  fetchApplication,
  updateApplication,
  updateEvent,
} from "../api/applications.js";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";
import { EventFormModal } from "../components/EventFormModal.jsx";
import {
  CompanyAvatar,
  EventTypeBadge,
  StatusBadge,
} from "../components/StatusBadge.jsx";
import { APPLICATION_STATUSES, JOB_TYPES } from "../utils/constants.js";
import {
  formatDateOnly,
  formatLocalDate,
  formatLocalDateTime,
  localDateInputToIso,
  toDateInputFromIso,
} from "../utils/dates.js";

function getMiniCalendarParts(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { month: "—", day: "—" };
  }
  const month = new Intl.DateTimeFormat(undefined, { month: "short" })
    .format(date)
    .toUpperCase();
  const day = String(date.getDate()).padStart(2, "0");
  return { month, day };
}

export function ApplicationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [copiedJd, setCopiedJd] = useState(false);

  // Editable form state
  const [form, setForm] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [savingInfo, setSavingInfo] = useState(false);

  // Modals & confirmations
  const [showDeleteApp, setShowDeleteApp] = useState(false);
  const [deletingApp, setDeletingApp] = useState(false);

  const [eventModalState, setEventModalState] = useState({
    open: false,
    event: null,
  });
  const [deleteEventTarget, setDeleteEventTarget] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(false);

  const syncForm = useCallback((app) => {
    setForm({
      company: app.company || "",
      role: app.role || "",
      location: app.location || "",
      jobType: app.jobType || "Full-time",
      jobUrl: app.jobUrl || "",
      deadline: app.deadline || "",
      status: app.status || "Saved",
      appliedAt: toDateInputFromIso(app.appliedAt) || "",
      notes: app.notes || "",
      jobDescriptionSnapshot: app.jobDescriptionSnapshot || "",
    });
  }, []);

  const loadDetails = useCallback(async () => {
    setError("");
    try {
      const res = await fetchApplication(id);
      setApplication(res.application);
      syncForm(res.application);
    } catch (err) {
      setError(err?.message || "Failed to load application");
    } finally {
      setLoading(false);
    }
  }, [id, syncForm]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  async function handleSaveInfo(e) {
    e.preventDefault();
    setSaveMessage("");
    setError("");

    const nextErrors = {};
    if (!form.company.trim()) nextErrors.company = "Company is required";
    if (!form.role.trim()) nextErrors.role = "Role is required";
    if (form.jobUrl.trim()) {
      try {
        const parsed = new URL(form.jobUrl.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          nextErrors.jobUrl = "URL must start with http:// or https://";
        }
      } catch {
        nextErrors.jobUrl = "Enter a valid http:// or https:// URL";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSavingInfo(true);
    try {
      const payload = {
        company: form.company.trim(),
        role: form.role.trim(),
        location: form.location.trim(),
        jobType: form.jobType,
        jobUrl: form.jobUrl.trim(),
        deadline: form.deadline || null,
        status: form.status,
        notes: form.notes.trim(),
        jobDescriptionSnapshot: form.jobDescriptionSnapshot.trim(),
      };

      const existingAppliedInput = toDateInputFromIso(application.appliedAt);
      if (form.appliedAt !== existingAppliedInput) {
        payload.appliedAt = form.appliedAt
          ? localDateInputToIso(form.appliedAt)
          : null;
      }

      if (form.status !== application.status) {
        payload.previousStatus = application.status;
      }

      const res = await updateApplication(id, payload);
      setApplication(res.application);
      syncForm(res.application);
      setSaveMessage("Changes saved");
    } catch (err) {
      if (err?.errors && Object.keys(err.errors).length > 0) {
        setFieldErrors(err.errors);
      }
      setError(err?.message || "Failed to update application");
    } finally {
      setSavingInfo(false);
    }
  }

  async function handleDeleteApplication() {
    setDeletingApp(true);
    try {
      await deleteApplication(id);
      navigate("/applications", { replace: true });
    } catch (err) {
      setError(err?.message || "Could not delete application");
      setDeletingApp(false);
      setShowDeleteApp(false);
    }
  }

  async function handleSaveEvent(payload) {
    if (eventModalState.event?._id) {
      const res = await updateEvent(id, eventModalState.event._id, payload);
      setApplication(res.application);
    } else {
      const res = await createEvent(id, payload);
      setApplication(res.application);
    }
  }

  async function handleToggleComplete(evt) {
    try {
      const res = await updateEvent(id, evt._id, {
        completed: !evt.completedAt,
      });
      setApplication(res.application);
    } catch (err) {
      setError(err?.message || "Could not update event completion");
    }
  }

  async function handleConfirmDeleteEvent() {
    if (!deleteEventTarget) return;
    setDeletingEvent(true);
    try {
      const res = await deleteEvent(id, deleteEventTarget._id);
      setApplication(res.application);
      setDeleteEventTarget(null);
    } catch (err) {
      setError(err?.message || "Could not remove event");
    } finally {
      setDeletingEvent(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-2xl bg-slate-200/80" />
        <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (!application || !form) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h1 className="font-display text-lg font-bold text-rose-800">
          Application not available
        </h1>
        <p className="mt-1 text-sm text-rose-700">
          {error || "This application may have been deleted."}
        </p>
        <Link
          to="/applications"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Applications</span>
        </Link>
      </div>
    );
  }

  const sortedEvents = [...(application.events || [])].sort(
    (a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt)
  );
  const timeline = [...(application.statusHistory || [])].reverse();

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 focus:underline focus:outline-none"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Applications</span>
        </Link>
      </div>

      {/* Executive Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex min-w-0 items-start gap-4">
          <CompanyAvatar company={application.company} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                {application.company}
              </h1>
              <StatusBadge status={application.status} />
            </div>
            <p className="mt-0.5 text-base font-medium text-slate-700">
              {application.role}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-700">
                <Briefcase className="h-3 w-3" aria-hidden="true" />
                {application.jobType}
              </span>
              {application.location && (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {application.location}
                </span>
              )}
              <span className="rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700">
                {application.appliedAt
                  ? `Applied ${formatLocalDate(application.appliedAt)}`
                  : "Not applied yet"}
              </span>
              {application.deadline && (
                <span className="rounded-md bg-amber-50 px-2 py-1 font-semibold text-amber-800">
                  Deadline {formatDateOnly(application.deadline)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {application.jobUrl && (
            <a
              href={application.jobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <span>Job Posting</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={() => setShowDeleteApp(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {saveMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {saveMessage}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Editable Job Information */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">
            Job Information &amp; Preparation
          </h2>
          <form onSubmit={handleSaveInfo} className="mt-5 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="detail-company"
                  className="block text-sm font-medium text-slate-700"
                >
                  Company <span className="text-rose-600">*</span>
                </label>
                <input
                  id="detail-company"
                  type="text"
                  required
                  value={form.company}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, company: e.target.value }))
                  }
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
                {fieldErrors.company && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.company}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="detail-role"
                  className="block text-sm font-medium text-slate-700"
                >
                  Role <span className="text-rose-600">*</span>
                </label>
                <input
                  id="detail-role"
                  type="text"
                  required
                  value={form.role}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, role: e.target.value }))
                  }
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
                {fieldErrors.role && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.role}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="detail-location"
                  className="block text-sm font-medium text-slate-700"
                >
                  Location
                </label>
                <input
                  id="detail-location"
                  type="text"
                  value={form.location}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, location: e.target.value }))
                  }
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
              </div>

              <div>
                <label
                  htmlFor="detail-jobType"
                  className="block text-sm font-medium text-slate-700"
                >
                  Job Type
                </label>
                <select
                  id="detail-jobType"
                  value={form.jobType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, jobType: e.target.value }))
                  }
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                >
                  {JOB_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="detail-status"
                  className="block text-sm font-medium text-slate-700"
                >
                  Status
                </label>
                <select
                  id="detail-status"
                  value={form.status}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, status: e.target.value }))
                  }
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                >
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="detail-deadline"
                  className="block text-sm font-medium text-slate-700"
                >
                  Deadline
                </label>
                <input
                  id="detail-deadline"
                  type="date"
                  value={form.deadline}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, deadline: e.target.value }))
                  }
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
              </div>

              <div>
                <label
                  htmlFor="detail-appliedAt"
                  className="block text-sm font-medium text-slate-700"
                >
                  Applied Date
                </label>
                <input
                  id="detail-appliedAt"
                  type="date"
                  value={form.appliedAt}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, appliedAt: e.target.value }))
                  }
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
              </div>

              <div>
                <label
                  htmlFor="detail-url"
                  className="block text-sm font-medium text-slate-700"
                >
                  Posting URL
                </label>
                <input
                  id="detail-url"
                  type="url"
                  value={form.jobUrl}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, jobUrl: e.target.value }))
                  }
                  placeholder="https://..."
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
                {fieldErrors.jobUrl && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {fieldErrors.jobUrl}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="detail-notes"
                className="block text-sm font-medium text-slate-700"
              >
                Notes
              </label>
              <textarea
                id="detail-notes"
                rows={3}
                value={form.notes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, notes: e.target.value }))
                }
                placeholder="Recruiter details, interview prep notes, compensation..."
                className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
              />
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="detail-jd-snapshot"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Job Description Snapshot (for interview prep)
                </label>
                <div className="flex items-center gap-2">
                  {form.jobDescriptionSnapshot.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          form.jobDescriptionSnapshot
                        );
                        setCopiedJd(true);
                        setTimeout(() => setCopiedJd(false), 1800);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-600 hover:text-indigo-600"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>{copiedJd ? "Copied!" : "Copy JD"}</span>
                    </button>
                  )}
                  <Link
                    to={`/resume-analyzer?appId=${application._id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <FileSearch className="h-3 w-3" aria-hidden="true" />
                    <span>Match Resume ATS</span>
                  </Link>
                </div>
              </div>
              <textarea
                id="detail-jd-snapshot"
                rows={6}
                value={form.jobDescriptionSnapshot}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    jobDescriptionSnapshot: e.target.value,
                  }))
                }
                placeholder="Save the full job description, required skills, and role responsibilities here so you can prepare easily when shortlisted."
                className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
              />
              {fieldErrors.jobDescriptionSnapshot && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {fieldErrors.jobDescriptionSnapshot}
                </p>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingInfo}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
              >
                {savingInfo ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </section>

        {/* Status Timeline */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <History className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Status Timeline
              </h2>
              <p className="text-xs text-slate-500">
                Recorded stage transitions
              </p>
            </div>
          </div>

          {timeline.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">
              No status transitions recorded yet.
            </p>
          ) : (
            <ol className="mt-6 space-y-5 border-l-2 border-indigo-200 pl-4">
              {timeline.map((entry, idx) => (
                <li key={entry._id} className="relative">
                  <span
                    className={`absolute top-1.5 -left-[22px] h-3 w-3 rounded-full border-2 border-white ${
                      idx === 0 ? "bg-indigo-600 ring-4 ring-indigo-100" : "bg-slate-400"
                    }`}
                  />
                  <p className="text-sm font-semibold text-slate-900">
                    {entry.previousStatus ? (
                      <>
                        <span className="font-medium text-slate-500">
                          {entry.previousStatus}
                        </span>{" "}
                        → <span className="text-indigo-700">{entry.newStatus}</span>
                      </>
                    ) : (
                      <span>Created as {entry.newStatus}</span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatLocalDateTime(entry.changedAt)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {/* Events Section */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Calendar className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Assessments, Interviews &amp; Follow-ups
              </h2>
              <p className="text-xs text-slate-500">
                All timestamps shown in your local timezone
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEventModalState({ open: true, event: null })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Event</span>
          </button>
        </div>

        {sortedEvents.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No events scheduled yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Add an assessment, interview round, or follow-up reminder.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {sortedEvents.map((evt) => {
              const isCompleted = Boolean(evt.completedAt);
              const cal = getMiniCalendarParts(evt.scheduledAt);
              return (
                <li
                  key={evt._id}
                  className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${
                    isCompleted
                      ? "border-slate-200/70 bg-slate-50/70"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-center">
                      <span className="text-[10px] font-bold text-indigo-600">
                        {cal.month}
                      </span>
                      <span className="text-sm leading-tight font-extrabold text-slate-900">
                        {cal.day}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <EventTypeBadge type={evt.type} />
                        <span
                          className={`text-sm font-bold ${
                            isCompleted
                              ? "text-slate-400 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {evt.title}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-600">
                        Scheduled: {formatLocalDateTime(evt.scheduledAt)}
                        {isCompleted &&
                          ` · Completed ${formatLocalDateTime(evt.completedAt)}`}
                      </p>
                      {evt.notes && (
                        <p className="mt-1.5 text-sm whitespace-pre-line text-slate-600">
                          {evt.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(evt)}
                      aria-label={
                        isCompleted
                          ? `Mark ${evt.title} incomplete`
                          : `Mark ${evt.title} complete`
                      }
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        isCompleted
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-600 hover:text-indigo-700"
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Circle className="h-3.5 w-3.5" />
                      )}
                      <span>{isCompleted ? "Completed" : "Mark done"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEventModalState({ open: true, event: evt })
                      }
                      aria-label={`Edit ${evt.title}`}
                      className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:border-indigo-600 hover:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteEventTarget(evt)}
                      aria-label={`Remove ${evt.title}`}
                      className="rounded-xl border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {eventModalState.open && (
        <EventFormModal
          open={eventModalState.open}
          initialEvent={eventModalState.event}
          onClose={() => setEventModalState({ open: false, event: null })}
          onSubmit={handleSaveEvent}
        />
      )}

      <ConfirmDialog
        open={showDeleteApp}
        title="Delete application?"
        message={`Are you sure you want to delete ${application.company} — ${application.role}? This cannot be undone.`}
        confirmLabel="Delete Application"
        busy={deletingApp}
        onCancel={() => setShowDeleteApp(false)}
        onConfirm={handleDeleteApplication}
      />

      <ConfirmDialog
        open={Boolean(deleteEventTarget)}
        title="Remove event?"
        message={
          deleteEventTarget
            ? `Remove "${deleteEventTarget.title}" from this application?`
            : ""
        }
        confirmLabel="Remove Event"
        busy={deletingEvent}
        onCancel={() => setDeleteEventTarget(null)}
        onConfirm={handleConfirmDeleteEvent}
      />
    </div>
  );
}
