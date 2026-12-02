/**
 * Shared input limits for the API.
 * MAX_QUESTION_LENGTH must match the frontend constant in client/src/components/QuestionInput.tsx
 * and functional requirement FR 3.2.
 */
export const MAX_QUESTION_LENGTH = 200;

/** How long each rate-limit window lasts, in milliseconds (requirement N5.2). */
export const RATE_LIMIT_WINDOW_MS = 60_000;

/** Most requests one client (IP address) may make to the API in each window (requirement N5.2). */
export const RATE_LIMIT_MAX_REQUESTS = 100;
