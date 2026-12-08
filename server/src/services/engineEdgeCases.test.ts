import { describe, expect, it } from "vitest";
import { buildDialogueGraph } from "./dialogueLoader.js";
import {
  DOOR_CLOSED_BELOW,
  DOOR_CLOSED_NODE_ID,
  DialogueError,
  chooseOption,
  startSession,
  toClientView,
  visibleChoices,
  type SessionState,
} from "./dialogueEngine.js";

/**
 * Edge cases for the dialogue engine (issue #58): rapport boundaries, locked choices and nodes,
 * flags that hide choices, and which topics count as explored.
 */
const graph = buildDialogueGraph([
  {
    name: "edge-cases.json",
    content: [
      {
        id: "intro_start",
        topic: "intro",
        type: "line",
        text: "Hello.",
        mood: "neutral",
        choices: [
          { id: "army", text: "The Army?", next: "military_01" },
          { id: "rude", text: "Rude.", next: "military_01", effects: { rapport: -25 } },
          { id: "locked_node", text: "Secret.", next: "military_secret" },
          { id: "insult", text: "Insult.", next: "military_01", effects: { setFlags: ["insulted"] } },
          { id: "leave", text: "Goodbye.", next: "the_end" },
        ],
      },
      {
        id: "military_01",
        topic: "military",
        type: "line",
        text: "The Cavalry.",
        mood: "proud",
        choices: [
          { id: "praise", text: "Impressive.", next: "military_01", effects: { rapport: 10 } },
          { id: "secret", text: "Tell me more.", next: "military_secret", conditions: { minRapport: 60 } },
          { id: "friendly", text: "Friendly chat.", next: "intro_start", conditions: { blockedByFlags: ["insulted"] } },
          { id: "back", text: "Back.", next: "intro_start" },
          { id: "snub", text: "Snub.", next: "intro_start", effects: { rapport: -1 } },
        ],
      },
      {
        id: "military_secret",
        topic: "military",
        type: "line",
        text: "The full story.",
        mood: "guarded",
        conditions: { minRapport: 60 },
        choices: [{ id: "back", text: "Back.", next: "intro_start" }],
      },
      { id: "the_end", topic: "ending", type: "ending", text: "Good day.", mood: "warm", choices: [] },
      { id: DOOR_CLOSED_NODE_ID, topic: "ending", type: "ending", text: "We're finished.", mood: "angry", choices: [] },
    ],
  },
]);

/** Runs something that should throw a DialogueError and returns its error code. */
function errorCode(action: () => unknown): string | undefined {
  try {
    action();
  } catch (error) {
    return error instanceof DialogueError ? error.code : "not a DialogueError";
  }
  return undefined;
}

/** Ids of the choices the user can currently see. */
function choiceIds(state: SessionState): string[] {
  return visibleChoices(graph, state).map((choice) => choice.id);
}

/** A fresh session (rapport 50) at the opening node. */
function newSession(): SessionState {
  return startSession(graph, "edge-session");
}

describe("dialogue engine edge cases (#58)", () => {
  // ---------------------------------------------------------------
  // Test 1: The door stays open at exactly the limit (requirement 1.8)
  // ---------------------------------------------------------------
  it(`1.8: keeps talking at exactly rapport ${DOOR_CLOSED_BELOW}`, () => {
    const state = chooseOption(graph, newSession(), "rude");
    expect(state.rapport).toBe(DOOR_CLOSED_BELOW);
    expect(state.currentNodeId).toBe("military_01");
    expect(state.ended).toBe(false);
  });

  // ---------------------------------------------------------------
  // Test 2: The door closes just below the limit (requirement 1.8)
  // ---------------------------------------------------------------
  it(`1.8: closes the door at rapport ${DOOR_CLOSED_BELOW - 1}, even though the choice leads elsewhere`, () => {
    const atLimit = chooseOption(graph, newSession(), "rude");
    const state = chooseOption(graph, atLimit, "snub");
    expect(state.rapport).toBe(DOOR_CLOSED_BELOW - 1);
    expect(state.currentNodeId).toBe(DOOR_CLOSED_NODE_ID);
    expect(state.ended).toBe(true);
  });

  // ---------------------------------------------------------------
  // Test 3: Locked choices appear at the rapport minimum (requirement 1.6)
  // ---------------------------------------------------------------
  it("1.6: shows a locked choice only once rapport reaches its minimum", () => {
    let state = chooseOption(graph, newSession(), "army");
    expect(choiceIds(state)).not.toContain("secret");

    state = chooseOption(graph, state, "praise"); // 60
    expect(state.rapport).toBe(60);
    expect(choiceIds(state)).toContain("secret");
    expect(chooseOption(graph, state, "secret").currentNodeId).toBe("military_secret");
  });

  // ---------------------------------------------------------------
  // Test 4: Blocking flags hide choices (requirement 1.6)
  // ---------------------------------------------------------------
  it("1.6: hides a choice once a blocking flag is set", () => {
    const friendly = chooseOption(graph, newSession(), "army");
    expect(choiceIds(friendly)).toContain("friendly");

    const insulted = chooseOption(graph, newSession(), "insult");
    expect(insulted.flags).toContain("insulted");
    expect(choiceIds(insulted)).not.toContain("friendly");
    expect(errorCode(() => chooseOption(graph, insulted, "friendly"))).toBe("INVALID_CHOICE");
  });

  // ---------------------------------------------------------------
  // Test 5: Locked nodes can't be entered through a visible choice (requirement 1.6)
  // ---------------------------------------------------------------
  it("1.6: refuses a visible choice that leads to a node the user hasn't unlocked", () => {
    expect(errorCode(() => chooseOption(graph, newSession(), "locked_node"))).toBe("CONDITIONS_NOT_MET");
  });

  // ---------------------------------------------------------------
  // Test 6: Intro and ending aren't counted as topics (requirement 3.2)
  // ---------------------------------------------------------------
  it("3.2: doesn't count intro or ending nodes as topics explored", () => {
    const start = newSession();
    expect(start.topicsVisited).toEqual([]);

    const military = chooseOption(graph, start, "army");
    expect(military.topicsVisited).toEqual(["military"]);

    const ended = chooseOption(graph, chooseOption(graph, military, "back"), "leave");
    expect(ended.ended).toBe(true);
    expect(ended.topicsVisited).toEqual(["military"]);
  });

  // ---------------------------------------------------------------
  // Test 7: Topics are only counted once
  // ---------------------------------------------------------------
  it("counts a topic only once, however many times it's visited", () => {
    let state = chooseOption(graph, newSession(), "army");
    state = chooseOption(graph, state, "praise");
    state = chooseOption(graph, state, "praise");
    expect(state.topicsVisited).toEqual(["military"]);
  });

  // ---------------------------------------------------------------
  // Test 8: A missing node gives a clear error
  // ---------------------------------------------------------------
  it("gives UNKNOWN_NODE if the session points at a node that doesn't exist", () => {
    const broken = { ...newSession(), currentNodeId: "missing_node" };
    expect(errorCode(() => visibleChoices(graph, broken))).toBe("UNKNOWN_NODE");
    expect(errorCode(() => chooseOption(graph, broken, "army"))).toBe("UNKNOWN_NODE");
  });
});

  // ---------------------------------------------------------------
  // Test 9: Rapport only counts once per choice (#145)
  // ---------------------------------------------------------------
  it("only gives a choice's rapport the first time it's picked", () => {
    let state = chooseOption(graph, newSession(), "army"); // 50
    state = chooseOption(graph, state, "praise"); // 60
    state = chooseOption(graph, state, "praise"); // still 60: already picked
    expect(state.rapport).toBe(60);
    expect(state.choicesTaken).toContain("military_01:praise");
  });

  // ---------------------------------------------------------------
  // Test 10: Rude choices only count once too
  // ---------------------------------------------------------------
  it("only takes a rude choice's rapport the first time too", () => {
    let state = chooseOption(graph, newSession(), "army");
    state = chooseOption(graph, state, "snub"); // 49
    state = chooseOption(graph, state, "army");
    state = chooseOption(graph, state, "snub"); // still 49
    expect(state.rapport).toBe(49);
  });

  // ---------------------------------------------------------------
  // Test 11: Asked choices are marked for the frontend
  // ---------------------------------------------------------------
  it("marks a choice as asked once it has been picked", () => {
    let state = chooseOption(graph, newSession(), "army");
    const praiseBefore = toClientView(graph, state).choices.find((choice) => choice.id === "praise");
    expect(praiseBefore?.asked).toBe(false);

    state = chooseOption(graph, state, "praise");
    const praiseAfter = toClientView(graph, state).choices.find((choice) => choice.id === "praise");
    expect(praiseAfter?.asked).toBe(true);
  });