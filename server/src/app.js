import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { env } from "./config/env.js";
import { verifyCsrf } from "./middleware/csrf.js";
import { errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.js";
import applicationRoutes from "./routes/applications.js";
import dashboardRoutes from "./routes/dashboard.js";
import resumeRoutes from "./routes/resume.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  if (env.nodeEnv === "production") {
    app.set("trust proxy", 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: env.nodeEnv === "production" ? undefined : false,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Protect all state-changing API requests against CSRF
  app.use("/api", verifyCsrf);

  app.use("/api/auth", authRoutes);
  app.use("/api/applications", applicationRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/resume", resumeRoutes);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API route not found" });
  });

  // Serve built React frontend in production from the same origin
  if (env.nodeEnv === "production") {
    const clientDistPath = path.resolve(__dirname, "../../client/dist");
    if (fs.existsSync(clientDistPath)) {
      app.use(express.static(clientDistPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(clientDistPath, "index.html"));
      });
    }
  }

  app.use(errorHandler);
  return app;
}
