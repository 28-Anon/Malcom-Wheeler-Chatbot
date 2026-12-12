import { useEffect, useRef } from "react";
import type { ChatMessage } from "../types/dialogue";
import styles from "./Messages.module.css";

interface MessageListProps {
  messages: ChatMessage[];
}

/** True if the user has asked their device for less motion. */
function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Shows the conversation so far, oldest message first.
 * New messages are announced to screen readers as they arrive, and the page
 * scrolls so the newest message stays in view (issue #63).
 * @param messages - Every message from the user and Wheeler-Nicholson, in order.
 */
export function MessageList({ messages }: MessageListProps) {
  const end = useRef<HTMLLIElement>(null);

  // Scroll to the newest message whenever one is added. Smooth unless the user prefers less motion.
  useEffect(() => {
    if (messages.length === 0) return;
    end.current?.scrollIntoView?.({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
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
          className={styles[message.speaker]}
          ref={index === messages.length - 1 ? end : undefined}
          // The Major's newest reply is the focus target after each reply and for the skip link (#205)
          {...(index === messages.length - 1 && message.speaker === "mwn" ? { id: "latest-reply", tabIndex: -1 } : {})}
        >
          <span className={styles.speaker}>
            {message.speaker === "mwn" ? "The Major" : "You"}
          </span>
          <p className={styles.bubble}>{message.text}</p>
        </li>
      ))}
      </ol>
    </div>
  );
}
