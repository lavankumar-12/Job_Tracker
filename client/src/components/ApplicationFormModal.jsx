import { useState } from "react";
import { X } from "lucide-react";
import { APPLICATION_STATUSES, JOB_TYPES } from "../utils/constants.js";
import { localDateInputToIso, toDateInputFromIso } from "../utils/dates.js";

export function ApplicationFormModal({
  open,
  initialData = null,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialData?._id);

  const [form, setForm] = useState(() => ({
    company: initialData?.company || "",
    role: initialData?.role || "",
    location: initialData?.location || "",
    jobType: initialData?.jobType || "Full-time",
    jobUrl: initialData?.jobUrl || "",
    deadline: initialData?.deadline || "",
    status: initialData?.status || "Saved",
    appliedAt: toDateInputFromIso(initialData?.appliedAt) || "",
    notes: initialData?.notes || "",
    jobDescriptionSnapshot: initialData?.jobDescriptionSnapshot || "",
  }));

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  function validateClient() {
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

      if (form.appliedAt) {
        payload.appliedAt = localDateInputToIso(form.appliedAt);
      } else if (isEditing && initialData?.appliedAt) {
        payload.appliedAt = null;
      }

      await onSubmit(payload);
      onClose();
    } catch (err) {
      if (err?.errors && Object.keys(err.errors).length > 0) {
        setErrors(err.errors);
      }
      setFormError(err?.message || "Could not save application");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h2
            id="app-modal-title"
            className="text-lg font-semibold text-slate-900"
          >
            {isEditing ? "Edit Application" : "Add Application"}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="app-company"
                className="block text-sm font-medium text-slate-700"
              >
                Company <span className="text-rose-600">*</span>
              </label>
              <input
                id="app-company"
                type="text"
                required
                value={form.company}
                onChange={(e) =>
                  setForm((f) => ({ ...f, company: e.target.value }))
                }
                placeholder="e.g. Razorpay"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              {errors.company && (
                <p className="mt-1 text-xs text-rose-600">{errors.company}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="app-role"
                className="block text-sm font-medium text-slate-700"
              >
                Role <span className="text-rose-600">*</span>
              </label>
              <input
                id="app-role"
                type="text"
                required
                value={form.role}
                onChange={(e) =>
                  setForm((f) => ({ ...f, role: e.target.value }))
                }
                placeholder="e.g. Software Engineer Intern"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              {errors.role && (
                <p className="mt-1 text-xs text-rose-600">{errors.role}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="app-location"
                className="block text-sm font-medium text-slate-700"
              >
                Location
              </label>
              <input
                id="app-location"
                type="text"
                value={form.location}
                onChange={(e) =>
                  setForm((f) => ({ ...f, location: e.target.value }))
                }
                placeholder="e.g. Bengaluru / Remote"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div>
              <label
                htmlFor="app-jobType"
                className="block text-sm font-medium text-slate-700"
              >
                Job Type
              </label>
              <select
                id="app-jobType"
                value={form.jobType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, jobType: e.target.value }))
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                {JOB_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              {errors.jobType && (
                <p className="mt-1 text-xs text-rose-600">{errors.jobType}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="app-status"
                className="block text-sm font-medium text-slate-700"
              >
                Status
              </label>
              <select
                id="app-status"
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value }))
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="app-deadline"
                className="block text-sm font-medium text-slate-700"
              >
                Application Deadline
              </label>
              <input
                id="app-deadline"
                type="date"
                value={form.deadline}
                onChange={(e) =>
                  setForm((f) => ({ ...f, deadline: e.target.value }))
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              {errors.deadline && (
                <p className="mt-1 text-xs text-rose-600">{errors.deadline}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="app-url"
                className="block text-sm font-medium text-slate-700"
              >
                Posting URL
              </label>
              <input
                id="app-url"
                type="url"
                value={form.jobUrl}
                onChange={(e) =>
                  setForm((f) => ({ ...f, jobUrl: e.target.value }))
                }
                placeholder="https://company.com/careers/123"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              {errors.jobUrl && (
                <p className="mt-1 text-xs text-rose-600">{errors.jobUrl}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="app-appliedAt"
                className="block text-sm font-medium text-slate-700"
              >
                Applied Date (optional)
              </label>
              <input
                id="app-appliedAt"
                type="date"
                value={form.appliedAt}
                onChange={(e) =>
                  setForm((f) => ({ ...f, appliedAt: e.target.value }))
                }
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              {errors.appliedAt && (
                <p className="mt-1 text-xs text-rose-600">{errors.appliedAt}</p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="app-notes"
              className="block text-sm font-medium text-slate-700"
            >
              Notes
            </label>
            <textarea
              id="app-notes"
              rows={2}
              value={form.notes}
              onChange={(e) =>
                setForm((f) => ({ ...f, notes: e.target.value }))
              }
              placeholder="Referral contact, compensation notes..."
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div>
            <label
              htmlFor="app-jd-snapshot"
              className="block text-sm font-medium text-slate-700"
            >
              Job Description Snapshot
            </label>
            <textarea
              id="app-jd-snapshot"
              rows={4}
              value={form.jobDescriptionSnapshot}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  jobDescriptionSnapshot: e.target.value,
                }))
              }
              placeholder="Paste responsibilities, required skills, and eligibility criteria here so you can prepare even if the posting expires..."
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
            {errors.jobDescriptionSnapshot && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.jobDescriptionSnapshot}
              </p>
            )}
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
                  ? "Save Changes"
                  : "Save Application"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
