/** Extra time per word of Malcolm's reply, so longer answers take a little longer (issue #151). */
export const MS_PER_WORD = 50;
/** Longest wait before a reply appears, so users never wait long enough to lose interest. */
export const MAX_THINKING_MS = 2000;

/**
 * How long Malcolm should appear to think before a reply is shown.
 * @param text - The reply he is about to say.
 * @returns Milliseconds to wait: 50 per word, capped at 2 seconds.
 */
export function thinkingTime(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(words * MS_PER_WORD, MAX_THINKING_MS);
}

/**
 * Waits for the given time. Time already spent waiting for the server counts towards it.
 * @param ms - Total time Malcolm should appear to think.
 * @param alreadyWaited - Milliseconds already spent waiting for the server.
 */
export function waitToThink(ms: number, alreadyWaited = 0): Promise<void> {
  const remaining = Math.max(0, ms - alreadyWaited);
  return new Promise((resolve) => setTimeout(resolve, remaining));
}
