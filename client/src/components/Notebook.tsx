import { useEffect, useRef, useState } from "react";
import type { ChatMessage, TopicId } from "../types/dialogue";
import { STORY_TOPICS, TOPIC_NAMES } from "../topics";
import { downloadTranscript } from "../transcript";
import { comicArtwork } from "./comicArtwork";
import "./Notebook.css";

interface NotebookProps {
  messages: ChatMessage[];
  topics: TopicId[];
  large: boolean;
  /** A message index keeps the same place when the reader changes formats or returns from chat. */
  bookmark: number;
  onBookmark: (index: number) => void;
  returnLabel: string;
  onReturn: () => void;
}

// Open with the Major's introduction and one exchange. Subsequent pages fit two pairs.
function pageStarts(count: number, comic: boolean) {
  const starts: number[] = [];
  if (comic && count) starts.push(0);
  for (let i = comic ? 3 : 0; i < count; i += comic ? 4 : 10) starts.push(i);
  return starts;
}

// Keep a pair on one row only when both captions are short enough to share it.
function panelWidth(page: ChatMessage[], index: number) {
  const rowStart = page.length % 2;
  if (index < rowStart) return "wide";
  const left = index - (index - rowStart) % 2;
  if (page[left].text.length > 160 || page[left + 1].text.length > 160) return "wide";
  const widerPanel = left === 2 ? left : left + 1;
  return index === widerPanel ? "medium" : "small";
}

export function Notebook({ messages, topics, large, bookmark, onBookmark, returnLabel, onReturn }: NotebookProps) {
  const [comic, setComic] = useState(true);
  const starts = pageStarts(messages.length, comic);
  const page = starts.findLastIndex(start => start <= bookmark);
  const start = starts[page] ?? 0;
  const visible = messages.slice(start, starts[page + 1]);
  const artwork = comic ? comicArtwork(messages.slice(0, start + visible.length)) : [];
  const pageTop = useRef<HTMLDivElement>(null);
  function turnTo(next: number) {
    if (next < 0 || next >= starts.length) return;
    onBookmark(starts[next]);
    pageTop.current?.scrollIntoView?.({ block: "start", behavior: "instant" });
  }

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
      {messages.length === 0 ? <p className="empty-book">Your conversation will appear here when the interview begins.</p> :
        <div ref={pageTop}>
          <nav className="book-pager" aria-label={comic ? "Comic pages" : "Transcript pages"}>
            <button aria-disabled={page === 0} onClick={() => turnTo(page - 1)}>Previous</button>
            <span role="status" aria-atomic="true">Page {page + 1} of {starts.length}</span>
            <button aria-disabled={page === starts.length - 1} onClick={() => turnTo(page + 1)}>Next</button>
          </nav>
          <ol start={start + 1} className={comic ? "comic-panels" : "book-transcript"} data-large={large}>
            {visible.map((message, index) => (
              <li key={message.id} className={comic ? panelWidth(visible, index) : undefined}
                data-eyes={artwork[start + index]?.eyes || undefined}>
                <div className="byline">
                  <span aria-hidden="true">{String(start + index + 1).padStart(2, "0")}　</span>
                  {message.speaker === "user" ? "You" : "The Major"}
                  {!comic && message.mood && <span>　Mood · {message.mood}</span>}
                </div>
                {comic && (
                  <img className="comic-shot" alt="" src={artwork[start + index].src} />
                )}
                <p>{message.text}</p>
              </li>
            ))}
          </ol>
        </div>}
      {explored.length > 0 && <p className="book-topics">
        <strong>Topics explored</strong> {explored.map(topic => TOPIC_NAMES[topic]).join(" · ")}
      </p>}
      <div className="book-actions">
        <button onClick={onReturn}><span aria-hidden="true">←　</span>{returnLabel}</button>
        {messages.length > 0 && <button onClick={() => downloadTranscript(messages, topics)}>Download transcript (.txt)</button>}
        <button onClick={() => setComic(!comic)}>{comic ? "Read transcript" : "Read your comic"}</button>
      </div>
      <footer className="desk-footer">The Major’s Desk　/　Notebook　/　Illustrated flashback</footer>
    </section>
  );
}
