import type { Mood } from "./types/dialogue";

export const names = {
  warm: "Warm", proud: "Proud", guarded: "Guarded", neutral: "Neutral",
  bitter: "Bitter", angry: "Angry", amused: "Amused",
} satisfies Record<Mood, string>;

export function safeMood(value?: Mood): Mood {
  return value && Object.hasOwn(names, value) ? value : "neutral";
}
