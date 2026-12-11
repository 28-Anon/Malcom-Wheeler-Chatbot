import type { ReactNode, Ref } from "react";
import type { ChatMessage } from "../types/dialogue";
import { MessageList } from "./MessageList";
import styles from "./Messages.module.css";

interface MessagesLayoutProps {
  ref?: Ref<HTMLElement>;
  messages: ChatMessage[];
  onInterview?: () => void;
  notebook?: ReactNode;
  portrait?: ReactNode;
  status?: ReactNode;
  suggestedReplies?: ReactNode;
  questionInput?: ReactNode;
}

/** ChatWindow owns the conversation, loading/error state and control callbacks. */
export function MessagesLayout({
  ref,
  messages,
  notebook,
  portrait,
  status,
  onInterview,
  suggestedReplies,
  questionInput,
}: MessagesLayoutProps) {
  return (
    <main ref={ref} className={styles.page}>
      <div className={styles.masthead}>
        <b aria-hidden="true">W</b> The Major’s Desk {notebook}
      </div>
      <header className={styles.edition}>
        <div>
          <p className={styles.dateline}>New York &nbsp; / &nbsp; 1964</p>
          <p className={styles.headline}>At the Publisher’s Desk</p>
        </div>
        <nav aria-label="Conversation view">
          {onInterview && <button type="button" onClick={onInterview}>Interview</button>}
          <span className={styles.mode} aria-current="page">Messages</span>
        </nav>
      </header>

      {portrait && <div className={styles.portrait}>{portrait}</div>}
      <div className={styles.chat}>
        <div className={styles.contact}>
          <h1>Malcolm Wheeler-Nicholson</h1>
          <span>Dramatised chat</span>
        </div>
        <MessageList messages={messages} />
        {status}
        {suggestedReplies}
        {questionInput}
      </div>
    </main>
  );
}
