import { useEffect, useId, useRef } from "react";
import type { ChatMessage } from "../types/dialogue";
import styles from "./Messages.module.css";
import { MoodLabel } from "./MoodLabel";
import { safeMood } from "../mood";
import { reducedMotion } from "../preferences";

interface MessageListProps {
  messages: ChatMessage[];
}

/**
 * Shows the conversation so far, oldest message first.
 * New messages are announced to screen readers as they arrive, and the page
 * scrolls so the newest message stays in view (issue #63).
 * @param messages - Every message from the user and Wheeler-Nicholson, in order.
 */
export function MessageList({ messages }: MessageListProps) {
  const end = useRef<HTMLLIElement>(null);
  const replyTextId = useId();

  // Scroll to the newest message whenever one is added. Smooth unless the user prefers less motion.
  useEffect(() => {
    if (messages.length === 0) return;
    end.current?.scrollIntoView?.({
      behavior: reducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  }, [messages.length]);

  return (
    // role="log" goes on a wrapper: on the <ol> itself it would hide the list from screen readers (#96)
    // aria-live is off because focus moves to the newest reply instead, so it is read out once (#205)
    <div role="log" aria-label="Conversation" aria-live="off">
      <ol className={styles.log}>
      {messages.map((message, index) => (
        <li
          key={message.id}
          data-mood={message.speaker === "mwn" ? safeMood(message.mood) : undefined}
          className={styles[message.speaker]}
          ref={index === messages.length - 1 ? end : undefined}
        >
          <span className={styles.speaker}>
            {message.speaker === "mwn" ? "The Major" : "You"}
          </span>
          {message.speaker === "mwn" && <MoodLabel mood={message.mood} />}
          {/* Focus the words, not the list item. VoiceOver otherwise announces the list position (#213). */}
          {index === messages.length - 1 && message.speaker === "mwn" ? (
            <div id="latest-reply" tabIndex={-1} role="group" aria-labelledby={replyTextId}>
              <p id={replyTextId} className={styles.bubble}>{message.text}</p>
            </div>
          ) : <p className={styles.bubble}>{message.text}</p>}
        </li>
      ))}
      </ol>
    </div>
  );
}
