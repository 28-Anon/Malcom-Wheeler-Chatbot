import type { DeskView } from "../navigation";
import { DeskBar } from "./DeskBar";
import type { usePreferences } from "../usePreferences";
import { AboutSection } from "./AboutSection";
import { MoodLabel } from "./MoodLabel";
import { safeMood } from "../mood";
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

import flashbackArt from "../assets/publisher-flashback.jpg";
import titleArt from "../assets/publishers-desk.png";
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
interface ChatProps {
  view: DeskView;
  started: boolean;
  navigate: (next: DeskView, replace?: boolean) => void;
  display: ReturnType<typeof usePreferences>;
}

/** Owns the conversation and drafts while App handles view history. */
export function ChatWindow({ view: active, started, navigate: go, display }: ChatProps) {
  const reading = active === "notebook";
  const from = window.history.state?.from;
  const inChat = active === "interview" || active === "messages";
  // Keep the same editor mounted while the user visits another page.
  const mode = (inChat ? active : window.history.state?.chatMode) === "messages" ? "Messages" : "Interview";
  const [ask, setAsk] = useState(false);
  // Theme, text size and motion (#165), saved on this device
  const { preferences } = display;
  const editor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ask) editor.current?.querySelector("input")?.focus();
  }, [ask]);
  const [current, setCurrent] = useState<DialogueResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [bookmark, setBookmark] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ErrorNotice | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const main = useRef<HTMLElement>(null);
  // Safari can shrink only the visual viewport when the keyboard opens.
  useEffect(() => {
    const viewport = window.visualViewport;
    const frame = main.current;
    if (!viewport || !frame?.classList.contains("conversation-frame")) return;
    function resize() {
      if (!viewport || viewport.scale !== 1) return;
      frame?.style.setProperty("--visible-height", viewport.height + "px");
      const field = document.activeElement;
      if (field instanceof HTMLInputElement && frame?.contains(field)) {
        field.scrollIntoView({ block: "nearest" });
      }
    }
    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, [active, current?.state.ended, started]);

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
    const pane = reply?.closest(".conversation-scroll");
    if (reply && pane && reply.offsetHeight > pane.clientHeight - 24) {
      reply.focus({ preventScroll: true });
      reply.scrollIntoView?.({ block: "start", behavior: "instant" });
    } else if (reply && mode === "Messages") {
      // The message list is already smooth-scrolling to this reply. Letting focus scroll as well
      // cut that scroll short, and the reply buttons could then miss clicks until the page was scrolled.
      reply.focus({ preventScroll: true });
    } else {
      (reply ?? fallback)?.focus();
    }
  }

  // After every reply (and the opening line), move focus to the new reply. Without this, focus stayed
  // on a reply button that now held a different reply, and pressing Enter again sent it (#205).
  useEffect(() => {
    if (loading || !restoreFocus.current || !current || !inChat) return;
    restoreFocus.current = false;
    focusLatestReply();
  }, [loading, current, inChat]);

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
    setBookmark(0);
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
    if (!started) return;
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
  }, [started]);

  const opener = useRef<HTMLButtonElement | null>(null);
  function openNotebook(event: React.MouseEvent<HTMLButtonElement>) {
    opener.current = event.currentTarget;
    go("notebook");
  }
  useEffect(() => {
    if (!reading && opener.current) {
      opener.current.focus();
      opener.current = null;
    }
  }, [reading]);

  if (!reading && !started) return null;

  const masthead = <DeskBar display={display} navigate={go} view={active} onNotebook={openNotebook} />;
  // A direct Notebook link can show the saved transcript without starting a session.
  const notebookMessages = reading && !started ? loadConversation()?.messages ?? [] : messages;
  const returnLabel = !from && !started ? "Back to cover"
    : from === "privacy" ? "Back to privacy policy"
    : from && from !== "interview" && from !== "messages" ? `Back to ${from}`
    : current?.state.ended ? "Back to the ending" : mode === "Messages" ? "Return to messages" : "Return to interview";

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
      {started && <div hidden={reading}>{chat}</div>}
      {reading && <main className="interview-shell" style={appearance}>
        {masthead}
        <Notebook bookmark={bookmark} onBookmark={setBookmark}
          messages={notebookMessages} topics={current?.state.topicsVisited ?? []}
          large={preferences.textSize !== "default"} onReturn={() => from ? window.history.back() : go(started ? "interview" : "cover", true)}
          returnLabel={returnLabel} />
      </main>}
    </>
  );

  if (current?.state.ended) {
    return show(
      <main className="interview-shell" ref={main} style={appearance}>
        <EndingScreen onReadComic={openNotebook} masthead={masthead} ending={current.node} state={current.state} messages={messages} onRestart={() => { go("interview", true); void open(true); }} />
        <AboutSection />
      </main>
    );
  }

  const portrait = <MalcolmPortrait messages={messages} nodeId={current?.transientReply ? undefined : current?.node.id}
    mood={safeMood(current?.node.mood)} thinking={loading} />;
  const flashback = !current?.transientReply &&
    current?.node.id === "founding_what_started";
  const mood = safeMood(current?.node.mood);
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

  const navigation = (
    <header className="desk-navigation">
      {masthead}
      <div className="desk-edition">
        <div className="desk-title">
          <p>New York　/　1964</p>
          <h1 aria-label="At the Publisher’s Desk"><img src={titleArt} width="1344" height="756" alt="" /></h1>
        </div>
        <nav aria-label="Conversation view">
          <button aria-pressed={mode === "Interview"} aria-current={mode === "Interview" ? "page" : undefined}
            onClick={() => go("interview")}>Interview</button>
          <button aria-pressed={mode === "Messages"} aria-current={mode === "Messages" ? "page" : undefined}
            onClick={() => go("messages")}>Messages</button>
        </nav>
      </div>
    </header>
  );

  if (mode === "Messages") {
    return show(<MessagesLayout navigation={navigation} ref={main} messages={messages} portrait={portrait}
      tracker={tracker} status={status} suggestedReplies={choices} questionInput={current && <>{question}{endButton}</>} />);
  }

  return show(
    <main ref={main} className="interview-shell conversation-frame" style={appearance}>
      {navigation}
      <section className="interview-grid">
        <div className="conversation-rail">
          <figure className="conversation-art">{flashback ? <>
            <img src={flashbackArt} alt="Illustration of the publisher at his desk" />
            <figcaption>Flashback　/　1935</figcaption>
          </> : portrait}</figure>
          {tracker}
        </div>
        <div className="interview-copy conversation-scroll" tabIndex={0} role="region" aria-label="Interview dialogue">
          <h2>Malcolm Wheeler-Nicholson</h2>
          <MoodLabel mood={mood} />
          {/* Focus moves here after each reply, so it is read out once (no aria-live, which read it twice) */}
          {current && <blockquote data-mood={mood} id="latest-reply" tabIndex={-1}>{current.node.text}</blockquote>}
          {status}{choices}
          {current && <>
            <button className="ask-own" aria-expanded={ask} onClick={() => setAsk(!ask)}>Ask your own question</button>
            {ask && <div ref={editor}>{question}</div>}
            {endButton}
          </>}
          <footer className="desk-footer">The Major’s Desk　/　{mode}</footer>
          <AboutSection />
        </div>
      </section>
    </main>
  );
}
