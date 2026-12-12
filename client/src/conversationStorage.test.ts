import { afterEach, describe, expect, it, vi } from "vitest";
import { clearConversation, loadConversation, saveConversation, type SavedConversation } from "./conversationStorage";

/** A saved conversation with the opening line and one exchange. */
const saved: SavedConversation = {
  sessionId: "abc-123",
  messages: [
    { id: "1", speaker: "mwn", text: "Come in, come in." },
    { id: "2", speaker: "user", text: "Were you in the army?" },
    { id: "3", speaker: "mwn", text: "Cavalry, mind you." },
  ],
};

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

/**
 * Tests for keeping the conversation in the browser so it survives a refresh (req 3.5).
 */
describe("conversationStorage", () => {
  it("3.5: loads back exactly what was saved", () => {
    saveConversation(saved);
    expect(loadConversation()).toEqual(saved);
  });

  it("returns null when nothing has been saved", () => {
    expect(loadConversation()).toBeNull();
  });

  it("forgets the conversation when cleared", () => {
    saveConversation(saved);
    clearConversation();
    expect(loadConversation()).toBeNull();
  });

  it.each([
    ["text that isn't JSON", "{not json"],
    ["no session id", JSON.stringify({ messages: saved.messages })],
    ["an empty session id", JSON.stringify({ ...saved, sessionId: "" })],
    ["no messages", JSON.stringify({ ...saved, messages: [] })],
    ["a message from an unknown speaker", JSON.stringify({ ...saved, messages: [{ id: "1", speaker: "joker", text: "Ha!" }] })],
    ["a message without text", JSON.stringify({ ...saved, messages: [{ id: "1", speaker: "mwn" }] })],
  ])("ignores broken saved data: %s", (_case, stored) => {
    localStorage.setItem("majors-desk-conversation", stored);
    expect(loadConversation()).toBeNull();
  });

  it("keeps working when the browser blocks storage", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Blocked", "SecurityError"); });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("Blocked", "SecurityError"); });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new DOMException("Blocked", "SecurityError"); });

    expect(() => saveConversation(saved)).not.toThrow();
    expect(loadConversation()).toBeNull();
    expect(() => clearConversation()).not.toThrow();
  });
});
