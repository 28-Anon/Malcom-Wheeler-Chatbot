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

const scenes: Record<string, { image: string; alt: string }> = {
  military_born: { image: "greeneville-place-date", alt: "Greeneville, Tennessee, January 7, 1890" },
  legacy_death_told: { image: "new-york-city-place-date", alt: "New York City, September 21, 1965" },
};

for (const id of ["characters_batman", "characters_robin", "characters_batman_villains"]) {
  scenes[id] = { image: "batman-blink", alt: "Batman under the Bat-Signal" };
}

interface PortraitProps {
  mood: Mood;
  thinking?: boolean;
  nodeId?: string;
}

export function MalcolmPortrait({ mood, thinking = false, nodeId }: PortraitProps) {
  const scene = nodeId && !thinking ? scenes[nodeId] : undefined;
  const expression = scene?.image ?? (thinking ? "expressive-pondering" : expressionByMood[mood] ?? expressionByMood.neutral);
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
        alt={scene?.alt ?? `Malcolm Wheeler-Nicholson, ${thinking ? "thinking" : mood}`}
      />
    </picture>
  );
}
