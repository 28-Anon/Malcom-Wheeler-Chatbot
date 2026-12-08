import { useEffect, useRef, useState } from "react";
import type { ChatMessage, DialogueResponse } from "../types/dialogue";
import { sendChoice, sendQuestion, startConversation } from "../api/client";
import { ChoiceButtons } from "./ChoiceButtons";
import { EndingScreen } from "./EndingScreen";
import { MalcolmPortrait } from "./MalcolmPortrait";
import { MessageList } from "./MessageList";
import { QuestionInput } from "./QuestionInput";

import flashbackArt from "../assets/publisher-flashback.jpg";
import titleArt from "../assets/publishers-desk.webp";
import "./Interview.css";

/** Creates a chat message with a unique id. */
function createMessage(speaker: ChatMessage["speaker"], text: string): ChatMessage {
  return { id: crypto.randomUUID(), speaker, text };
}

/**
 * Main conversation screen. Holds the conversation state, sends the user's
 * choices and questions to the API, and shows the replies, history and ending.
 */
export function ChatWindow() {
  const [mode, setMode] = useState<"Interview" | "Messages">("Interview");
  const [ask, setAsk] = useState(false);
  const [scheme, setScheme] = useState<"light" | "dark">(() =>
    window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const [fontSize, setFontSize] = useState(1);
  const editor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ask) editor.current?.querySelector("input")?.focus();
  }, [ask]);
  const [current, setCurrent] = useState<DialogueResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /** Starts a fresh conversation and shows the opening line. */
  async function begin() {
    setAsk(false);
    setLoading(true);
    setError(null);
    try {
      const response = await startConversation();
      setCurrent(response);
      setMessages([createMessage("mwn", response.node.text)]);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  /**
   * Adds the user's message to the history, sends the request, and shows the reply.
   * @param userText - What the user said, shown in the history.
   * @param request - The API call to make.
   */
  async function respond(userText: string, request: () => Promise<DialogueResponse>) {
    setLoading(true);
    setError(null);
    setMessages((previous) => [...previous, createMessage("user", userText)]);
    try {
      const response = await request();
      setCurrent(response);
      setMessages((previous) => [...previous, createMessage("mwn", response.node.text)]);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

    useEffect(() => {
    let cancelled = false;

    startConversation()
      .then((response) => {
        if (cancelled) return;
        setCurrent(response);
        setMessages([createMessage("mwn", response.node.text)]);
      })
      .catch(() => {
        if (!cancelled) setError("Could not reach the server. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (current?.state.ended) {
    return <EndingScreen ending={current.node} state={current.state} onRestart={() => void begin()} />;
  }

  const portrait = <MalcolmPortrait nodeId={current?.transientReply ? undefined : current?.node.id}
    mood={current?.node.mood ?? "neutral"} thinking={loading} />;
  const flashback = !loading && !current?.transientReply &&
    ["founding_01", "founding_what_started"].includes(current?.node.id ?? "");
  const mood = current?.node.mood ?? "neutral";
  const moodLabel = mood.charAt(0).toUpperCase() + mood.slice(1);
  const choices = current && <ChoiceButtons choices={current.choices} disabled={loading}
    legend={mode === "Interview" ? "What will you ask next?" : "Choose a reply"}
    onChoose={(id) => {
      const choice = current.choices.find((item) => item.id === id);
      if (choice) void respond(choice.text, () => sendChoice(id));
    }} />;
  const question = <QuestionInput disabled={loading}
    onSubmit={(text) => void respond(text, () => sendQuestion(text))} />;
  const status = <>
    {loading && <p role="status">Wheeler-Nicholson is thinking…</p>}
    {error && <div role="alert">{error} {!current && <button onClick={() => void begin()}>Try again</button>}</div>}
  </>;

  return (
    <main className="interview-shell" style={{colorScheme: scheme, fontSize: `${fontSize}em`}}>
      <header>
        <div className="desk-bar">
          <span className="desk-brand"><b aria-hidden="true">W</b> The Major’s Desk</span>
          <div className="desk-tools">
            <button aria-label="Dark mode" aria-pressed={scheme === "dark"}
              onClick={() => setScheme(scheme === "light" ? "dark" : "light")}>☾</button>
            <button aria-label="Decrease text size" disabled={fontSize <= 1} onClick={() => setFontSize(fontSize - .25)}>A−</button>
            <button aria-label="Increase text size" disabled={fontSize >= 1.75} onClick={() => setFontSize(fontSize + .25)}>A+</button>
          </div>
        </div>
        <div className="desk-edition">
          <div className="desk-title"><p>NEW YORK　/　1964</p><img src={titleArt} alt="At the Publisher’s Desk" /></div>
          <nav aria-label="Conversation view">{(["Interview", "Messages"] as const).map(view =>
            <button key={view} aria-pressed={mode === view} onClick={() => setMode(view)}>{view}</button>)}</nav>
        </div>
      </header>
      {mode === "Interview" ? <section className="interview-grid">
        <figure>{flashback ? <>
          <img src={flashbackArt} alt="Illustration of the publisher at his desk" />
          <figcaption>FLASHBACK　/　1935</figcaption>
        </> : portrait}</figure>
        <div className="interview-copy">
          <h1>Malcolm Wheeler-Nicholson</h1>
          <p className="desk-mood">☺ Mood · {moodLabel}</p>
          <div aria-live="polite">{current && <blockquote>{current.node.text}</blockquote>}</div>
          {status}{choices}
          {current && <>
            <button className="ask-own" aria-expanded={ask} onClick={() => setAsk(!ask)}>Ask your own question</button>
            {ask && <div ref={editor}>{question}</div>}
            <button className="end-interview" disabled={loading}
              onClick={() => void respond("End conversation", () => sendQuestion("goodbye"))}>End conversation</button>
          </>}
        </div>
      </section> : <section>
        <h1>Malcolm Wheeler-Nicholson</h1><p className="desk-mood">Mood · {moodLabel}</p>
        {portrait}<MessageList messages={messages} />{status}{choices}{current && question}
      </section>}
      <footer className="desk-footer">THE MAJOR’S DESK　/　{mode.toUpperCase()}</footer>
    </main>
  );
}
