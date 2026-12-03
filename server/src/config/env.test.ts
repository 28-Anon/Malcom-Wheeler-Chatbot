import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";

describe("CORS origin from environment (#72)", () => {
  it("allows the configured origin", async () => {
    const res = await request(createApp()).post("/api/sessions").set("Origin", "http://localhost:5173");
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });
});