import { useEffect, useRef, useState } from "react";
import type { ChatMessage, TopicId } from "../types/dialogue";
import { STORY_TOPICS, TOPIC_NAMES } from "../topics";
import { downloadTranscript } from "../transcript";
import reporter from "../../../docs/design/illustrated-frontend/reporter.jpg";
import editor from "../../../docs/design/illustrated-frontend/editor.jpg";
import press from "../../../docs/design/illustrated-frontend/press.jpg";
import news from "../../../docs/design/illustrated-frontend/news.jpg";
import "./Notebook.css";

interface NotebookProps {
  messages: ChatMessage[];
  topics: TopicId[];
  large: boolean;
  returnLabel: string;
  onReturn: () => void;
}

// Match each exchange to the reply it received, never to a later topic.
function artwork(message: ChatMessage, next?: ChatMessage) {
  const question = message.speaker === "user";
  const topic = (question ? next : message)?.nodeId?.split("_")[0];
  if (topic === "founding" || topic === "pulps" || topic === "downfall") {
    return question ? press : editor;
  }
  if (topic === "legacy") return question ? reporter : news;
  return question ? reporter : editor;
}

export function Notebook({ messages, topics, large, returnLabel, onReturn }: NotebookProps) {
  const [comic, setComic] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    title.current?.closest("main")?.scrollIntoView?.();
  }, [comic]);

  const explored = topics.filter(topic => STORY_TOPICS.includes(topic));
  return (
    <section className="notebook" aria-label="Your notebook">
      <nav aria-label="Notebook view">
        <strong>Your notebook　/　Issue 01</strong>
        <div>
          <button aria-pressed={comic} onClick={() => setComic(true)}>Comic</button>
          <button aria-pressed={!comic} onClick={() => setComic(false)}>Transcript</button>
        </div>
      </nav>
      <header>
        <div><strong>The Sunday Strip</strong>A story from your chat</div>
        <h1 ref={title} tabIndex={-1}>The Daily Dispatch</h1>
        <div><strong>New York　/　1935</strong>Illustrated flashback</div>
      </header>
      <div className="book-heading">
        <h2>{comic ? "The first issue" : "Transcript"}</h2>
        <span>From your interview with Malcolm Wheeler-Nicholson</span>
      </div>
      {explored.length > 0 && <p className="book-topics">
        <strong>Topics explored</strong> {explored.map(topic => TOPIC_NAMES[topic]).join(" · ")}
      </p>}
      {messages.length === 0 ? <p className="empty-book">Your conversation will appear here when the interview begins.</p> :
        <ol className={comic ? "comic-panels" : "book-transcript"} data-large={large}>
          {messages.map((message, index) => (
            <li key={message.id}>
              <div className="byline">
                <span aria-hidden="true">{String(index + 1).padStart(2, "0")}　</span>
                {message.speaker === "user" ? "You" : "The Major"}
                {!comic && message.mood && <span>　Mood · {message.mood}</span>}
              </div>
              {comic && <img loading="lazy" alt="" src={artwork(message, messages[index + 1])} />}
              <p>{message.text}</p>
            </li>
          ))}
        </ol>}
      <div className="book-actions">
        <button onClick={onReturn}><span aria-hidden="true">←　</span>{returnLabel}</button>
        {messages.length > 0 && <button onClick={() => downloadTranscript(messages, topics)}>Download transcript (.txt)</button>}
        <button onClick={() => setComic(!comic)}>{comic ? "Read transcript" : "Read your comic"}</button>
      </div>
      <footer className="desk-footer">The Major’s Desk　/　Notebook　/　Illustrated flashback</footer>
    </section>
  );
}
