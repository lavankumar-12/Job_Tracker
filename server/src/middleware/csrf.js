import crypto from "node:crypto";
import { env } from "../config/env.js";

export const CSRF_COOKIE_NAME = "csrfToken";
export const CSRF_HEADER_NAME = "x-csrf-token";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function ensureCsrfCookie(req, res) {
  let token = req.cookies?.[CSRF_COOKIE_NAME];
  if (typeof token !== "string" || token.length < 32) {
    token = crypto.randomBytes(32).toString("hex");
  }

  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Readable by same-origin client JS for double-submit header
    sameSite: "lax",
    secure: env.cookieSecure,
    path: "/",
  });

  return token;
}

export function verifyCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    cookieToken.length === 0 ||
    headerToken.length === 0
  ) {
    return res.status(403).json({ error: "Missing CSRF token" });
  }

  const cookieBuf = Buffer.from(cookieToken);
  const headerBuf = Buffer.from(headerToken);

  if (
    cookieBuf.length !== headerBuf.length ||
    !crypto.timingSafeEqual(cookieBuf, headerBuf)
  ) {
    return res.status(403).json({ error: "Invalid CSRF token" });
  }

  return next();
}
