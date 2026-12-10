import { useState } from "react";
import { X } from "lucide-react";
import { EVENT_TYPES } from "../utils/constants.js";
import {
  combineLocalDateAndTimeToIso,
  toDateInputFromIso,
  toTimeInputFromIso,
} from "../utils/dates.js";

export function EventFormModal({
  open,
  initialEvent = null,
  defaultDate = "",
  applications = null,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialEvent?._id);
  const needsAppSelect = Array.isArray(applications) && !isEditing;

  const [form, setForm] = useState(() => ({
    applicationId: applications?.[0]?._id || "",
    type: initialEvent?.type || "assessment",
    title: initialEvent?.title || "",
    date: toDateInputFromIso(initialEvent?.scheduledAt) || defaultDate || "",
    time: toTimeInputFromIso(initialEvent?.scheduledAt) || "",
    notes: initialEvent?.notes || "",
  }));

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function validateClient() {
    const nextErrors = {};
    if (needsAppSelect && !form.applicationId) {
      nextErrors.applicationId = "Please select an application";
    }
    if (!form.title.trim()) nextErrors.title = "Title is required";
    if (!form.date) nextErrors.date = "Date is required";
    if (!form.time) nextErrors.time = "Time is required";
    return nextErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    const scheduledAtIso = combineLocalDateAndTimeToIso(form.date, form.time);
    if (!scheduledAtIso) {
      setErrors({ date: "Enter a valid date and time" });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit({
        ...(needsAppSelect ? { applicationId: form.applicationId } : {}),
        type: form.type,
        title: form.title.trim(),
        scheduledAt: scheduledAtIso,
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      if (err?.errors && Object.keys(err.errors).length > 0) {
        setErrors(err.errors);
      }
      setFormError(err?.message || "Could not save event");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h2
            id="event-modal-title"
            className="text-lg font-semibold text-slate-900"
          >
            {isEditing ? "Edit Event" : "Add Event"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {formError}
            </div>
          )}

          {needsAppSelect && (
            <div>
              <label
                htmlFor="event-application"
                className="block text-sm font-medium text-slate-700"
              >
                Application <span className="text-rose-600">*</span>
              </label>
              <select
                id="event-application"
                value={form.applicationId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, applicationId: e.target.value }))
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                {applications.map((app) => (
                  <option key={app._id} value={app._id}>
                    {app.company} — {app.role}
                  </option>
                ))}
              </select>
              {errors.applicationId && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.applicationId}
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="event-type"
              className="block text-sm font-medium text-slate-700"
            >
              Event Type
            </label>
            <select
              id="event-type"
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({ ...f, type: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {EVENT_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.type && (
              <p className="mt-1 text-xs text-rose-600">{errors.type}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="event-title"
              className="block text-sm font-medium text-slate-700"
            >
              Title <span className="text-rose-600">*</span>
            </label>
            <input
              id="event-title"
              type="text"
              required
              value={form.title}
              onChange={(e) =>
                setForm((f) => ({ ...f, title: e.target.value }))
              }
              placeholder="e.g. Online Coding Round"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-rose-600">{errors.title}</p>
            )}
          </div>

          {/* Separate Date & Time fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-date"
                className="block text-sm font-medium text-slate-700"
              >
                Date <span className="text-rose-600">*</span>
              </label>
              <input
                id="event-date"
                type="date"
                required
                value={form.date}
                onChange={(e) =>
                  setForm((f) => ({ ...f, date: e.target.value }))
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              {errors.date && (
                <p className="mt-1 text-xs text-rose-600">{errors.date}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="event-time"
                className="block text-sm font-medium text-slate-700"
              >
                Time <span className="text-rose-600">*</span>
              </label>
              <input
                id="event-time"
                type="time"
                required
                value={form.time}
                onChange={(e) =>
                  setForm((f) => ({ ...f, time: e.target.value }))
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              {errors.time && (
                <p className="mt-1 text-xs text-rose-600">{errors.time}</p>
              )}
            </div>
          </div>

          {errors.scheduledAt && (
            <p className="text-xs text-rose-600">{errors.scheduledAt}</p>
          )}

          <div>
            <label
              htmlFor="event-notes"
              className="block text-sm font-medium text-slate-700"
            >
              Notes (optional)
            </label>
            <textarea
              id="event-notes"
              rows={3}
              value={form.notes}
              onChange={(e) =>
                setForm((f) => ({ ...f, notes: e.target.value }))
              }
              placeholder="Meeting link, platform, topics to prepare..."
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Event"
                  : "Add Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
