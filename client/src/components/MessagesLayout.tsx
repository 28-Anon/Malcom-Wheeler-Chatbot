import type { ReactNode, Ref } from "react";
import type { ChatMessage } from "../types/dialogue";
import { MessageList } from "./MessageList";
import styles from "./Messages.module.css";

interface MessagesLayoutProps {
  ref?: Ref<HTMLElement>;
  messages: ChatMessage[];
  navigation?: ReactNode;
  tracker?: ReactNode;
  portrait?: ReactNode;
  status?: ReactNode;
  suggestedReplies?: ReactNode;
  questionInput?: ReactNode;
}

/** ChatWindow owns the conversation, loading/error state and control callbacks. */
export function MessagesLayout({
  ref,
  messages,
  navigation,
  tracker,
  portrait,
  status,
  suggestedReplies,
  questionInput,
}: MessagesLayoutProps) {
  const Heading = navigation ? "h2" : "h1";
  return (
    <main ref={ref} className={`${styles.page} conversation-frame`}>
      {navigation}
      {(portrait || tracker) && (
        <div className={`${styles.portrait} conversation-rail`}>
          {portrait && <div className="conversation-art">{portrait}</div>}
          {tracker}
        </div>
      )}
      <div className={`${styles.chat} conversation-scroll`} role="region" aria-label="Chat messages" tabIndex={0}>
        <Heading className={styles.contact}>Malcolm Wheeler-Nicholson</Heading>
        <MessageList messages={messages} />
        {status}
        {suggestedReplies}
        {questionInput}
      </div>
    </main>
  );
}
