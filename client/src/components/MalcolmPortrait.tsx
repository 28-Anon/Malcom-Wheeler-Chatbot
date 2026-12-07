import type { Mood } from "../types/dialogue";

const expressionByMood: Record<Mood, string> = {
  neutral: "vintage-portrait",
  proud: "excited-portrait",
  warm: "vintage-portrait",
  bitter: "tearful-portrait",
  guarded: "skeptical-portrait",
  amused: "excited-portrait",
  angry: "angry-clench",
};

export function MalcolmPortrait({ mood, thinking = false }: { mood: Mood; thinking?: boolean }) {
  const expression = thinking ? "expressive-pondering" : expressionByMood[mood];
  const still = new URL(`../../../docs/design/animations/${expression}.webp`, import.meta.url).href;
  const animation = new URL(`../../../docs/design/animations/${expression}.gif`, import.meta.url).href;

  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
      <img
        className="malcolm-portrait"
        src={animation}
        width={192}
        height={192}
        alt={`Malcolm Wheeler-Nicholson, ${thinking ? "thinking" : mood}`}
      />
    </picture>
  );
}
