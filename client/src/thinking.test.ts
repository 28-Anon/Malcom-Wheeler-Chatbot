import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_THINKING_MS, thinkingTime, waitToThink } from "./thinking";

describe("thinking delay (#151)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("adds 50 ms per word", () => {
    expect(thinkingTime("Cavalry, mind you.")).toBe(150);
    expect(thinkingTime("  Two   words  ")).toBe(100);
  });

  it("never waits longer than the cap, however long the reply", () => {
    expect(thinkingTime("word ".repeat(500))).toBe(MAX_THINKING_MS);
  });

  it("waits nothing for an empty reply", () => {
    expect(thinkingTime("")).toBe(0);
  });

  it("counts time already spent waiting for the server", async () => {
    vi.useFakeTimers();
    let done = false;
    void waitToThink(1000, 600).then(() => {
      done = true;
    });

    await vi.advanceTimersByTimeAsync(399);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
  });
});
