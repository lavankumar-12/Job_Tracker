import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileSearch,
  Plus,
  Send,
  TrendingUp,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { fetchDashboard } from "../api/dashboard.js";
import { createApplication, updateEvent } from "../api/applications.js";
import { ApplicationFormModal } from "../components/ApplicationFormModal.jsx";
import { CompanyAvatar, EventTypeBadge } from "../components/StatusBadge.jsx";
import {
  daysUntilDeadline,
  formatDateOnly,
  formatLocalDateTime,
} from "../utils/dates.js";

const STAGE_BAR_COLORS = {
  Saved: "bg-slate-400",
  Applied: "bg-sky-500",
  Assessment: "bg-amber-500",
  Interview: "bg-violet-500",
  Offer: "bg-emerald-500",
  Rejected: "bg-rose-400",
};

const STAGE_DOT_COLORS = {
  Saved: "bg-slate-400",
  Applied: "bg-sky-500",
  Assessment: "bg-amber-500",
  Interview: "bg-violet-500",
  Offer: "bg-emerald-500",
  Rejected: "bg-rose-500",
};

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completingId, setCompletingId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const loadDashboard = useCallback(async () => {
    setError("");
    try {
      const res = await fetchDashboard();
      setData(res);
    } catch (err) {
      setError(err?.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleCompleteEvent(evt) {
    setCompletingId(evt._id);
    try {
      await updateEvent(evt.applicationId, evt._id, { completed: true });
      await loadDashboard();
    } catch (err) {
      setError(err?.message || "Could not update event");
    } finally {
      setCompletingId(null);
    }
  }

  async function handleQuickCreate(payload) {
    await createApplication(payload);
    await loadDashboard();
  }

  const firstName = (user?.name || "there").trim().split(/\s+/)[0];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200/80" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      </div>
    );
  }

  const summary = data?.summary || {
    appliedThisWeek: 0,
    upcomingInterviewsCount: 0,
    currentOffersCount: 0,
  };
  const analytics = data?.analytics || {
    totalApplications: 0,
    activeApplications: 0,
    submittedCount: 0,
    responseRate: 0,
    offerRate: 0,
    statusBreakdown: [],
    jobTypeBreakdown: { Internship: 0, "Full-time": 0 },
    weeklyTrend: [],
  };
  const upcomingEvents = data?.upcomingEvents || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];
  const recentResumeAnalyses = data?.recentResumeAnalyses || [];

  const maxWeeklyCount = Math.max(
    1,
    ...(analytics.weeklyTrend || []).map((w) => w.count)
  );
  const internshipCount = analytics.jobTypeBreakdown?.Internship || 0;
  const fullTimeCount = analytics.jobTypeBreakdown?.["Full-time"] || 0;
  const totalTyped = internshipCount + fullTimeCount;
  const internshipPct =
    totalTyped > 0 ? Math.round((internshipCount / totalTyped) * 100) : 0;

  return (
    <div className="space-y-7">
      {/* Hero / Welcome Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-6 py-5 shadow-xs">
        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Job Search Overview
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor weekly velocity, stage conversions, and upcoming rounds at a
            glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/resume-analyzer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <FileSearch className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <span>Resume ATS</span>
          </Link>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Application</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadDashboard}
            className="font-semibold underline hover:text-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <section
        aria-label="Summary totals"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-indigo-500 to-indigo-600" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Applied This Week
            </span>
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <Send className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <p className="font-display tabular-nums mt-3 text-3xl font-extrabold text-slate-900">
            {summary.appliedThisWeek}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Mon–Sun in your local timezone
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 to-indigo-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Upcoming Interviews
            </span>
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <p className="font-display tabular-nums mt-3 text-3xl font-extrabold text-slate-900">
            {summary.upcomingInterviewsCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {analytics.activeApplications} active in hiring pipeline
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-cyan-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Response Rate
            </span>
            <div className="rounded-xl bg-sky-50 p-2.5 text-sky-700">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <p className="font-display tabular-nums mt-3 text-3xl font-extrabold text-slate-900">
            {analytics.responseRate}%
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Reached OA/interview out of {analytics.submittedCount} applied
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-green-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Current Offers
            </span>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
              <Award className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
          <p className="font-display tabular-nums mt-3 text-3xl font-extrabold text-slate-900">
            {summary.currentOffersCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {analytics.offerRate}% offer rate · {analytics.totalApplications}{" "}
            tracked
          </p>
        </div>
      </section>

      {/* Visual Analytics Section */}
      <section
        aria-label="Application analytics"
        className="grid gap-6 lg:grid-cols-2"
      >
        {/* Pipeline Stage Breakdown */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pipeline Funnel by Stage
                </h2>
                <p className="text-xs text-slate-500">
                  Distribution across all application stages
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              {analytics.totalApplications} total
            </span>
          </div>

          {analytics.totalApplications === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No pipeline data yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Save your first opening to see your conversion funnel here.
              </p>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="mt-3 inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Application
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-3.5">
              {analytics.statusBreakdown.map((item) => (
                <div key={item.status} className="group">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          STAGE_DOT_COLORS[item.status] || "bg-slate-400"
                        }`}
                        aria-hidden="true"
                      />
                      {item.status}
                    </span>
                    <span className="tabular-nums font-semibold text-slate-900">
                      {item.count}{" "}
                      <span className="font-normal text-slate-500">
                        ({item.percentage}%)
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        STAGE_BAR_COLORS[item.status] || "bg-indigo-500"
                      }`}
                      style={{
                        width: `${item.count > 0 ? Math.max(4, item.percentage) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Weekly Trend & Role Type Mix */}
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Weekly Submission Trend
                  </h2>
                  <p className="text-xs text-slate-500">
                    Applications submitted per local week
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                Last 6 weeks
              </span>
            </div>

            <div className="relative mt-6">
              {/* Subtle horizontal guide lines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between"
              >
                <div className="border-b border-dashed border-slate-200/80" />
                <div className="border-b border-dashed border-slate-200/80" />
                <div className="border-b border-slate-200" />
              </div>

              <div
                className="relative flex h-40 items-end justify-between gap-3 pb-1"
                role="img"
                aria-label="Bar chart of applications submitted per week over the last 6 weeks"
              >
                {(analytics.weeklyTrend || []).map((week) => {
                  const heightPct =
                    week.count > 0
                      ? Math.max(
                          14,
                          Math.round((week.count / maxWeeklyCount) * 100)
                        )
                      : 0;
                  return (
                    <div
                      key={week.label}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="tabular-nums text-xs font-bold text-slate-700">
                        {week.count}
                      </span>
                      <div className="flex w-full max-w-[42px] flex-1 items-end">
                        <div
                          className={`w-full rounded-t-lg transition-all duration-300 ${
                            week.count > 0
                              ? "bg-gradient-to-t from-indigo-600 to-indigo-400 shadow-xs"
                              : "h-1.5 rounded-full bg-slate-200"
                          }`}
                          style={
                            week.count > 0
                              ? { height: `${heightPct}%` }
                              : undefined
                          }
                          title={`Week of ${week.label}: ${week.count} submitted`}
                        />
                      </div>
                      <span className="truncate text-[11px] font-medium text-slate-500">
                        {week.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Internship vs Full-time split */}
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <Briefcase
                  className="h-3.5 w-3.5 text-indigo-600"
                  aria-hidden="true"
                />
                Opportunity Mix
              </span>
              <div className="flex items-center gap-3 text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo-600" />
                  Internship:{" "}
                  <strong className="text-slate-900">{internshipCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#141132]" />
                  Full-time:{" "}
                  <strong className="text-slate-900">{fullTimeCount}</strong>
                </span>
              </div>
            </div>
            <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              {totalTyped > 0 && (
                <>
                  <div
                    className="bg-indigo-600 transition-all"
                    style={{ width: `${internshipPct}%` }}
                  />
                  <div
                    className="bg-[#141132] transition-all"
                    style={{ width: `${100 - internshipPct}%` }}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Next scheduled assessments, interviews, and follow-ups */}
        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Upcoming Schedule
              </h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {upcomingEvents.length} scheduled
            </span>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No upcoming assessments, interviews, or follow-ups
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Open any application to schedule your next event.
              </p>
              <Link
                to="/applications"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <span>Go to Applications</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcomingEvents.map((evt) => (
                <li
                  key={evt._id}
                  className="flex items-start justify-between gap-3 px-6 py-4 transition-colors hover:bg-slate-50/60"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <CompanyAvatar company={evt.company} size="sm" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <EventTypeBadge type={evt.type} />
                        <Link
                          to={`/applications/${evt.applicationId}`}
                          className="truncate text-sm font-semibold text-slate-900 hover:text-indigo-600 focus:underline focus:outline-none"
                        >
                          {evt.title}
                        </Link>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {evt.company} — {evt.role}
                      </p>
                      <p className="mt-1 text-xs font-medium text-indigo-600">
                        {formatLocalDateTime(evt.scheduledAt)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCompleteEvent(evt)}
                    disabled={completingId === evt._id}
                    title="Mark event completed"
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {completingId === evt._id ? "Saving..." : "Done"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Upcoming deadlines for Saved jobs */}
        <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-amber-50 p-2 text-amber-700">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-slate-900">
                Upcoming Deadlines (Saved)
              </h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {upcomingDeadlines.length} saved
            </span>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No upcoming deadlines on Saved jobs
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add a deadline to any Saved opening so you never miss a cutoff.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcomingDeadlines.map((item) => {
                const daysLeft = daysUntilDeadline(item.deadline);
                const urgencyText =
                  daysLeft === 0
                    ? "Due today"
                    : daysLeft === 1
                      ? "1 day left"
                      : `${daysLeft} days left`;

                return (
                  <li
                    key={item.applicationId}
                    className="flex items-center justify-between gap-3 px-6 py-4 transition-colors hover:bg-slate-50/60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CompanyAvatar company={item.company} size="sm" />
                      <div className="min-w-0">
                        <Link
                          to={`/applications/${item.applicationId}`}
                          className="block truncate text-sm font-semibold text-slate-900 hover:text-indigo-600 focus:underline focus:outline-none"
                        >
                          {item.company} — {item.role}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.jobType}
                          {item.location ? ` · ${item.location}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-semibold text-slate-900">
                        {formatDateOnly(item.deadline)}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          daysLeft !== null && daysLeft <= 3
                            ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {urgencyText}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Uploaded Resume ATS Checks */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <FileSearch className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recent Resume ATS History
              </h2>
              <p className="text-xs text-slate-500">
                Latest uploaded resumes and ATS compatibility scores
              </p>
            </div>
          </div>
          <Link
            to="/resume-analyzer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <span>Open Resume Analyzer</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentResumeAnalyses.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No resumes analyzed yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Upload a PDF or DOCX resume to track your ATS score improvements.
            </p>
            <Link
              to="/resume-analyzer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Analyze Resume</span>
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentResumeAnalyses.map((item) => (
              <li key={item._id}>
                <Link
                  to={`/resume-analyzer?historyId=${item._id}`}
                  className="flex h-full flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 transition-colors hover:border-indigo-300 hover:bg-white"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display tabular-nums text-xl font-extrabold text-slate-900">
                        {item.score}
                        <span className="text-xs font-semibold text-slate-400">
                          /100
                        </span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          item.score >= 80
                            ? "bg-emerald-50 text-emerald-700"
                            : item.score >= 65
                              ? "bg-indigo-50 text-indigo-700"
                              : item.score >= 50
                                ? "bg-amber-50 text-amber-800"
                                : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {item.grade}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold text-slate-900">
                      {item.fileName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {item.targetRole || "General ATS Check"}
                    </p>
                  </div>
                  <p className="mt-3 text-[11px] text-slate-400">
                    {formatLocalDateTime(item.createdAt)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showAddModal && (
        <ApplicationFormModal
          open={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSubmit={handleQuickCreate}
        />
      )}
    </div>
  );
}
