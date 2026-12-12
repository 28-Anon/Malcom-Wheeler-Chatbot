import { useEffect, useRef, useState } from "react";
import unfinished from "../assets/unfinished-business.png";
import animation from "../assets/final-edition.gif";
import still from "../assets/final-edition.png";
import "./EndingScreen.css";
import type { ReactNode } from "react";
import type { ChatMessage, ClientState, NodeView } from "../types/dialogue";
import { TOPIC_NAMES } from "../topics";
import { reducedMotion } from "../preferences";

interface EndingScreenProps {
  onReadComic?: React.MouseEventHandler<HTMLButtonElement>;
  masthead?: ReactNode;
  messages?: ChatMessage[];
  ending: NodeView;
  state: ClientState;
  onRestart: () => void;
}

const titles: Record<string, string> = {
  ending_reconciled: "Reconciled",
  ending_almost: "Almost there",
  ending_unfinished: "Unfinished business",
  ending_curt: "A short farewell",
  ending_door_closed: "Door closed",
};

export function EndingScreen({ onReadComic, masthead, ending, state, messages = [], onRestart }: EndingScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [paused, setPaused] = useState(false);
  const transcript = useRef<HTMLHeadingElement>(null);
  const title = titles[ending.id] ?? "The interview is over";
  const illustrated = ending.id === "ending_unfinished";
  const last = messages.at(-1);
  const history = last?.speaker === "mwn" && last.text === ending.text ? messages.slice(0, -1) : messages;
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest("section")?.scrollIntoView?.();
  }, []);

  return (
    <>
    {history.length > 0 && (
      <section className="comic-history" aria-labelledby="history-title">
        <h2 id="history-title" ref={transcript} tabIndex={-1}>Your conversation</h2>
        {/* role="log" sits on a wrapper so the list keeps its list role for screen readers (#96) */}
        <div role="log" aria-label="Conversation">
          <ol>
            {history.map(message => (
              <li key={message.id}>
                <strong>{message.speaker === "user" ? "You" : "The Major"}</strong>
                <p>{message.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <button className="restart-interview" onClick={() => heading.current?.focus()}>Back to the ending</button>
      </section>
    )}
    <section className="final-edition" aria-labelledby="ending-title">
      <header>{masthead}</header>
      <div className="edition-rule"><span>Final edition</span><span>New York　/　1964</span></div>
      <h1 id="ending-title" ref={heading} tabIndex={-1}
        className={illustrated ? "ending-art" : undefined} aria-label={illustrated ? title : undefined}>
        {illustrated ? <img src={unfinished} width="1344" height="756" alt="" /> : title}
      </h1>
      <div className="final-grid">
        <figure>
          <picture>
            <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
            <img width="768" height="768" src={paused || reducedMotion() ? still : animation}
              alt="Malcolm reading a newspaper beside the window" />
          </picture>
          <figcaption>The end</figcaption>
          <button className="motion-toggle" onClick={() => setPaused(!paused)}>
            {paused ? "Play animation" : "Pause animation"}
          </button>
        </figure>
        <div className="final-copy">
          <h2>The Major　/　Last words</h2>
          <blockquote>{ending.text}</blockquote>
          <h2>Topics you explored</h2>
          {state.topicsVisited.length ? (
            <ul>{state.topicsVisited.map(topic => <li key={topic}>{TOPIC_NAMES[topic]}</li>)}</ul>
          ) : <p>You did not explore any topics this time.</p>}
          {history.length > 0 && (
            <button className="read-comic" onClick={onReadComic ?? (() => transcript.current?.focus())}>
              Read your comic <span aria-hidden="true">→</span>
            </button>
          )}
          <button className="restart-interview" onClick={onRestart}>
            <span aria-hidden="true">↻ </span>Start a new interview
          </button>
        </div>
      </div>
      <footer className="desk-footer">THE MAJOR’S DESK　/　END OF INTERVIEW</footer>
    </section>
    </>
  );
}
