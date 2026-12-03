import { describe, expect, it } from "vitest";
import { buildDialogueGraph } from "./dialogueLoader.js";
import { validateGraph } from "./graphValidator.js";

/** Builds a graph from a list of nodes. */
function makeGraph(nodes: Record<string, unknown>[]) {
  return buildDialogueGraph([{ name: "fixture.json", content: nodes }]);
}

/** A normal line node with the given choices. */
function line(id: string, choices: Record<string, unknown>[]) {
  return { id, topic: "intro", type: "line", text: "A line.", mood: "neutral", choices };
}

/** An ending node. */
function ending(id: string) {
  return { id, topic: "ending", type: "ending", text: "The end.", mood: "neutral", choices: [] };
}

/** A choice leading to the given node, with optional extra fields such as conditions. */
function choice(id: string, next: string, extra: Record<string, unknown> = {}) {
  return { id, text: "Go on.", next, ...extra };
}

/** The ending the engine redirects to, which nothing links to. Included in every test graph. */
const doorClosed = ending("ending_door_closed");

/**
 * Tests for checking the whole dialogue graph (schema.md section 11).
 */
describe("validateGraph", () => {
  // ---------------------------------------------------------------
  // Test 1: A valid graph
  // ---------------------------------------------------------------
  it("finds no problems in a valid graph", () => {
    // ending_door_closed isn't linked from anywhere, but that's allowed: the engine sends users there
    const graph = makeGraph([
      line("intro_start", [choice("a", "middle_01")]),
      line("middle_01", [choice("a", "the_end")]),
      ending("the_end"),
      doorClosed,
    ]);

    expect(validateGraph(graph)).toEqual([]);
  });

  // ---------------------------------------------------------------
  // Test 2: Nodes nobody can reach (rule 5)
  // ---------------------------------------------------------------
  it("rule 5: reports a node that can't be reached from intro_start", () => {
    // orphan_01 links onwards, but nothing links to it, so nobody would ever see it
    const graph = makeGraph([
      line("intro_start", [choice("a", "the_end")]),
      line("orphan_01", [choice("a", "the_end")]),
      ending("the_end"),
      doorClosed,
    ]);

    expect(validateGraph(graph)).toEqual([
      { rule: "Rule 5", nodeId: "orphan_01", message: "can't be reached from intro_start or any intent" },
    ]);
  });

  // ---------------------------------------------------------------
  // Test 2b: Nodes only reached by typing (rule 5)
  // ---------------------------------------------------------------
  it("rule 5: counts a node an intent targets as reachable", () => {
    // greeting_01 has no choice linking to it, but a typed question can jump there
    const graph = makeGraph([
      line("intro_start", [choice("a", "the_end")]),
      line("greeting_01", [choice("a", "the_end")]),
      ending("the_end"),
      doorClosed,
    ]);

    expect(validateGraph(graph, ["greeting_01"])).toEqual([]);
  });

  // ---------------------------------------------------------------
  // Test 3: Nodes where a user could be stuck (rule 6)
  // ---------------------------------------------------------------
  it("rule 6: reports a node where every choice has conditions", () => {
    // At rapport below 60, the only choice is hidden, so the user would see no buttons
    const graph = makeGraph([
      line("intro_start", [choice("a", "the_end", { conditions: { minRapport: 60 } })]),
      ending("the_end"),
      doorClosed,
    ]);

    const problems = validateGraph(graph);

    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ rule: "Rule 6", nodeId: "intro_start" });
  });

  // ---------------------------------------------------------------
  // Test 4: Loops with no way out
  // ---------------------------------------------------------------
  it("reports nodes stuck in a loop that never reaches an ending", () => {
    // loop_a and loop_b only link to each other, so a user who goes in can never finish
    const graph = makeGraph([
      line("intro_start", [choice("a", "loop_a"), choice("b", "the_end")]),
      line("loop_a", [choice("a", "loop_b")]),
      line("loop_b", [choice("a", "loop_a")]),
      ending("the_end"),
      doorClosed,
    ]);

    const stuck = validateGraph(graph).map((problem) => problem.nodeId);

    expect(stuck).toEqual(["loop_a", "loop_b"]);
  });

  // ---------------------------------------------------------------
  // Test 5: Every problem reported at once
  // ---------------------------------------------------------------
  it("reports every problem at once, not just the first", () => {
    // An unreachable node and a stuck loop together
    const graph = makeGraph([
      line("intro_start", [choice("a", "loop_a"), choice("b", "the_end")]),
      line("loop_a", [choice("a", "loop_a")]),
      line("orphan_01", [choice("a", "the_end")]),
      ending("the_end"),
      doorClosed,
    ]);

    const problemNodes = validateGraph(graph).map((problem) => problem.nodeId);

    expect(problemNodes).toContain("orphan_01");
    expect(problemNodes).toContain("loop_a");
  });
});