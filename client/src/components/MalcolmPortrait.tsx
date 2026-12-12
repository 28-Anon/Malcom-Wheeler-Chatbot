import type { ChatMessage, Mood } from "../types/dialogue";
import { reducedMotion } from "../preferences";

const expressionByMood: Record<Mood, string> = {
  neutral: "vintage-portrait",
  proud: "vintage-portrait",
  warm: "vintage-portrait",
  bitter: "tearful-portrait",
  guarded: "skeptical-portrait",
  amused: "vintage-portrait",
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
  messages?: readonly ChatMessage[];
}

// A proud or amused reply is usually a smile. Save surprise for big reveals.
const highlights = new Set([
  "founding_new_fun", "characters_brainiac", "characters_mxyzptlk", "characters_flash_lantern",
]);
const reflective = new Set([
  "military_childhood", "military_school", "military_postings", "military_france",
  "military_siberia", "military_family", "military_shooting", "legacy_advice",
  "downfall_afterwards", "founding_siegel_shuster", "founding_first_pages",
  "pulps_own_adventures", "pulps_deadlines", "characters_riddler",
  "characters_who_would_win", "characters_teams", "characters_fortress",
  "characters_old_magazines", "characters_superman_world",
]);
const wry = new Set([
  "legacy_death", "founding_risk", "pulps_rejections", "pulps_pay",
  "characters_clark_kent", "characters_kryptonite", "characters_bizarro",
  "characters_penguin", "characters_luthor", "characters_catwoman",
]);

function reaction(mood: Mood, nodeId = "", last?: string): string {
  if (mood === "angry" || mood === "bitter") return expressionByMood[mood];
  if (nodeId === "characters_batman_origin") return "tearful-portrait";
  if (reflective.has(nodeId)) return "expressive-pondering";
  if (mood === "guarded" || wry.has(nodeId)) return "skeptical-portrait";

  if (highlights.has(nodeId)) {
    return last === "excited-portrait" ? "vintage-portrait" : "excited-portrait";
  }
  if (mood === "amused" && last === "vintage-portrait") return "skeptical-portrait";
  return expressionByMood[mood] ?? expressionByMood.neutral;
}

// Derive the last expression from completed turns so a re-render or tab
// switch never counts as another reply. The final message is the current turn.
function previousExpression(messages: readonly ChatMessage[] = []) {
  let last: string | undefined;
  for (const message of messages.slice(0, messages.findLastIndex(message => message.speaker === "mwn"))) {
    if (message.speaker !== "mwn" || !message.mood) continue;
    last = scenes[message.nodeId ?? ""]?.image ?? reaction(message.mood, message.nodeId, last);
  }
  return last;
}

export function MalcolmPortrait(props: PortraitProps) {
  const { mood, thinking, nodeId } = props;
  const scene = nodeId ? scenes[nodeId] : undefined;
  const expression = scene?.image ?? (thinking && !props.messages?.length ? "expressive-pondering" : reaction(mood, nodeId, previousExpression(props.messages)));
  const still = new URL(`../../../docs/design/animations/${expression}.webp`, import.meta.url).href;
  const animation = new URL(`../../../docs/design/animations/${expression}.gif`, import.meta.url).href;

  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
      <img
        className="malcolm-portrait"
        src={reducedMotion() ? still : animation}
        width={192}
        height={192}
        alt={scene?.alt ?? `Malcolm Wheeler-Nicholson, ${thinking ? "thinking" : mood}`}
      />
    </picture>
  );
}
