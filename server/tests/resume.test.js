import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clearTestDb,
  createCsrfClient,
  setupTestDb,
  teardownTestDb,
} from "./helpers.js";

const SAMPLE_RESUME_TEXT = `
Ananya Sharma
ananya.sharma@example.com | +91 9876543210 | linkedin.com/in/ananya | github.com/ananya

SUMMARY
Computer Science undergraduate experienced in building full-stack React and Node.js applications.

EDUCATION
B.Tech in Computer Science, 2022 - 2026

TECHNICAL SKILLS
JavaScript, React, Node.js, Express, MongoDB, Git, Tailwind CSS, SQL

PROJECTS
Job Application Tracker
- Built REST API with Express and MongoDB serving 200+ test records.
- Reduced query latency by 35% using compound indexes.
- Designed responsive React dashboard with Tailwind CSS.

EXPERIENCE
Software Engineering Intern, Jan 2025 - Jun 2025
- Implemented JWT authentication and automated 15+ integration tests.
`;

describe("Resume ATS Analyzer", () => {
  before(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  after(async () => {
    await teardownTestDb();
  });

  it("requires authentication", async () => {
    const client = await createCsrfClient();
    const res = await client.post("/api/resume/analyze", {
      resumeText: SAMPLE_RESUME_TEXT,
    });
    assert.equal(res.status, 401);
  });

  it("scores pasted resume text against a target job description", async () => {
    const client = await createCsrfClient();
    await client.post("/api/auth/register", {
      name: "Ananya",
      email: "ananya@example.com",
      password: "password123",
    });

    const res = await client.post("/api/resume/analyze", {
      resumeText: SAMPLE_RESUME_TEXT,
      targetRole: "Backend Engineer Intern",
      jobDescription:
        "Looking for React, Node.js, MongoDB, Express, and Docker experience.",
    });

    assert.equal(res.status, 200);
    assert.ok(res.body.analysis.score >= 70);
    assert.equal(res.body.analysis.keywordAnalysis.mode, "job-targeted");
    assert.ok(
      res.body.analysis.keywordAnalysis.matchedKeywords.includes("node.js")
    );
    assert.ok(
      res.body.analysis.keywordAnalysis.missingKeywords.includes("docker")
    );
    assert.equal(res.body.analysis.contactChecks.hasEmail, true);
    assert.equal(res.body.analysis.contactChecks.hasLinkedIn, true);
  });

  it("accepts uploaded .txt and .pdf files and rejects unsupported extensions", async () => {
    const client = await createCsrfClient();
    await client.post("/api/auth/register", {
      name: "Riya",
      email: "riya@example.com",
      password: "password123",
    });

    // TXT upload
    const txtRes = await client.agent
      .post("/api/resume/analyze")
      .set("X-CSRF-Token", client.getCsrfToken())
      .field("targetRole", "Frontend Intern")
      .attach("resume", Buffer.from(SAMPLE_RESUME_TEXT, "utf8"), "resume.txt");

    assert.equal(txtRes.status, 200);
    assert.equal(txtRes.body.fileName, "resume.txt");
    assert.ok(txtRes.body.analysis.score >= 70);

    // Minimal valid PDF upload
    const pdfBuffer = Buffer.from(
      "%PDF-1.4\n1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n" +
        "2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n" +
        "3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>endobj\n" +
        "4 0 obj<< /Length 96 >>stream\nBT /F1 12 Tf 72 720 Td (Ananya Sharma ananya@example.com React Node.js MongoDB Skills Education Projects) Tj ET\nendstream\nendobj\n" +
        "5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj\n" +
        "xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000386 00000 n \n" +
        "trailer<< /Size 6 /Root 1 0 R >>\nstartxref\n456\n%%EOF"
    );

    const pdfRes = await client.agent
      .post("/api/resume/analyze")
      .set("X-CSRF-Token", client.getCsrfToken())
      .attach("resume", pdfBuffer, "resume.pdf");

    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.body.fileName, "resume.pdf");
    assert.ok(
      pdfRes.body.analysis.keywordAnalysis.detectedSkills.includes("react")
    );

    // Unsupported extension rejected
    const badFileRes = await client.agent
      .post("/api/resume/analyze")
      .set("X-CSRF-Token", client.getCsrfToken())
      .attach("resume", Buffer.from("not a resume"), "photo.png");

    assert.equal(badFileRes.status, 400);
    assert.match(badFileRes.body.error, /unsupported file format/i);
  });

  it("saves uploaded resume history, enforces user ownership, and allows deletion", async () => {
    const userA = await createCsrfClient();
    const userB = await createCsrfClient();

    await userA.post("/api/auth/register", {
      name: "User A",
      email: "resumea@example.com",
      password: "password123",
    });
    await userB.post("/api/auth/register", {
      name: "User B",
      email: "resumeb@example.com",
      password: "password123",
    });

    const uploadRes = await userA.agent
      .post("/api/resume/analyze")
      .set("X-CSRF-Token", userA.getCsrfToken())
      .field("targetRole", "SDE Intern")
      .attach("resume", Buffer.from(SAMPLE_RESUME_TEXT, "utf8"), "ananya_v1.txt");

    assert.equal(uploadRes.status, 200);
    assert.ok(uploadRes.body.id);
    const historyId = uploadRes.body.id;

    // User A sees it in history and on dashboard
    const histA = await userA.get("/api/resume/history");
    assert.equal(histA.status, 200);
    assert.equal(histA.body.history.length, 1);
    assert.equal(histA.body.history[0].fileName, "ananya_v1.txt");
    assert.equal(histA.body.history[0].targetRole, "SDE Intern");
    assert.equal(histA.body.history[0].fileData, undefined);

    // Owner can view/download stored file; second user gets 404
    const fileA = await userA.get(`/api/resume/history/${historyId}/file`);
    assert.equal(fileA.status, 200);
    assert.match(fileA.text, /Ananya Sharma/);
    assert.equal(
      (await userB.get(`/api/resume/history/${historyId}/file`)).status,
      404
    );

    const dashA = await userA.get("/api/dashboard");
    assert.equal(dashA.status, 200);
    assert.equal(dashA.body.recentResumeAnalyses.length, 1);
    assert.equal(dashA.body.recentResumeAnalyses[0].fileName, "ananya_v1.txt");

    // User B does not see User A's history and gets 404 deleting it
    const histB = await userB.get("/api/resume/history");
    assert.equal(histB.status, 200);
    assert.equal(histB.body.history.length, 0);
    assert.equal(
      (await userB.del(`/api/resume/history/${historyId}`)).status,
      404
    );

    // Invalid ID returns 400
    assert.equal((await userA.del("/api/resume/history/bad-id")).status, 400);

    // User A can delete their own history entry
    const delA = await userA.del(`/api/resume/history/${historyId}`);
    assert.equal(delA.status, 200);

    const histAAfter = await userA.get("/api/resume/history");
    assert.equal(histAAfter.body.history.length, 0);
  });
});
