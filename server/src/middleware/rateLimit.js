import rateLimit from "express-rate-limit";

export function createAuthRateLimiter(options = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? 15 * 60 * 1000, // 15 minutes
    max: options.max ?? 20,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.DISABLE_RATE_LIMIT === "true",
    message: {
      error: "Too many authentication attempts. Please try again later.",
    },
  });
}
