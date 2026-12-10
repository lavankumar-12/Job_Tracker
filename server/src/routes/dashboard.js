import express from "express";
import { Application } from "../models/Application.js";
import { ResumeAnalysis } from "../models/ResumeAnalysis.js";
import { requireAuth } from "../middleware/auth.js";
import { APPLICATION_STATUSES, JOB_TYPES } from "../utils/constants.js";
import { getLocalTodayDateOnly, getLocalWeekBounds } from "../utils/dates.js";

const router = express.Router();
router.use(requireAuth);

const PROGRESSED_STATUSES = new Set(["Assessment", "Interview", "Offer"]);
const ACTIVE_PIPELINE_STATUSES = new Set([
  "Applied",
  "Assessment",
  "Interview",
]);

function formatWeekLabel(weekStartUtc, tzOffsetMinutes) {
  const pseudoLocal = new Date(
    weekStartUtc.getTime() - tzOffsetMinutes * 60 * 1000
  );
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const month = months[pseudoLocal.getUTCMonth()];
  const day = String(pseudoLocal.getUTCDate()).padStart(2, "0");
  return `${month} ${day}`;
}

router.get("/", async (req, res, next) => {
  try {
    const now = new Date();
    let tzOffsetMinutes = now.getTimezoneOffset();

    if (req.query.tzOffset !== undefined) {
      const parsed = Number(req.query.tzOffset);
      if (!Number.isInteger(parsed) || parsed < -840 || parsed > 840) {
        return res
          .status(400)
          .json({ error: "tzOffset must be an integer between -840 and 840" });
      }
      tzOffsetMinutes = parsed;
    }

    const { weekStart, weekEnd } = getLocalWeekBounds(tzOffsetMinutes, now);
    const todayDateOnly = getLocalTodayDateOnly(tzOffsetMinutes, now);

    // Build last 6 local Monday-to-Sunday weeks (oldest -> current week)
    const weeklyBuckets = [];
    for (let i = 5; i >= 0; i -= 1) {
      const refDate = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      const bounds = getLocalWeekBounds(tzOffsetMinutes, refDate);
      weeklyBuckets.push({
        label: formatWeekLabel(bounds.weekStart, tzOffsetMinutes),
        weekStart: bounds.weekStart,
        weekEnd: bounds.weekEnd,
        count: 0,
      });
    }

    const [applications, recentResumeAnalyses] = await Promise.all([
      Application.find({ userId: req.user.id }).lean(),
      ResumeAnalysis.find({ userId: req.user.id })
        .select("fileName targetRole score grade createdAt")
        .sort({ createdAt: -1 })
        .limit(4)
        .lean(),
    ]);

    let appliedThisWeek = 0;
    let upcomingInterviewsCount = 0;
    let currentOffersCount = 0;
    let activeApplications = 0;
    let submittedCount = 0;
    let respondedCount = 0;

    const statusCounts = Object.fromEntries(
      APPLICATION_STATUSES.map((s) => [s, 0])
    );
    const jobTypeCounts = Object.fromEntries(JOB_TYPES.map((t) => [t, 0]));

    const upcomingEvents = [];
    const upcomingDeadlines = [];

    for (const app of applications) {
      if (statusCounts[app.status] !== undefined) {
        statusCounts[app.status] += 1;
      }
      if (jobTypeCounts[app.jobType] !== undefined) {
        jobTypeCounts[app.jobType] += 1;
      }
      if (ACTIVE_PIPELINE_STATUSES.has(app.status)) {
        activeApplications += 1;
      }

      const wasSubmitted = Boolean(app.appliedAt) || app.status !== "Saved";
      if (wasSubmitted) {
        submittedCount += 1;
        const everProgressed =
          PROGRESSED_STATUSES.has(app.status) ||
          (app.statusHistory || []).some((h) =>
            PROGRESSED_STATUSES.has(h.newStatus)
          );
        if (everProgressed) {
          respondedCount += 1;
        }
      }

      if (app.appliedAt) {
        if (app.appliedAt >= weekStart && app.appliedAt <= weekEnd) {
          appliedThisWeek += 1;
        }
        for (const bucket of weeklyBuckets) {
          if (
            app.appliedAt >= bucket.weekStart &&
            app.appliedAt <= bucket.weekEnd
          ) {
            bucket.count += 1;
            break;
          }
        }
      }

      if (app.status === "Offer") {
        currentOffersCount += 1;
      }

      if (
        app.status === "Saved" &&
        app.deadline &&
        app.deadline >= todayDateOnly
      ) {
        upcomingDeadlines.push({
          applicationId: app._id,
          company: app.company,
          role: app.role,
          location: app.location,
          jobType: app.jobType,
          deadline: app.deadline,
        });
      }

      for (const evt of app.events || []) {
        if (!evt.completedAt && evt.scheduledAt && evt.scheduledAt >= now) {
          if (evt.type === "interview") {
            upcomingInterviewsCount += 1;
          }
          upcomingEvents.push({
            _id: evt._id,
            applicationId: app._id,
            company: app.company,
            role: app.role,
            status: app.status,
            type: evt.type,
            title: evt.title,
            scheduledAt: evt.scheduledAt,
            notes: evt.notes,
          });
        }
      }
    }

    upcomingEvents.sort(
      (a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt)
    );
    upcomingDeadlines.sort((a, b) => a.deadline.localeCompare(b.deadline));

    const totalApplications = applications.length;
    const statusBreakdown = APPLICATION_STATUSES.map((status) => ({
      status,
      count: statusCounts[status],
      percentage:
        totalApplications > 0
          ? Math.round((statusCounts[status] / totalApplications) * 100)
          : 0,
    }));

    const responseRate =
      submittedCount > 0
        ? Math.round((respondedCount / submittedCount) * 100)
        : 0;
    const offerRate =
      submittedCount > 0
        ? Math.round((currentOffersCount / submittedCount) * 100)
        : 0;

    return res.json({
      summary: {
        appliedThisWeek,
        upcomingInterviewsCount,
        currentOffersCount,
      },
      analytics: {
        totalApplications,
        activeApplications,
        submittedCount,
        responseRate,
        offerRate,
        statusBreakdown,
        jobTypeBreakdown: jobTypeCounts,
        weeklyTrend: weeklyBuckets.map(({ label, weekStart: ws, count }) => ({
          label,
          weekStart: ws,
          count,
        })),
      },
      upcomingEvents,
      upcomingDeadlines,
      recentResumeAnalyses,
      weekBounds: {
        weekStart,
        weekEnd,
        todayDateOnly,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
