import type { DialogueResponse } from "../types/dialogue";
import { ApiError } from "./errors";

export { ApiError } from "./errors";

/*
 * API functions the frontend uses to talk to the Express server.
 * Requests go to /api, which Vite forwards to the server on port 3000 during development (see vite.config.ts).
 */

/** The current conversation's id, set when a conversation starts and sent with every request after that. */
let sessionId: string | null = null;

/**
 * Sends a request to the server and returns the response body.
 * @param method - GET to read, POST to send data.
 * @param path - The path after /api, e.g. "/sessions".
 * @param body - The data to send as JSON (POST only).
 * @returns The parsed response.
 * @throws ApiError with the server's error message if the request fails.
 */
async function request<T>(method: "GET" | "POST", path: string, body: unknown = {}): Promise<T> {
  const response = await fetch(`/api${path}`, method === "GET" ? { method } : {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    // Our server sends { error: "..." } for every failure. A response without one didn't come from our server
    // (for example, the dev proxy couldn't reach it), so it's treated as "could not reach the server".
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    if (!data.error) throw new ApiError(response.status, `Request failed with status ${response.status}`, false);
    throw new ApiError(response.status, data.error);
  }

  return (await response.json()) as T;
}

/** The current session id, or an error if no conversation has been started. */
function currentSessionId(): string {
  if (!sessionId) throw new ApiError(0, "No conversation has been started.");
  return encodeURIComponent(sessionId);
}

/** The current conversation's id, or null if none has started. ChatWindow saves it so the conversation survives a refresh. */
export function getSessionId(): string | null {
  return sessionId;
}

/**
 * Carries on a conversation the server still has, e.g. after the page is refreshed (req 3.5).
 * Reading it doesn't change anything on the server, so it can't move the conversation on.
 * @param id - The session id saved from earlier.
 * @returns The conversation's current line, choices and state.
 * @throws ApiError with status 404 if the server no longer has the conversation.
 */
export async function resumeConversation(id: string): Promise<DialogueResponse> {
  const data = await request<DialogueResponse & { sessionId: string }>("GET", `/sessions/${encodeURIComponent(id)}`);
  sessionId = data.sessionId;
  return data;
}

/** Starts a new conversation and returns the opening line. */
export async function startConversation(): Promise<DialogueResponse> {
  const data = await request<DialogueResponse & { sessionId: string }>("POST", "/sessions");
  sessionId = data.sessionId;
  return data;
}

/**
 * Sends the user's chosen reply and returns what Wheeler-Nicholson says next.
 * @param choiceId - The id of the choice the user picked.
 */
export async function sendChoice(choiceId: string): Promise<DialogueResponse> {
  return request<DialogueResponse>("POST", `/sessions/${currentSessionId()}/choice`, { choiceId });
}

/**
 * Sends a typed question and returns Wheeler-Nicholson's reply.
 * @param question - The user's question, already trimmed and length-checked.
 */
export async function sendQuestion(question: string): Promise<DialogueResponse> {
  return request<DialogueResponse>("POST", `/sessions/${currentSessionId()}/message`, { text: question });
}