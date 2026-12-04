import type { ReactNode } from "react";
import type { ChatMessage } from "../types/dialogue";
import { MessageList } from "./MessageList";
import styles from "./Messages.module.css";

interface MessagesLayoutProps {
  messages: ChatMessage[];
  status?: ReactNode;
  suggestedReplies?: ReactNode;
  questionInput?: ReactNode;
}

/** ChatWindow owns the conversation, loading/error state and control callbacks. */
export function MessagesLayout({
  messages,
  status,
  suggestedReplies,
  questionInput,
}: MessagesLayoutProps) {
  return (
    <main className={styles.page}>
      <header>
        <div className={styles.masthead}>
          <span><b aria-hidden="true">W</b> The Major’s Desk</span>
          <span className={styles.mode}>Messages</span>
        </div>
        <p className={styles.dateline}>New York &nbsp; / &nbsp; 1964</p>
        <p className={styles.headline}>At the publisher’s desk</p>
        <div className={styles.contact}>
          <h1>Malcolm Wheeler-Nicholson</h1>
          <span>Dramatised chat</span>
        </div>
      </header>

      <MessageList messages={messages} />
      {status}
      {suggestedReplies}
      {questionInput}
    </main>
  );
}
