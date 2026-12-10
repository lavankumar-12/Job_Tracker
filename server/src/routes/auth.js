import express from "express";
import bcrypt from "bcrypt";
import { User } from "../models/User.js";
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from "../middleware/auth.js";
import { ensureCsrfCookie } from "../middleware/csrf.js";
import { createAuthRateLimiter } from "../middleware/rateLimit.js";
import { isValidEmail, normalizeEmail } from "../utils/validators.js";

const router = express.Router();
const authRateLimiter = createAuthRateLimiter();

router.get("/csrf", (req, res) => {
  const csrfToken = ensureCsrfCookie(req, res);
  res.json({ csrfToken });
});

router.post("/register", authRateLimiter, async (req, res, next) => {
  try {
    const rawName = req.body?.name;
    const rawEmail = req.body?.email;
    const rawPassword = req.body?.password;

    const errors = {};
    const name = typeof rawName === "string" ? rawName.trim() : "";
    const email = normalizeEmail(rawEmail);
    const password = typeof rawPassword === "string" ? rawPassword : "";

    if (!name) {
      errors.name = "Name is required";
    } else if (name.length > 100) {
      errors.name = "Name must be 100 characters or fewer";
    }

    if (!email) {
      errors.email = "Email is required";
    } else if (!isValidEmail(email)) {
      errors.email = "Enter a valid email address";
    }

    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: "Validation failed", errors });
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({
        error: "An account with this email already exists",
        errors: { email: "An account with this email already exists" },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    ensureCsrfCookie(req, res);

    return res.status(201).json({ user: user.toJSON() });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        error: "An account with this email already exists",
        errors: { email: "An account with this email already exists" },
      });
    }
    return next(err);
  }
});

router.post("/login", authRateLimiter, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password =
      typeof req.body?.password === "string" ? req.body.password : "";

    const errors = {};
    if (!email) {
      errors.email = "Email is required";
    } else if (!isValidEmail(email)) {
      errors.email = "Enter a valid email address";
    }

    if (!password) {
      errors.password = "Password is required";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: "Validation failed", errors });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    ensureCsrfCookie(req, res);

    return res.json({ user: user.toJSON() });
  } catch (err) {
    return next(err);
  }
});

router.post("/logout", (req, res) => {
  clearAuthCookie(res);
  ensureCsrfCookie(req, res);
  return res.json({ message: "Signed out" });
});

router.get(
  "/me",
  (req, res, next) => {
    ensureCsrfCookie(req, res);
    next();
  },
  requireAuth,
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        clearAuthCookie(res);
        return res.status(401).json({ error: "Session user no longer exists" });
      }
      return res.json({ user: user.toJSON() });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
