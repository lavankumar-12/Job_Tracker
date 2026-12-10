import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clearTestDb,
  createCsrfClient,
  setupTestDb,
  teardownTestDb,
} from "./helpers.js";

describe("Authentication and CSRF", () => {
  before(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  after(async () => {
    await teardownTestDb();
  });

  it("registers a user with normalized email, sets HttpOnly cookie, and hides passwordHash", async () => {
    const client = await createCsrfClient();

    const res = await client.post("/api/auth/register", {
      name: "Ananya Sharma",
      email: "  Ananya@Example.COM ",
      password: "password123",
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, "ananya@example.com");
    assert.equal(res.body.user.name, "Ananya Sharma");
    assert.equal(res.body.user.passwordHash, undefined);

    const setCookieHeader = res.headers["set-cookie"] || [];
    assert.ok(
      setCookieHeader.some((c) => c.startsWith("token=") && c.includes("HttpOnly"))
    );

    const meRes = await client.get("/api/auth/me");
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, "ananya@example.com");
  });

  it("rejects duplicate email registration with 409 and field-level error", async () => {
    const client = await createCsrfClient();

    await client.post("/api/auth/register", {
      name: "User One",
      email: "dup@example.com",
      password: "password123",
    });

    const dupRes = await client.post("/api/auth/register", {
      name: "User Two",
      email: "DUP@example.com",
      password: "password123",
    });

    assert.equal(dupRes.status, 409);
    assert.ok(dupRes.body.errors.email);
  });

  it("supports login, logout, and rejects invalid credentials", async () => {
    const client = await createCsrfClient();

    await client.post("/api/auth/register", {
      name: "Rohan",
      email: "rohan@example.com",
      password: "secret123",
    });

    await client.post("/api/auth/logout");

    const unauthMe = await client.get("/api/auth/me");
    assert.equal(unauthMe.status, 401);

    const badLogin = await client.post("/api/auth/login", {
      email: "rohan@example.com",
      password: "wrongpassword",
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await client.post("/api/auth/login", {
      email: "rohan@example.com",
      password: "secret123",
    });
    assert.equal(goodLogin.status, 200);
    assert.equal(goodLogin.body.user.email, "rohan@example.com");
  });

  it("blocks state-changing requests missing CSRF token", async () => {
    const client = await createCsrfClient();

    const res = await client.agent.post("/api/auth/register").send({
      name: "No Csrf",
      email: "nocsrf@example.com",
      password: "password123",
    });

    assert.equal(res.status, 403);
    assert.match(res.body.error, /csrf/i);
  });
});
