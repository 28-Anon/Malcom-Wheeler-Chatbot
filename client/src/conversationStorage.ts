import type { ChatMessage } from "./types/dialogue";

/*
 * Keeps the current conversation in the browser's localStorage, so it can carry on after the page is refreshed (req 3.5).
 * Only the session id and the message history are kept. Rapport, topics and choices always come from the server,
 * so editing localStorage can't change how the conversation goes.
 */

/** The localStorage key the conversation is saved under. */
const STORAGE_KEY = "majors-desk-conversation";

/** What is saved in the browser between visits. */
export interface SavedConversation {
  /** The server's id for the conversation, used to ask the server for its current state. */
  sessionId: string;
  /** The messages shown in the history so far. */
  messages: ChatMessage[];
}

/** Checks that a value loaded from storage looks like one chat message. */
function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Record<string, unknown>;
  return typeof message.id === "string"
    && (message.speaker === "mwn" || message.speaker === "user")
    && typeof message.text === "string";
}

/**
 * Saves the conversation so it survives a page refresh.
 * If storage is blocked or full, nothing is saved: the conversation still works, it just won't survive a refresh.
 * @param conversation - The session id and the messages shown so far.
 */
export function saveConversation(conversation: SavedConversation): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversation));
  } catch {
    // Storage is blocked (e.g. some private browsing modes) or full
  }
}

/**
 * Loads the saved conversation, if there is one.
 * @returns The saved conversation, or null if nothing is saved, storage is blocked, or the saved data is broken.
 */
export function loadConversation(): SavedConversation | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;

    const data: unknown = JSON.parse(saved);
    if (typeof data !== "object" || data === null) return null;
    const { sessionId, messages } = data as Record<string, unknown>;

    // Anything that doesn't look right is ignored, and a new conversation is started instead
    if (typeof sessionId !== "string" || sessionId === "") return null;
    if (!Array.isArray(messages) || messages.length === 0 || !messages.every(isChatMessage)) return null;
    return { sessionId, messages };
  } catch {
    // Storage is blocked, or the saved text isn't valid JSON
    return null;
  }
}

/** Removes the saved conversation, e.g. when it ends or the user starts a new one. */
export function clearConversation(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked, so there is nothing to remove
  }
}