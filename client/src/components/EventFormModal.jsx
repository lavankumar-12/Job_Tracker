import { useState } from "react";
import { X } from "lucide-react";
import { EVENT_TYPES } from "../utils/constants.js";
import { toDateTimeLocalInput } from "../utils/dates.js";

export function EventFormModal({
  open,
  initialEvent = null,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialEvent?._id);

  const [form, setForm] = useState(() => ({
    type: initialEvent?.type || "assessment",
    title: initialEvent?.title || "",
    scheduledAt: toDateTimeLocalInput(initialEvent?.scheduledAt) || "",
    notes: initialEvent?.notes || "",
  }));

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function validateClient() {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = "Title is required";
    if (!form.scheduledAt) {
      nextErrors.scheduledAt = "Date and time are required";
    }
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

    setErrors({});
    setSubmitting(true);
    try {
      const localDate = new Date(form.scheduledAt);
      if (Number.isNaN(localDate.getTime())) {
        setErrors({ scheduledAt: "Enter a valid date and time" });
        setSubmitting(false);
        return;
      }

      await onSubmit({
        type: form.type,
        title: form.title.trim(),
        scheduledAt: localDate.toISOString(),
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

          <div>
            <label
              htmlFor="event-scheduledAt"
              className="block text-sm font-medium text-slate-700"
            >
              Date &amp; Time <span className="text-rose-600">*</span>
            </label>
            <input
              id="event-scheduledAt"
              type="datetime-local"
              required
              value={form.scheduledAt}
              onChange={(e) =>
                setForm((f) => ({ ...f, scheduledAt: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            {errors.scheduledAt && (
              <p className="mt-1 text-xs text-rose-600">{errors.scheduledAt}</p>
            )}
          </div>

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
