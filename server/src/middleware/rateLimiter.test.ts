import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { RATE_LIMIT_MAX_REQUESTS } from "../config/limits.js";
import { createRateLimiter } from "./rateLimiter.js";

/** Minimal app with a tiny limit, so tests don't need to send 100 requests. */
function createTestApp(limit: number) {
  const app = express();
  app.use(createRateLimiter({ limit, windowMs: 60_000 }));
  app.get("/test", (_req, res) => {
    res.json({ ok: true });
  });
  return app;
}

describe("N5.2 rate limiting", () => {
  it("allows requests up to the limit", async () => {
    const app = createTestApp(3);
    for (let i = 0; i < 3; i++) {
      const res = await request(app).get("/test");
      expect(res.status).toBe(200);
    }
  });

  it("rejects the request after the limit with 429 and a JSON error", async () => {
    const app = createTestApp(3);
    for (let i = 0; i < 3; i++) await request(app).get("/test");

    const res = await request(app).get("/test");
    expect(res.status).toBe(429);
    expect(res.body.error).toMatch(/too many requests/i);
  });

  it("sends standard RateLimit headers so the client knows the limit", async () => {
    const res = await request(createTestApp(3)).get("/test");
    expect(res.headers["ratelimit-policy"]).toBeDefined();
    expect(res.headers["ratelimit"]).toBeDefined();
  });

  it("uses 100 requests per minute by default", () => {
    expect(RATE_LIMIT_MAX_REQUESTS).toBe(100);
  });

  it("is applied to the real API routes", async () => {
    const app = createApp(undefined, undefined, createRateLimiter({ limit: 2 }));
    await request(app).get("/api/health");
    await request(app).get("/api/health");

    const res = await request(app).get("/api/health");
    expect(res.status).toBe(429);
  });
});
