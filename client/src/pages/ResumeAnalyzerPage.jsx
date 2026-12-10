import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  ExternalLink,
  FileText,
  Info,
  Sparkles,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { fetchApplications } from "../api/applications.js";
import {
  analyzeResume,
  deleteResumeHistoryItem,
  fetchResumeHistory,
} from "../api/resume.js";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";
import { formatLocalDate, formatLocalDateTime } from "../utils/dates.js";

function getScoreStroke(score) {
  if (score >= 80) return "#10b981"; // emerald-500
  if (score >= 65) return "#4f46e5"; // indigo-600
  if (score >= 50) return "#f59e0b"; // amber-500
  return "#e11d48"; // rose-600
}

function getScoreTextClass(score) {
  if (score >= 80) return "text-emerald-600";
  if (score >= 65) return "text-indigo-600";
  if (score >= 50) return "text-amber-600";
  return "text-rose-600";
}

function getFitLabel(score, fallbackGrade) {
  if (score >= 80) return "Excellent Fit";
  if (score >= 65) return "Strong Fit";
  if (score >= 50) return "Fair Fit";
  return fallbackGrade || "Needs Work";
}

function getGradeBadge(score) {
  if (score >= 80) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (score >= 65) return "bg-indigo-50 text-indigo-700 border-indigo-200";
  if (score >= 50) return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-rose-50 text-rose-700 border-rose-200";
}

function getBarColor(pct) {
  if (pct >= 80) return "bg-emerald-500";
  if (pct >= 60) return "bg-indigo-600";
  if (pct >= 40) return "bg-amber-500";
  return "bg-rose-500";
}

function formatFileSizeMb(bytes) {
  if (!bytes || bytes <= 0) return "Text resume";
  const mb = bytes / (1024 * 1024);
  if (mb >= 0.01) {
    return `${mb.toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ResumeAnalyzerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialAppId = searchParams.get("appId") || "";
  const initialHistoryId = searchParams.get("historyId") || "";

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState("");

  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(Boolean(initialAppId));
  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // Inspect ATS modal state
  const [inspectedItem, setInspectedItem] = useState(null);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingHistory, setDeletingHistory] = useState(false);

  const applyApplicationTemplate = useCallback((app) => {
    if (!app) return;
    setTargetRole(`${app.role} (${app.company})`);
    const jdText = app.jobDescriptionSnapshot || app.notes || "";
    if (jdText) {
      setJobDescription(jdText);
    }
  }, []);

  useEffect(() => {
    fetchApplications()
      .then((res) => {
        const list = res.applications || [];
        setApplications(list);
        if (initialAppId) {
          const matched = list.find((item) => item._id === initialAppId);
          if (matched) {
            setSelectedAppId(matched._id);
            applyApplicationTemplate(matched);
          }
        }
      })
      .catch(() => {});

    fetchResumeHistory()
      .then((res) => {
        const list = res.history || [];
        setHistory(list);
        if (initialHistoryId) {
          const matched = list.find((item) => item._id === initialHistoryId);
          if (matched) {
            setInspectedItem(matched);
          }
        }
      })
      .catch((err) => {
        setError(err?.message || "Failed to load resume history");
      })
      .finally(() => setLoadingHistory(false));
  }, [initialAppId, initialHistoryId, applyApplicationTemplate]);

  function handleSelectApplication(appId) {
    setSelectedAppId(appId);
    const app = applications.find((item) => item._id === appId);
    if (app) {
      applyApplicationTemplate(app);
    }
  }

  function handleOpenUploadModal() {
    setUploadError("");
    setFile(null);
    setShowUploadModal(true);
  }

  function handleCloseUploadModal() {
    setShowUploadModal(false);
    setUploadError("");
    if (searchParams.has("appId")) {
      searchParams.delete("appId");
      setSearchParams(searchParams, { replace: true });
    }
  }

  function handleCloseInspectModal() {
    setInspectedItem(null);
    if (searchParams.has("historyId")) {
      searchParams.delete("historyId");
      setSearchParams(searchParams, { replace: true });
    }
  }

  async function handleSubmitUpload(e) {
    e.preventDefault();
    setUploadError("");

    if (!file) {
      setUploadError(
        "Please select a PDF, DOCX, TXT, or MD resume file to analyze."
      );
      return;
    }

    setAnalyzing(true);
    try {
      const response = await analyzeResume({
        file,
        targetRole,
        jobDescription,
      });

      const newItem = response.historyItem || {
        _id: response.id,
        fileName: response.fileName || file.name,
        fileSize: file.size,
        targetRole,
        jobDescription,
        score: response.analysis.score,
        grade: response.analysis.grade,
        createdAt: response.createdAt || new Date().toISOString(),
        analysis: response.analysis,
      };

      setHistory((prev) => [newItem, ...prev]);
      setShowUploadModal(false);
      setFile(null);
      setInspectedItem(newItem);
    } catch (err) {
      setUploadError(err?.message || "Could not analyze resume");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleConfirmDeleteHistory() {
    if (!deleteTarget) return;
    setDeletingHistory(true);
    try {
      await deleteResumeHistoryItem(deleteTarget._id);
      setHistory((prev) =>
        prev.filter((item) => item._id !== deleteTarget._id)
      );
      if (inspectedItem?._id === deleteTarget._id) {
        setInspectedItem(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(err?.message || "Could not delete resume history item");
    } finally {
      setDeletingHistory(false);
    }
  }

  const inspectedAnalysis = inspectedItem?.analysis;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const scoreOffset = inspectedAnalysis
    ? circumference - (inspectedAnalysis.score / 100) * circumference
    : circumference;

  return (
    <div className="space-y-6">
      {/* Header matching reference layout */}
      <div className="flex flex-wrap items-start justify-between gap-4 pt-1">
        <div>
          <h1 className="font-display inline-block text-3xl font-extrabold tracking-tight text-slate-900">
            Resumes &amp; ATS Engine
            <span
              aria-hidden="true"
              className="mt-1 block h-1 w-4/5 rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-indigo-400"
            />
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Transparent, 100% deterministic ATS scoring. Every point deduction
            explained with actionable fixes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenUploadModal}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <CloudUpload className="h-4 w-4" aria-hidden="true" />
          <span>Upload Resume</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <span>{error}</span>
        </div>
      )}

      {/* Uploaded Resume History Cards */}
      {loadingHistory ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : history.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <FileText className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="font-display mt-4 text-base font-bold text-slate-900">
            No resumes uploaded yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            Upload your PDF, DOCX, or TXT resume to generate an instant
            deterministic ATS score and save your version history.
          </p>
          <button
            type="button"
            onClick={handleOpenUploadModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <CloudUpload className="h-4 w-4" aria-hidden="true" />
            <span>Upload Resume</span>
          </button>
        </div>
      ) : (
        <ul className="space-y-4">
          {history.map((item) => {
            const detectedSkills =
              item.analysis?.keywordAnalysis?.detectedSkills || [];
            const visibleSkills = detectedSkills.slice(0, 5);
            const remainingCount = Math.max(0, detectedSkills.length - 5);

            return (
              <li
                key={item._id}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm lg:flex-row lg:items-center"
              >
                {/* Left side: File icon, metadata, recognized skills */}
                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
                    <FileText className="h-6 w-6" aria-hidden="true" />
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold text-slate-900">
                      {item.fileName}
                    </h2>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{formatFileSizeMb(item.fileSize)}</span>
                      <span aria-hidden="true">·</span>
                      <span>Uploaded {formatLocalDate(item.createdAt)}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getGradeBadge(
                          item.score
                        )}`}
                      >
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>{getFitLabel(item.score, item.grade)}</span>
                      </span>
                      {item.targetRole && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                          {item.targetRole}
                        </span>
                      )}
                    </div>

                    {visibleSkills.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-xs font-medium text-slate-500">
                          Recognized:
                        </span>
                        {visibleSkills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-slate-200/90 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                        {remainingCount > 0 && (
                          <span className="text-[11px] font-medium text-slate-500">
                            +{remainingCount} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right side: Deterministic ATS Score + Actions */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 lg:shrink-0 lg:justify-end lg:border-t-0 lg:pt-0">
                  <div className="text-left lg:text-right">
                    <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <span>Deterministic ATS Score</span>
                      <Info className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    </p>
                    <p className="font-display tabular-nums text-2xl leading-tight font-extrabold">
                      <span className={getScoreTextClass(item.score)}>
                        {item.score}
                      </span>
                      <span className="text-sm font-semibold text-slate-400">
                        /100
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectedItem(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect ATS</span>
                    </button>

                    <a
                      href={`/api/resume/history/${item._id}/file`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <span>File</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.fileName} from history`}
                      className="rounded-xl border border-transparent p-2 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Upload Resume Modal */}
      {showUploadModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-resume-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2
                id="upload-resume-modal-title"
                className="font-display text-lg font-bold text-slate-900"
              >
                Upload &amp; Analyze Resume
              </h2>
              <button
                type="button"
                onClick={handleCloseUploadModal}
                aria-label="Close upload modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitUpload}
              className="mt-5 space-y-4"
              noValidate
            >
              {uploadError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="resume-file-input"
                  className="block text-sm font-medium text-slate-700"
                >
                  Resume File (PDF, DOCX, TXT, MD — max 5 MB)
                </label>
                <label
                  htmlFor="resume-file-input"
                  className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-7 text-center transition-colors hover:border-indigo-500 hover:bg-indigo-50/40"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Upload className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="mt-2.5 text-sm font-semibold text-slate-800">
                    {file ? file.name : "Click to choose your resume"}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    {file
                      ? formatFileSizeMb(file.size)
                      : "Generates a deterministic ATS report and saves it to history"}
                  </span>
                  <input
                    id="resume-file-input"
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    onChange={(e) => {
                      setUploadError("");
                      setFile(e.target.files?.[0] || null);
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              {applications.length > 0 && (
                <div>
                  <label
                    htmlFor="ats-saved-app"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Match Against Saved Application (optional)
                  </label>
                  <select
                    id="ats-saved-app"
                    value={selectedAppId}
                    onChange={(e) => handleSelectApplication(e.target.value)}
                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                  >
                    <option value="">General ATS Readiness Check</option>
                    {applications.map((app) => (
                      <option key={app._id} value={app._id}>
                        {app.company} — {app.role}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="ats-target-role"
                  className="block text-sm font-medium text-slate-700"
                >
                  Target Role (optional)
                </label>
                <input
                  id="ats-target-role"
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g. Backend Software Engineer Intern"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
              </div>

              <div>
                <label
                  htmlFor="ats-job-desc"
                  className="block text-sm font-medium text-slate-700"
                >
                  Job Description (optional, for keyword match)
                </label>
                <textarea
                  id="ats-job-desc"
                  rows={4}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste key requirements from the job posting..."
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={handleCloseUploadModal}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {analyzing ? "Analyzing..." : "Calculate ATS Score"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect ATS Modal */}
      {inspectedItem && inspectedAnalysis && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-ats-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
                  Deterministic ATS Report
                </p>
                <h2
                  id="inspect-ats-modal-title"
                  className="font-display mt-0.5 text-lg font-bold text-slate-900"
                >
                  {inspectedItem.fileName}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatFileSizeMb(inspectedItem.fileSize)} · Analyzed{" "}
                  {formatLocalDateTime(inspectedItem.createdAt)}
                  {inspectedItem.targetRole
                    ? ` · ${inspectedItem.targetRole}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseInspectModal}
                aria-label="Close ATS inspection"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* Score Ring Summary */}
              <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                  <svg
                    className="h-24 w-24 -rotate-90"
                    viewBox="0 0 100 100"
                    aria-hidden="true"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="8"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke={getScoreStroke(inspectedAnalysis.score)}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={scoreOffset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display tabular-nums text-2xl font-extrabold text-slate-900">
                      {inspectedAnalysis.score}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 uppercase">
                      / 100
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getGradeBadge(
                        inspectedAnalysis.score
                      )}`}
                    >
                      {getFitLabel(
                        inspectedAnalysis.score,
                        inspectedAnalysis.grade
                      )}
                    </span>
                    <span className="text-xs text-slate-600">
                      {inspectedAnalysis.metrics.wordCount} words ·{" "}
                      {inspectedAnalysis.metrics.bulletCount} bullets ·{" "}
                      {inspectedAnalysis.metrics.quantifiedAchievementsCount}{" "}
                      metrics
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {[
                      ["Email", inspectedAnalysis.contactChecks.hasEmail],
                      ["Phone", inspectedAnalysis.contactChecks.hasPhone],
                      ["LinkedIn", inspectedAnalysis.contactChecks.hasLinkedIn],
                      [
                        "GitHub / Portfolio",
                        inspectedAnalysis.contactChecks.hasGitHub,
                      ],
                    ].map(([label, ok]) => (
                      <span
                        key={label}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          ok
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-rose-200 bg-rose-50 text-rose-700"
                        }`}
                      >
                        {ok ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category Breakdown & Deductions */}
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Category Breakdown &amp; Point Deductions
                </h3>
                <div className="mt-3 space-y-3.5">
                  {inspectedAnalysis.breakdown.map((cat) => {
                    const pct = Math.round((cat.score / cat.maxScore) * 100);
                    const lost = cat.maxScore - cat.score;
                    return (
                      <div
                        key={cat.category}
                        className="rounded-xl border border-slate-200/80 p-3.5"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-800">
                            {cat.category}
                          </span>
                          <div className="flex items-center gap-2">
                            {lost > 0 && (
                              <span className="text-xs font-semibold text-rose-600">
                                -{lost} pts
                              </span>
                            )}
                            <span className="tabular-nums font-bold text-slate-900">
                              {cat.score} / {cat.maxScore}
                            </span>
                          </div>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${getBarColor(pct)}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600">
                          {cat.feedback}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Keywords / Recognized Skills */}
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {inspectedAnalysis.keywordAnalysis.mode === "job-targeted"
                    ? `Keyword Alignment (${inspectedAnalysis.keywordAnalysis.matchPercentage}%)`
                    : "Recognized Technical Skills"}
                </h3>
                {inspectedAnalysis.keywordAnalysis.mode === "job-targeted" ? (
                  <div className="mt-3 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 uppercase">
                        Matched (
                        {
                          inspectedAnalysis.keywordAnalysis.matchedKeywords
                            .length
                        }
                        )
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {inspectedAnalysis.keywordAnalysis.matchedKeywords.map(
                          (kw) => (
                            <span
                              key={kw}
                              className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                            >
                              {kw}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                    {inspectedAnalysis.keywordAnalysis.missingKeywords.length >
                      0 && (
                      <div>
                        <p className="text-xs font-semibold text-amber-800 uppercase">
                          Missing (
                          {
                            inspectedAnalysis.keywordAnalysis.missingKeywords
                              .length
                          }
                          )
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {inspectedAnalysis.keywordAnalysis.missingKeywords.map(
                            (kw) => (
                              <span
                                key={kw}
                                className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
                              >
                                {kw}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(inspectedAnalysis.keywordAnalysis.detectedSkills || [])
                      .length === 0 ? (
                      <span className="text-xs text-slate-500">
                        No common technical skills detected.
                      </span>
                    ) : (
                      inspectedAnalysis.keywordAnalysis.detectedSkills.map(
                        (skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            {skill}
                          </span>
                        )
                      )
                    )}
                  </div>
                )}
              </div>

              {/* Actionable Fixes */}
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Actionable Fixes
                </h3>
                {inspectedAnalysis.recommendations.length === 0 ? (
                  <p className="mt-2 text-sm font-medium text-emerald-700">
                    Your resume looks well-structured for ATS screening!
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
                    {inspectedAnalysis.recommendations.map((rec, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <a
                href={`/api/resume/history/${inspectedItem._id}/file`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>Open Original File</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleCloseInspectModal}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete resume history entry?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.fileName}" and its ATS report from your history?`
            : ""
        }
        confirmLabel="Remove"
        busy={deletingHistory}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteHistory}
      />
    </div>
  );
}
