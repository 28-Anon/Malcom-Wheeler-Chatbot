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
      {portrait && <div className={`${styles.portrait} conversation-art`}>{portrait}</div>}
      <div className={`${styles.chat} conversation-scroll`} role="region" aria-label="Chat messages" tabIndex={0}>
        <div className={styles.contact}>
          <Heading>Malcolm Wheeler-Nicholson</Heading>
          <span>Dramatised chat</span>
        </div>
        {tracker}
        <MessageList messages={messages} />
        {status}
        {suggestedReplies}
        {questionInput}
      </div>
    </main>
  );
}
