import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  clearTestDb,
  createCsrfClient,
  setupTestDb,
  teardownTestDb,
} from "./helpers.js";

describe("Applications, events, status transitions, and ownership", () => {
  before(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  after(async () => {
    await teardownTestDb();
  });

  it("completes the core flow: register -> save Bengaluru internship -> Applied -> assessment -> Interview -> dashboard", async () => {
    const client = await createCsrfClient();

    const reg = await client.post("/api/auth/register", {
      name: "Meera",
      email: "meera@example.com",
      password: "password123",
    });
    assert.equal(reg.status, 201);

    // Save a Bengaluru internship
    const createRes = await client.post("/api/applications", {
      company: "Razorpay",
      role: "Backend Engineer Intern",
      location: "Bengaluru",
      jobType: "Internship",
      jobUrl: "https://razorpay.com/jobs/backend-intern",
      deadline: "2026-12-28",
      notes: "Applied via campus portal",
      jobDescriptionSnapshot:
        "Requirements: Node.js, Express, MongoDB, REST APIs, and unit testing.",
    });
    assert.equal(createRes.status, 201);
    const appId = createRes.body.application._id;
    assert.equal(
      createRes.body.application.jobDescriptionSnapshot,
      "Requirements: Node.js, Express, MongoDB, REST APIs, and unit testing."
    );
    assert.equal(createRes.body.application.status, "Saved");
    assert.equal(createRes.body.application.appliedAt, null);
    assert.equal(createRes.body.application.statusHistory.length, 1);

    // Mark it Applied
    const appliedRes = await client.patch(`/api/applications/${appId}`, {
      status: "Applied",
      previousStatus: "Saved",
    });
    assert.equal(appliedRes.status, 200);
    assert.equal(appliedRes.body.application.status, "Applied");
    assert.ok(appliedRes.body.application.appliedAt);
    const initialAppliedAt = appliedRes.body.application.appliedAt;
    assert.equal(appliedRes.body.application.statusHistory.length, 2);
    assert.equal(
      appliedRes.body.application.statusHistory[1].previousStatus,
      "Saved"
    );
    assert.equal(
      appliedRes.body.application.statusHistory[1].newStatus,
      "Applied"
    );

    // Schedule an assessment in the future
    const assessmentTime = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    const evtRes = await client.post(`/api/applications/${appId}/events`, {
      type: "assessment",
      title: "HackerRank OA",
      scheduledAt: assessmentTime,
      notes: "90 minutes DSA",
    });
    assert.equal(evtRes.status, 201);
    assert.equal(evtRes.body.event.title, "HackerRank OA");

    // Move to Interview (preserving appliedAt)
    const interviewRes = await client.patch(`/api/applications/${appId}`, {
      status: "Interview",
      previousStatus: "Applied",
    });
    assert.equal(interviewRes.status, 200);
    assert.equal(interviewRes.body.application.status, "Interview");
    assert.equal(interviewRes.body.application.appliedAt, initialAppliedAt);
    assert.equal(interviewRes.body.application.statusHistory.length, 3);
    assert.equal(
      interviewRes.body.application.statusHistory[2].previousStatus,
      "Applied"
    );
    assert.equal(
      interviewRes.body.application.statusHistory[2].newStatus,
      "Interview"
    );

    // Verify dashboard reflects appliedThisWeek and upcoming event
    const tzOffset = new Date().getTimezoneOffset();
    const dashRes = await client.get(`/api/dashboard?tzOffset=${tzOffset}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.summary.appliedThisWeek, 1);
    assert.equal(dashRes.body.upcomingEvents.length, 1);
    assert.equal(dashRes.body.upcomingEvents[0].title, "HackerRank OA");
  });

  it("enforces strict ownership: second user receives 404 on read, edit, delete, and event mutations", async () => {
    const userA = await createCsrfClient();
    const userB = await createCsrfClient();

    await userA.post("/api/auth/register", {
      name: "User A",
      email: "usera@example.com",
      password: "password123",
    });
    await userB.post("/api/auth/register", {
      name: "User B",
      email: "userb@example.com",
      password: "password123",
    });

    const created = await userA.post("/api/applications", {
      company: "Swiggy",
      role: "SDE Intern",
      location: "Bengaluru",
      jobType: "Internship",
    });
    const appId = created.body.application._id;

    const evtCreated = await userA.post(`/api/applications/${appId}/events`, {
      type: "interview",
      title: "Tech Round 1",
      scheduledAt: new Date(Date.now() + 86400000).toISOString(),
    });
    const eventId = evtCreated.body.event._id;

    // User B tries to access User A's resources
    assert.equal((await userB.get(`/api/applications/${appId}`)).status, 404);
    assert.equal(
      (await userB.patch(`/api/applications/${appId}`, { company: "Hacked" }))
        .status,
      404
    );
    assert.equal((await userB.del(`/api/applications/${appId}`)).status, 404);
    assert.equal(
      (
        await userB.post(`/api/applications/${appId}/events`, {
          type: "follow-up",
          title: "Unauthorized",
          scheduledAt: new Date(Date.now() + 86400000).toISOString(),
        })
      ).status,
      404
    );
    assert.equal(
      (
        await userB.patch(`/api/applications/${appId}/events/${eventId}`, {
          title: "Hacked Event",
        })
      ).status,
      404
    );
    assert.equal(
      (await userB.del(`/api/applications/${appId}/events/${eventId}`)).status,
      404
    );

    const listB = await userB.get("/api/applications");
    assert.equal(listB.status, 200);
    assert.equal(listB.body.applications.length, 0);
  });

  it("handles status transition concurrency, skipped stages, and unchanged status without duplicate history", async () => {
    const client = await createCsrfClient();
    await client.post("/api/auth/register", {
      name: "Kiran",
      email: "kiran@example.com",
      password: "password123",
    });

    const created = await client.post("/api/applications", {
      company: "Atlassian",
      role: "Software Engineer",
      jobType: "Full-time",
    });
    const appId = created.body.application._id;

    // Unchanged status update does not add a statusHistory entry
    const sameStatus = await client.patch(`/api/applications/${appId}`, {
      status: "Saved",
      notes: "Added referral note",
    });
    assert.equal(sameStatus.status, 200);
    assert.equal(sameStatus.body.application.statusHistory.length, 1);

    // Skipping directly from Saved -> Interview sets appliedAt
    const skipped = await client.patch(`/api/applications/${appId}`, {
      status: "Interview",
      previousStatus: "Saved",
    });
    assert.equal(skipped.status, 200);
    assert.ok(skipped.body.application.appliedAt);
    assert.equal(skipped.body.application.statusHistory.length, 2);

    // Stale previousStatus returns 409 Conflict
    const stale = await client.patch(`/api/applications/${appId}`, {
      status: "Offer",
      previousStatus: "Saved",
    });
    assert.equal(stale.status, 409);

    // Verify statusHistory stayed intact
    const fetched = await client.get(`/api/applications/${appId}`);
    assert.equal(fetched.body.application.status, "Interview");
    assert.equal(fetched.body.application.statusHistory.length, 2);
  });

  it("validates IDs, URLs, dates, enums, and supports search/filters and event edits", async () => {
    const client = await createCsrfClient();
    await client.post("/api/auth/register", {
      name: "Dev",
      email: "dev@example.com",
      password: "password123",
    });

    assert.equal((await client.get("/api/applications/not-an-id")).status, 400);
    assert.equal(
      (
        await client.get(
          `/api/applications/${new mongoose.Types.ObjectId().toString()}`
        )
      ).status,
      404
    );

    const invalidCreate = await client.post("/api/applications", {
      company: "Acme",
      role: "Intern",
      jobUrl: "javascript:alert(1)",
      deadline: "2026-02-30",
      jobType: "Contract",
    });
    assert.equal(invalidCreate.status, 400);
    assert.ok(invalidCreate.body.errors.jobUrl);
    assert.ok(invalidCreate.body.errors.deadline);
    assert.ok(invalidCreate.body.errors.jobType);

    await client.post("/api/applications", {
      company: "Zerodha",
      role: "Frontend Intern",
      location: "Bengaluru",
      jobType: "Internship",
      status: "Saved",
    });
    await client.post("/api/applications", {
      company: "Postman",
      role: "Platform Engineer",
      location: "Remote",
      jobType: "Full-time",
      status: "Applied",
    });

    const filtered = await client.get(
      "/api/applications?search=zerodha&jobType=Internship&location=bengaluru&status=Saved"
    );
    assert.equal(filtered.status, 200);
    assert.equal(filtered.body.applications.length, 1);
    assert.equal(filtered.body.applications[0].company, "Zerodha");

    const zerodhaId = filtered.body.applications[0]._id;

    // Add, edit, complete, and remove an event + correct appliedAt + delete application
    const addedEvt = await client.post(`/api/applications/${zerodhaId}/events`, {
      type: "follow-up",
      title: "Check status",
      scheduledAt: new Date(Date.now() + 3600 * 1000).toISOString(),
    });
    assert.equal(addedEvt.status, 201);
    const evtId = addedEvt.body.event._id;

    const editedEvt = await client.patch(
      `/api/applications/${zerodhaId}/events/${evtId}`,
      {
        title: "Updated follow-up",
        completed: true,
        notes: "Sent email",
      }
    );
    assert.equal(editedEvt.status, 200);
    assert.equal(editedEvt.body.event.title, "Updated follow-up");
    assert.ok(editedEvt.body.event.completedAt);

    const removedEvt = await client.del(
      `/api/applications/${zerodhaId}/events/${evtId}`
    );
    assert.equal(removedEvt.status, 200);
    assert.equal(removedEvt.body.application.events.length, 0);

    // Correct appliedAt and jobDescriptionSnapshot manually
    const customAppliedAt = "2026-12-01T10:00:00.000Z";
    const updatedApp = await client.patch(`/api/applications/${zerodhaId}`, {
      appliedAt: customAppliedAt,
      jobDescriptionSnapshot: "Updated JD: React, TypeScript, Tailwind CSS.",
    });
    assert.equal(updatedApp.status, 200);
    assert.equal(updatedApp.body.application.appliedAt, customAppliedAt);
    assert.equal(
      updatedApp.body.application.jobDescriptionSnapshot,
      "Updated JD: React, TypeScript, Tailwind CSS."
    );

    // Delete application
    const deletedApp = await client.del(`/api/applications/${zerodhaId}`);
    assert.equal(deletedApp.status, 200);
    assert.equal((await client.get(`/api/applications/${zerodhaId}`)).status, 404);
  });
});
