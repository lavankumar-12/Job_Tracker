import mongoose from "mongoose";
import request from "supertest";
import { connectDB } from "../src/config/db.js";
import { createApp } from "../src/app.js";
import { User } from "../src/models/User.js";
import { Application } from "../src/models/Application.js";
import { ResumeAnalysis } from "../src/models/ResumeAnalysis.js";

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI ||
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/job_tracker_test";

export async function setupTestDb() {
  process.env.DISABLE_RATE_LIMIT = "true";
  if (mongoose.connection.readyState === 0) {
    await connectDB(TEST_MONGO_URI);
  }
}

export async function clearTestDb() {
  await Promise.all([
    User.deleteMany({}),
    Application.deleteMany({}),
    ResumeAnalysis.deleteMany({}),
  ]);
}

export async function teardownTestDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

export async function createCsrfClient() {
  const app = createApp();
  const agent = request.agent(app);

  // Obtain initial CSRF cookie
  const csrfRes = await agent.get("/api/auth/csrf");
  let csrfToken = csrfRes.body.csrfToken;

  async function refreshCsrf() {
    const res = await agent.get("/api/auth/csrf");
    csrfToken = res.body.csrfToken;
    return csrfToken;
  }

  return {
    app,
    agent,
    getCsrfToken: () => csrfToken,
    refreshCsrf,
    get: (url) => agent.get(url),
    post: (url, body) =>
      agent.post(url).set("X-CSRF-Token", csrfToken).send(body),
    patch: (url, body) =>
      agent.patch(url).set("X-CSRF-Token", csrfToken).send(body),
    del: (url) => agent.delete(url).set("X-CSRF-Token", csrfToken),
  };
}
