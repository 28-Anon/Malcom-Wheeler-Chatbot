import { useState } from "react";
import type { TopicId } from "../types/dialogue";
import { STORY_TOPICS, TOPIC_NAMES } from "../topics";
import "./TopicsTracker.css";

interface TopicsTrackerProps {
  /** Topics the user has visited so far, from state.topicsVisited. */
  visited: TopicId[];
}

/**
 * Shows which parts of Malcolm's story the user has discovered so far (req 3.2, issue #66).
 * Topics not yet visited are listed as "Undiscovered" so the user knows there is more to find.
 * @param visited - Topics the user has visited so far.
 */
export function TopicsTracker({ visited }: TopicsTrackerProps) {
  const [expanded, setExpanded] = useState(false);
  const found = STORY_TOPICS.filter((topic) => visited.includes(topic));

  return (
    <section className="topics-tracker" aria-labelledby="topics-tracker-heading">
      <div className="topics-summary">
        <h2 id="topics-tracker-heading">
          Topics discovered <span>{found.length} of {STORY_TOPICS.length}</span>
        </h2>
        <button type="button" aria-labelledby="topics-tracker-heading" aria-expanded={expanded}
          aria-controls="topics-list" onClick={() => setExpanded(!expanded)}>
          <span aria-hidden="true">{expanded ? "−" : "+"}</span>
        </button>
      </div>
      <ul id="topics-list" data-expanded={expanded} tabIndex={0} aria-labelledby="topics-tracker-heading">
        {STORY_TOPICS.map((topic) => {
          const isFound = visited.includes(topic);
          return (
            <li key={topic} className={isFound ? "found" : undefined}>
              <span aria-hidden="true">{isFound ? "✓" : "?"}</span>{" "}
              {isFound ? TOPIC_NAMES[topic] : "Undiscovered"}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
