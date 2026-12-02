import { rateLimit } from "express-rate-limit";
import type { RequestHandler } from "express";
import { RATE_LIMIT_MAX_REQUESTS, RATE_LIMIT_WINDOW_MS } from "../config/limits.js";

/** Settings for the rate limiter. Both are optional so tests can use small numbers. */
export interface RateLimiterOptions {
  /** Length of each window in milliseconds. */
  windowMs?: number;
  /** Most requests allowed per client in each window. */
  limit?: number;
}

/**
 * Creates middleware that limits how many requests each client (by IP address) can make,
 * protecting the server from abuse and accidental request floods (requirement N5.2).
 * Requests over the limit get a 429 response with a JSON error, matching the rest of the API,
 * and standard RateLimit headers tell the client when it can try again.
 *
 * @param options - Window length and request limit. Defaults to the values in config/limits.ts.
 * @returns Express middleware.
 */
export function createRateLimiter({
  windowMs = RATE_LIMIT_WINDOW_MS,
  limit = RATE_LIMIT_MAX_REQUESTS,
}: RateLimiterOptions = {}): RequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ error: "Too many requests. Please wait a moment and try again." });
    },
  });
}
