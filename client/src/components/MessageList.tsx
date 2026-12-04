import type { ChatMessage } from "../types/dialogue";
import styles from "./Messages.module.css";

interface MessageListProps {
  messages: ChatMessage[];
}

/**
 * Shows the conversation so far, oldest message first.
 * New messages are announced to screen readers as they arrive.
 * @param messages - Every message from the user and Wheeler-Nicholson, in order.
 */
export function MessageList({ messages }: MessageListProps) {
  return (
    <ol className={styles.log} role="log" aria-label="Conversation" aria-live="polite">
      {messages.map((message) => (
        <li key={message.id} className={styles[message.speaker]}>
          <span className={styles.speaker}>
            {message.speaker === "mwn" ? "Wheeler-Nicholson" : "You"}
          </span>
          <p className={styles.bubble}>{message.text}</p>
        </li>
      ))}
    </ol>
  );
}
