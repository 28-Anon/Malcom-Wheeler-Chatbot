import { ProfileMenu } from "./ProfileMenu";
import { useEffect, useRef, useState } from "react";
import type { ChatMessage, DialogueResponse } from "../types/dialogue";
import { getSessionId, resumeConversation, sendChoice, sendQuestion, startConversation } from "../api/client";
import { clearConversation, loadConversation, saveConversation } from "../conversationStorage";
import { thinkingTime, waitToThink } from "../thinking";
import { ApiError, describeError, type ErrorNotice } from "../api/errors";
import messagesStyles from "./Messages.module.css";
import { ChoiceButtons } from "./ChoiceButtons";
import { Notebook } from "./Notebook";
import { EndingScreen } from "./EndingScreen";
import { MalcolmPortrait } from "./MalcolmPortrait";
import { MessagesLayout } from "./MessagesLayout";
import { QuestionInput } from "./QuestionInput";
import { TopicsTracker } from "./TopicsTracker";
import { AppearanceSettings } from "./AppearanceSettings";
import { usePreferences } from "../usePreferences";

import flashbackArt from "../assets/publisher-flashback.jpg";
import titleArt from "../assets/publishers-desk.webp";
import "./Interview.css";

/** Creates a chat message with a unique id. */
function createReply(response: DialogueResponse): ChatMessage {
  const { id, text, mood } = response.node;
  return { id: crypto.randomUUID(), speaker: "mwn", text, mood,
    nodeId: response.transientReply ? undefined : id };
}


/** What the conversation opens with: Malcolm's current line, the history to show, and any note about it. */
interface Opening {
  response: DialogueResponse;
  messages: ChatMessage[];
  /** Shown when a saved conversation couldn't be carried on, so the user knows why it starts again. */
  notice: string | null;
}

/** Shown when the server no longer has the saved conversation (e.g. the server was restarted). */
const NOT_RESTORED = "Your last conversation couldn't be restored, so here's a fresh start.";

/**
 * Opens the conversation (req 3.5). If one was saved before a refresh and the server still has it, it carries on
 * with the saved history. Otherwise a new conversation is started.
 * Network errors are passed on, so the saved conversation is kept and "Try again" can still carry it on.
 */
async function openConversation(): Promise<Opening> {
  const saved = loadConversation();
  let notice: string | null = null;

  if (saved) {
    try {
      const response = await resumeConversation(saved.sessionId);
      if (!response.state.ended) return { response, messages: saved.messages, notice: null };
    } catch (failure) {
      // Only give up on it if the server has forgotten it. Anything else (e.g. no connection) is shown as an error.
      if (!(failure instanceof ApiError && failure.status === 404)) throw failure;
      notice = NOT_RESTORED;
    }
    clearConversation();
  }

  const response = await startConversation();
  return { response, messages: [createReply(response)], notice };
}
/**
 * Main conversation screen. Holds the conversation state, sends the user's
 * choices and questions to the API, and shows the replies, history and ending.
 */
export function ChatWindow() {
  const [mode, setMode] = useState<"Interview" | "Messages">("Interview");
  const [ask, setAsk] = useState(false);
  // Theme, text size and motion (#165), saved on this device
  const { preferences, update, saved } = usePreferences();
  const editor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ask) editor.current?.querySelector("input")?.focus();
  }, [ask]);
  const [current, setCurrent] = useState<DialogueResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ErrorNotice | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const main = useRef<HTMLElement>(null);
  const opening = useRef<Promise<Opening> | null>(null);
  // True from the start, so the opening line is focused when the interview opens
  const restoreFocus = useRef(true);

  /**
   * Moves keyboard focus to Malcolm's latest reply, so screen readers read it out and
   * one Tab reaches the choices (#205). Falls back to the first enabled control.
   */
  function focusLatestReply() {
    const reply = document.getElementById("latest-reply");
    const fallback = main.current?.querySelector<HTMLElement>("fieldset button:enabled, button:enabled, input:enabled");
    (reply ?? fallback)?.focus();
  }

  // After every reply (and the opening line), move focus to the new reply. Without this, focus stayed
  // on a reply button that now held a different reply, and pressing Enter again sent it (#205).
  useEffect(() => {
    if (loading || !restoreFocus.current || !current) return;
    restoreFocus.current = false;
    focusLatestReply();
  }, [loading, current]);

  /** Shows what the conversation opened with. */
  function showOpening(opened: Opening) {
    setCurrent(opened.response);
    setMessages(opened.messages);
    setNotice(opened.notice);
  }

  /**
   * Opens the conversation again and shows it.
   * @param fresh - True to forget the saved conversation and start a new one, false to carry it on if possible.
   */
  async function open(fresh: boolean) {
    setAsk(false);
    restoreFocus.current = true;
    setCurrent(null);
    setMessages([]);
    setNotice(null);
    setLoading(true);
    setError(null);
    if (fresh) clearConversation();
    try {
      showOpening(await openConversation());
    } catch (failure) {
      setError(describeError(failure, false));
    } finally {
      setLoading(false);
    }
  }

  // Save the conversation after every reply, so it survives a refresh (req 3.5).
  // Not while a reply is on its way, so a refresh never saves a question without its answer.
  // A finished conversation isn't kept: refreshing the ending screen starts a new one.
  useEffect(() => {
    if (!current || loading) return;
    if (current.state.ended) {
      clearConversation();
      return;
    }
    const sessionId = getSessionId();
    if (sessionId) saveConversation({ sessionId, messages });
  }, [current, messages, loading]);

  /**
   * Adds the user's message to the history, sends the request, and shows the reply.
   * @param userText - What the user said, shown in the history.
   * @param request - The API call to make.
   */
  async function respond(userText: string, request: () => Promise<DialogueResponse>) {
    setLoading(true);
    setError(null);
    setNotice(null);
    restoreFocus.current = true;
    const sent: ChatMessage = { id: crypto.randomUUID(), speaker: "user", text: userText };
    setMessages((previous) => [...previous, sent]);
    const started = Date.now();
    try {
      const response = await request();
      // Malcolm "types" for a moment based on reply length, so replies don't appear instantly (#151)
      await waitToThink(thinkingTime(response.node.text), Date.now() - started);
      setCurrent(response);
      setMessages((previous) => [...previous, createReply(response)]);
    } catch (failure) {
      // Take the unsent message back out, so sending it again doesn't show it twice
      setMessages((previous) => previous.filter((message) => message.id !== sent.id));
      setError(describeError(failure, true));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    // React StrictMode replays the effect. Both subscriptions must use one session.
    opening.current ??= openConversation();
    opening.current
      .then((opened) => {
        if (!cancelled) showOpening(opened);
      })
      .catch((failure: unknown) => {
        if (!cancelled) setError(describeError(failure, false));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const [reading, setReading] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  function openNotebook(event: React.MouseEvent<HTMLButtonElement>) {
    opener.current = event.currentTarget;
    setReading(true);
  }
  useEffect(() => {
    if (!reading && opener.current) {
      opener.current.focus();
      opener.current = null;
    }
  }, [reading]);

  const notebookButton = <button type="button" className="open-notebook" onClick={openNotebook}>Notebook</button>;
    // Appearance (#165) is offered in the masthead and inside the Account dialog (#166)
  const appearanceControls = <AppearanceSettings preferences={preferences} saved={saved} onChange={update} />;
  const resolvedScheme = preferences.theme !== "device" ? preferences.theme
    : window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  const profile = (
    <ProfileMenu scheme={resolvedScheme} size={1} controls={appearanceControls}
      onNotebook={button => {
        if (!reading) {
          opener.current = button;
          setReading(true);
        }
      }} />
  );
  const masthead = (
    <div className="desk-bar">
      <span className="desk-brand"><b aria-hidden="true">W</b> The Major’s Desk</span>
      <div className="desk-tools">
        {reading ? <span className="book-current">Notebook</span> : notebookButton}
        {profile}
        {appearanceControls}
      </div>
    </div>
  );

  // Text size and theme are applied to the whole page by usePreferences, so rem and em sizes both scale.
  const appearance = { colorScheme: preferences.theme === "device" ? "light dark" : preferences.theme };
  // Keep the chat mounted so opening the notebook preserves unsent drafts.
  // "Skip to conversation" is the first Tab stop, as on BBC pages (#205). It moves focus without
  // changing the URL, so the browser's Back button keeps working.
  const skipLink = !reading && !current?.state.ended && (
    <a className="skip-link" href="#latest-reply"
      onClick={(event) => { event.preventDefault(); focusLatestReply(); }}>Skip to conversation</a>
  );
  const show = (chat: React.ReactNode) => (
    <>
      {skipLink}
      <div hidden={reading}>{chat}</div>
      {reading && <main className="interview-shell" style={appearance}>
        {masthead}
        <Notebook messages={messages} topics={current?.state.topicsVisited ?? []}
          large={preferences.textSize !== "default"} onReturn={() => setReading(false)}
          returnLabel={current?.state.ended ? "Back to the ending" : mode === "Messages" ? "Return to messages" : "Return to interview"} />
      </main>}
    </>
  );

  if (current?.state.ended) {
    return show(
      <main className="interview-shell" ref={main} style={appearance}>
        <EndingScreen onReadComic={openNotebook} masthead={masthead} ending={current.node} state={current.state} messages={messages} onRestart={() => { setMode("Interview"); void open(true); }} />
      </main>
    );
  }

  const portrait = <MalcolmPortrait messages={messages} nodeId={current?.transientReply ? undefined : current?.node.id}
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
  // End button (FR 3.1 / issue #41). Saying goodbye reaches the goodbye ending from any point.
  const endButton = current && <button type="button" className="end-interview" disabled={loading}
    onClick={() => void respond("End conversation", () => sendQuestion("goodbye"))}>End conversation</button>;
  // Topics discovered so far (req 3.2, issue #66)
  const tracker = <TopicsTracker visited={current?.state.topicsVisited ?? []} />;
  const status = <>
    {loading && <p role="status">The Major is typing…</p>}
    {error && <div role="alert" className={mode === "Messages" ? messagesStyles.error : undefined}>
      <p>{error.message}</p>
      {error.action === "retry" && <button type="button" onClick={() => void open(false)}>Try again</button>}
      {error.action === "restart" && <button type="button" onClick={() => void open(true)}>Start a new conversation</button>}
    </div>}
    {notice && !error && <p className="start-hint">{notice}</p>}
    {/* Short instruction before the first reply (#97) */}
    {!error && !loading && messages.length === 1 && <p className="start-hint">
      {mode === "Interview" ? "Choose a question below, or press “Ask your own question” to type one."
        : "Choose a reply below, or type your own question in the box."}
    </p>}
  </>;

  if (mode === "Messages") {
    return show(<MessagesLayout notebook={<>{notebookButton}{profile}</>} ref={main} messages={messages} portrait={<>{tracker}{portrait}</>}
      status={status} suggestedReplies={choices} questionInput={current && <>{question}{endButton}</>}
      onInterview={() => setMode("Interview")} />);
  }

  return show(
    <main ref={main} className="interview-shell" style={appearance}>
      <header>
        {masthead}
        <div className="desk-edition">
          <div className="desk-title"><p>New York　/　1964</p><img src={titleArt} alt="At the Publisher’s Desk" /></div>
          <nav aria-label="Conversation view">{(["Interview", "Messages"] as const).map(view =>
            <button key={view} aria-pressed={mode === view} onClick={() => setMode(view)}>{view}</button>)}</nav>
        </div>
      </header>
      <section className="interview-grid">
        <figure>{flashback ? <>
          <img src={flashbackArt} alt="Illustration of the publisher at his desk" />
          <figcaption>Flashback　/　1935</figcaption>
        </> : portrait}</figure>
        <div className="interview-copy">
          <h1>Malcolm Wheeler-Nicholson</h1>
          <p className="desk-mood">☺ Mood · {moodLabel}</p>
          {tracker}
          {/* Focus moves here after each reply, so it is read out once (no aria-live, which read it twice) */}
          {current && <blockquote id="latest-reply" tabIndex={-1}>{current.node.text}</blockquote>}
          {status}{choices}
          {current && <>
            <button className="ask-own" aria-expanded={ask} onClick={() => setAsk(!ask)}>Ask your own question</button>
            {ask && <div ref={editor}>{question}</div>}
            {endButton}
          </>}
        </div>
      </section>
      <footer className="desk-footer">The Major’s Desk　/　{mode}</footer>
    </main>
  );
}
