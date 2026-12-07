import type {Intent , Mood, SmallTalkGroup } from "../validation/dialogueSchema.js";
import { DialogueError, conditionsMet, enterNode, type SessionState } from "./dialogueEngine.js";
import type { DialogueGraph } from "./dialogueLoader.js";

/** What he says back when a typed message doesn't move the conversation on. */
export interface Reply {
  text: string;
  mood: Mood;
}

/** The result of a typed message: the new state, and his reply if the user stays where they are. */
export interface QuestionResult {
  state: SessionState;
  reply: Reply | null;
}

/**
 * Prepares text for matching (schema.md section 9, rule 1): lower case, apostrophes removed,
 * other punctuation turned into spaces, and spaces tidied.
 * So "That's" becomes "thats", and "Court-Martial" becomes "court martial".
 * @param text - The user's question.
 * @returns The cleaned-up text.
 */
export function normaliseText(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Counts how many keywords appear in the text as whole words (schema.md section 9, rule 2).
 * Whole words only, so "war" does not match "warm" and "owe" does not match "however".
 * @param keywords - The keywords to look for.
 * @param normalisedText - The user's message, already passed through normaliseText.
 * @returns The number of keywords found.
 */
export function countKeywords(keywords: string[], normalisedText: string): number {
  // Spaces at both ends mean a keyword only matches when it sits between word boundaries
  const padded = ` ${normalisedText} `;
  return keywords.filter((keyword) => padded.includes(` ${keyword} `)).length;
}

/** Counts how many of an intent's keywords appear in the text. */
export function scoreIntent(intent: Intent, normalisedText: string): number {
  return countKeywords(intent.keywords, normalisedText);
}

/**
 * Finds the best intent for a typed question (schema.md section 9, rule 3).
 * Intents are skipped if their own conditions, or their target node's conditions, aren't met.
 * Ties go to the intent that comes first in intents.json.
 * @param graph - All dialogue nodes.
 * @param intents - The intents from intents.json, in file order.
 * @param state - The current session state.
 * @param question - The user's question as typed.
 * @returns The best matching intent, or null if nothing scores above zero.
 */
export function matchIntent(
  graph: DialogueGraph,
  intents: Intent[],
  state: SessionState,
  question: string,
): Intent | null {
  const text = normaliseText(question);
  let best: Intent | null = null;
  let bestScore = 0;

  for (const intent of intents) {
    const target = graph.get(intent.target);
    if (!target) continue;

    // Conditions are checked before scoring, so a warm/cold pair with the same keywords
    // always resolves to whichever one the user's rapport allows
    if (!conditionsMet(intent.conditions, state) || !conditionsMet(target.conditions, state)) continue;

    const score = scoreIntent(intent, text);
    // Only a strictly higher score replaces the current best, so ties go to the earlier intent
    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }

  return best;
}

/**
 * Finds the small talk group that best matches a message, such as "cool" or "thanks".
 * Ties go to the group that comes first in smalltalk.json.
 * @param groups - The groups from smalltalk.json, in file order.
 * @param message - The user's message as typed.
 * @returns The best matching group, or null if nothing scores above zero.
 */
export function matchSmallTalk(groups: SmallTalkGroup[], message: string): SmallTalkGroup | null {
  const text = normaliseText(message);
  let best: SmallTalkGroup | null = null;
  let bestScore = 0;

  for (const group of groups) {
    const score = countKeywords(group.keywords, text);
    if (score > bestScore) {
      best = group;
      bestScore = score;
    }
  }

  return best;
}

/** Picks one line at random. */
function pickLine(lines: string[], random: () => number): string {
  return lines[Math.floor(random() * lines.length)] ?? lines[0] ?? "";
}

/**
 * Answers a typed message (schema.md section 9). Checks, in order:
 * 1. Intents: moves to the matching node.
 * 2. Small talk: he replies, and the user stays on the same node with the same choices.
 * 3. Otherwise: a fallback line, and the user stays where they are.
 * Typed messages never change rapport.
 * @param graph - All dialogue nodes.
 * @param intents - The intents from intents.json, in file order.
 * @param smallTalk - The groups from smalltalk.json, in file order.
 * @param fallbackLines - The in-character lines from fallbacks.json.
 * @param state - The current session state.
 * @param message - The user's message as typed.
 * @param random - Returns a number from 0 up to 1, used to pick a line. Can be replaced in tests.
 * @returns The new state, and his reply if the user stays on the same node.
 * @throws DialogueError if the conversation has already ended.
 */
export function answerQuestion(
  graph: DialogueGraph,
  intents: Intent[],
  smallTalk: SmallTalkGroup[],
  fallbackLines: string[],
  state: SessionState,
  message: string,
  random: () => number = Math.random,
): QuestionResult {
  if (state.ended) {
    throw new DialogueError("SESSION_ENDED", "This conversation has already ended.");
  }

  const intent = matchIntent(graph, intents, state, message);
  if (intent) {
    return { state: enterNode(graph, state, intent.target), reply: null };
  }

  const group = matchSmallTalk(smallTalk, message);
  if (group) {
    return { state, reply: { text: pickLine(group.lines, random), mood: group.mood } };
  }

  return { state, reply: { text: pickLine(fallbackLines, random), mood: "neutral" } };
}