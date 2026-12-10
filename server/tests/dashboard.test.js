import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clearTestDb,
  createCsrfClient,
  setupTestDb,
  teardownTestDb,
} from "./helpers.js";
import { getLocalWeekBounds } from "../src/utils/dates.js";

describe("Dashboard aggregation and local week logic", () => {
  before(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  after(async () => {
    await teardownTestDb();
  });

  it("calculates local Monday-to-Sunday week bounds accurately across timezones", () => {
    // 2026-12-06T20:00:00Z is Sunday night UTC, which is Monday 2026-12-07 01:30 AM in IST (-330)
    const instant = new Date("2026-12-06T20:00:00.000Z");
    const istBounds = getLocalWeekBounds(-330, instant);
    const utcBounds = getLocalWeekBounds(0, instant);

    // IST week starts Monday 2026-12-07 00:00 IST = 2026-12-06T18:30:00.000Z
    assert.equal(istBounds.weekStart.toISOString(), "2026-12-06T18:30:00.000Z");
    // UTC week starts Monday 2026-11-30 00:00 UTC
    assert.equal(utcBounds.weekStart.toISOString(), "2026-11-30T00:00:00.000Z");
  });

  it("aggregates offers, upcoming interviews, chronological events, and Saved deadlines", async () => {
    const client = await createCsrfClient();
    await client.post("/api/auth/register", {
      name: "Priya",
      email: "priya@example.com",
      password: "password123",
    });

    const futureDateOnly = new Date(Date.now() + 5 * 86400000)
      .toISOString()
      .slice(0, 10);

    // Saved job with upcoming deadline
    await client.post("/api/applications", {
      company: "PhonePe",
      role: "SDE Intern",
      jobType: "Internship",
      status: "Saved",
      deadline: futureDateOnly,
    });

    // Offer job (applied this week)
    const offerApp = await client.post("/api/applications", {
      company: "Cred",
      role: "Backend Engineer",
      jobType: "Full-time",
      status: "Offer",
    });

    // Applied job with 2 upcoming events (interview + follow-up)
    const activeApp = await client.post("/api/applications", {
      company: "Flipkart",
      role: "SDE 1",
      jobType: "Full-time",
      status: "Interview",
      deadline: futureDateOnly, // Should NOT appear in Saved deadlines
    });

    const t1 = new Date(Date.now() + 3600 * 1000).toISOString();
    const t2 = new Date(Date.now() + 7200 * 1000).toISOString();

    await client.post(
      `/api/applications/${activeApp.body.application._id}/events`,
      {
        type: "follow-up",
        title: "Send thank-you email",
        scheduledAt: t2,
      }
    );
    await client.post(
      `/api/applications/${activeApp.body.application._id}/events`,
      {
        type: "interview",
        title: "System Design Round",
        scheduledAt: t1,
      }
    );

    assert.ok(offerApp.body.application._id);

    const dash = await client.get(
      `/api/dashboard?tzOffset=${new Date().getTimezoneOffset()}`
    );
    assert.equal(dash.status, 200);
    assert.equal(dash.body.summary.appliedThisWeek, 2);
    assert.equal(dash.body.summary.upcomingInterviewsCount, 1);
    assert.equal(dash.body.summary.currentOffersCount, 1);

    // Chronological order: t1 before t2
    assert.equal(dash.body.upcomingEvents.length, 2);
    assert.equal(dash.body.upcomingEvents[0].title, "System Design Round");
    assert.equal(dash.body.upcomingEvents[1].title, "Send thank-you email");

    // Only Saved job appears in upcomingDeadlines
    assert.equal(dash.body.upcomingDeadlines.length, 1);
    assert.equal(dash.body.upcomingDeadlines[0].company, "PhonePe");

    // Verify analytics breakdown
    assert.equal(dash.body.analytics.totalApplications, 3);
    assert.equal(dash.body.analytics.activeApplications, 1);
    assert.equal(dash.body.analytics.submittedCount, 2);
    assert.equal(dash.body.analytics.responseRate, 100);
    assert.equal(dash.body.analytics.offerRate, 50);
    assert.equal(dash.body.analytics.jobTypeBreakdown.Internship, 1);
    assert.equal(dash.body.analytics.jobTypeBreakdown["Full-time"], 2);
    assert.equal(dash.body.analytics.weeklyTrend.length, 6);
    assert.equal(dash.body.analytics.weeklyTrend[5].count, 2);
  });
});
