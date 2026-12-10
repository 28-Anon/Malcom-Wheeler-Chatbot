import { describe, expect, it } from "vitest";
import { loadDialogueContent } from "./dialogueLoader.js";
import { validateGraph } from "./graphValidator.js";
/**
 * Checks the real dialogue files in src/data, not test data.
 * If anyone breaks a dialogue file, intents.json or fallbacks.json, these tests fail.
 */
describe("real dialogue content", () => {
  // ---------------------------------------------------------------
  // Test 1: Everything loads and every link works
  // ---------------------------------------------------------------
  it("loads every file, passes validation, and every link points to a real node", () => {
    // loadDialogueContent throws if any file is invalid or any link is broken
    expect(() => loadDialogueContent()).not.toThrow();
  });

  // ---------------------------------------------------------------
  // Test 2: The nodes the engine relies on exist
  // ---------------------------------------------------------------
  it("includes the opening, the hub, the endings and the fallback lines", () => {
    const { graph, intents, smallTalk, fallbackLines } = loadDialogueContent();

    for (const id of ["intro_start", "intro_hub", "ending_goodbye", "ending_reconciled", "ending_unfinished", "ending_door_closed"]) {
      expect(graph.has(id)).toBe(true);
    }
    expect(intents.length).toBeGreaterThan(0);
    expect(smallTalk.length).toBeGreaterThan(0);
    // Enough fallback lines that the Major doesn't repeat himself straight away, all different and short
    expect(fallbackLines.length).toBeGreaterThanOrEqual(10);
    expect(new Set(fallbackLines).size).toBe(fallbackLines.length);
    for (const line of fallbackLines) expect(line.split(/\s+/).length).toBeLessThanOrEqual(50);
  });

  // ---------------------------------------------------------------
  // Test 3: Every topic has dialogue (requirement 1.9)
  // ---------------------------------------------------------------
  it("1.9: has dialogue for at least five conversation topics", () => {
    const { graph } = loadDialogueContent();
    const topics = new Set<string>([...graph.values()].map((node) => node.topic));

    for (const topic of ["military", "pulps", "founding", "downfall", "legacy"]) {
      expect(topics.has(topic)).toBe(true);
    }
  });

  // ---------------------------------------------------------------
  // Test 4: The whole graph is valid (rules 5 and 6, endings reachable)
  // ---------------------------------------------------------------
  it("has no unreachable nodes, no dead ends, and every node can reach an ending", () => {
    const { graph, intents } = loadDialogueContent();

    // Intent targets count as reachable, the same as when the server loads the content
    // Checking for an empty list means a failure shows exactly which nodes are wrong
    expect(validateGraph(graph, intents.map((intent) => intent.target))).toEqual([]);
  });
});