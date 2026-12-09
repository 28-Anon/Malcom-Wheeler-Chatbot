import type { TopicId } from "./types/dialogue";

/** Readable names for each topic, shown in the topics tracker and the ending summary. */
export const TOPIC_NAMES: Record<TopicId, string> = {
  intro: "Introduction",
  military: "Army career",
  pulps: "Pulp writing",
  founding: "Founding National Allied",
  downfall: "Losing the company",
  legacy: "Legacy",
  ending: "Ending",
};

/** The story topics the user can discover, in story order. Intro and ending don't count. */
export const STORY_TOPICS: TopicId[] = ["military", "pulps", "founding", "downfall", "legacy"];
