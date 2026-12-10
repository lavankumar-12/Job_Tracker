import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import { fetchApplications } from "../api/applications.js";
import { analyzeResume } from "../api/resume.js";

function getScoreStroke(score) {
  if (score >= 80) return "#10b981"; // emerald-500
  if (score >= 65) return "#4f46e5"; // indigo-600
  if (score >= 50) return "#f59e0b"; // amber-500
  return "#e11d48"; // rose-600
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

export function ResumeAnalyzerPage() {
  const [searchParams] = useSearchParams();
  const initialAppId = searchParams.get("appId") || "";

  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState("");

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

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
  }, [initialAppId, applyApplicationTemplate]);

  function handleSelectApplication(appId) {
    setSelectedAppId(appId);
    const app = applications.find((item) => item._id === appId);
    if (app) {
      applyApplicationTemplate(app);
    }
  }

  function handleFileChange(e) {
    const picked = e.target.files?.[0] || null;
    setError("");
    setFile(picked);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!file) {
      setError("Please select a PDF, DOCX, TXT, or MD resume file to analyze.");
      return;
    }

    setAnalyzing(true);
    try {
      const response = await analyzeResume({
        file,
        targetRole,
        jobDescription,
      });
      setResult(response);
    } catch (err) {
      setError(err?.message || "Could not analyze resume");
    } finally {
      setAnalyzing(false);
    }
  }

  const analysis = result?.analysis;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const scoreOffset = analysis
    ? circumference - (analysis.score / 100) * circumference
    : circumference;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-xs">
        <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
          ATS Readiness Check
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Resume ATS Analyzer
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload your resume (PDF, DOCX, or TXT) to get an instant ATS
          compatibility score, section audit, and keyword match breakdown.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Input Form */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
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
                    ? `${Math.max(1, Math.round(file.size / 1024))} KB`
                    : "Parsed in memory and never stored on disk"}
                </span>
                <input
                  id="resume-file-input"
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  onChange={handleFileChange}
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

            <button
              type="submit"
              disabled={analyzing}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>
                {analyzing ? "Analyzing Resume..." : "Calculate ATS Score"}
              </span>
            </button>
          </form>
        </section>

        {/* Results Panel */}
        <section className="space-y-6 lg:col-span-3">
          {!analysis ? (
            <div className="flex h-full min-h-[440px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <FileText className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="font-display mt-4 text-base font-bold text-slate-900">
                Upload your resume to see your ATS score
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-slate-500">
                We evaluate contact details, standard ATS sections, action
                verbs, quantified impact, formatting length, and skill/keyword
                alignment.
              </p>
            </div>
          ) : (
            <>
              {/* Score Ring Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center gap-6">
                  <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                    <svg
                      className="h-28 w-28 -rotate-90"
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
                        stroke={getScoreStroke(analysis.score)}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={scoreOffset}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display tabular-nums text-2xl font-extrabold text-slate-900">
                        {analysis.score}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 uppercase">
                        out of 100
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        ATS Compatibility
                      </h2>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getGradeBadge(
                          analysis.score
                        )}`}
                      >
                        {analysis.grade}
                      </span>
                      {result.fileName && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          {result.fileName}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      {analysis.metrics.wordCount} words ·{" "}
                      {analysis.metrics.bulletCount} bullet points ·{" "}
                      {analysis.metrics.quantifiedAchievementsCount} quantified
                      metrics
                    </p>

                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {[
                        ["Email", analysis.contactChecks.hasEmail],
                        ["Phone", analysis.contactChecks.hasPhone],
                        ["LinkedIn", analysis.contactChecks.hasLinkedIn],
                        [
                          "GitHub / Portfolio",
                          analysis.contactChecks.hasGitHub,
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
              </div>

              {/* Category Breakdown */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900">
                  Score Breakdown
                </h3>
                <div className="mt-4 space-y-4">
                  {analysis.breakdown.map((item) => {
                    const pct = Math.round((item.score / item.maxScore) * 100);
                    return (
                      <div key={item.category}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-800">
                            {item.category}
                          </span>
                          <span className="tabular-nums font-bold text-slate-900">
                            {item.score} / {item.maxScore}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${getBarColor(
                              pct
                            )}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.feedback}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Keywords & Skills */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900">
                  {analysis.keywordAnalysis.mode === "job-targeted"
                    ? `Keyword Alignment (${analysis.keywordAnalysis.matchPercentage}%)`
                    : "Detected Technical Skills"}
                </h3>

                {analysis.keywordAnalysis.mode === "job-targeted" ? (
                  <div className="mt-4 space-y-4">
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase">
                        Matched Keywords (
                        {analysis.keywordAnalysis.matchedKeywords.length})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {analysis.keywordAnalysis.matchedKeywords.length ===
                        0 ? (
                          <span className="text-xs text-slate-500">
                            None matched yet
                          </span>
                        ) : (
                          analysis.keywordAnalysis.matchedKeywords.map((kw) => (
                            <span
                              key={kw}
                              className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
                            >
                              {kw}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold tracking-wide text-amber-800 uppercase">
                        Missing Keywords (
                        {analysis.keywordAnalysis.missingKeywords.length})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {analysis.keywordAnalysis.missingKeywords.length ===
                        0 ? (
                          <span className="text-xs font-medium text-emerald-700">
                            Great coverage — no missing target keywords!
                          </span>
                        ) : (
                          analysis.keywordAnalysis.missingKeywords.map((kw) => (
                            <span
                              key={kw}
                              className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800"
                            >
                              {kw}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {analysis.keywordAnalysis.detectedSkills.length === 0 ? (
                      <span className="text-xs text-slate-500">
                        No common technical skill keywords detected yet.
                      </span>
                    ) : (
                      analysis.keywordAnalysis.detectedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800"
                        >
                          {skill}
                        </span>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Recommendations */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
                <h3 className="text-base font-bold text-slate-900">
                  Recommendations to Improve ATS Score
                </h3>
                {analysis.recommendations.length === 0 ? (
                  <p className="mt-2 text-sm font-medium text-emerald-700">
                    Your resume looks well-structured for ATS screening!
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                    {analysis.recommendations.map((rec, idx) => (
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
            </>
          )}
        </section>
      </div>
    </div>
  );
}
