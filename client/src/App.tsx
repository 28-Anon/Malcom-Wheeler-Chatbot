import { useEffect, useRef, useState } from "react";
import { ChatWindow } from "./components/ChatWindow";
import { DeskBar } from "./components/DeskBar";
import { isReaderView, type DeskView } from "./navigation";
import { ReaderPage } from "./components/ReaderPage";
import { usePreferences } from "./usePreferences";
import { IllustratedCover } from "./components/IllustratedCover";

function currentView(): DeskView {
  // Old entries stored the view only in history. New entries also work as direct links.
  const path = window.location.pathname.replace(/^\/|\/$/g, "");
  const view = path || window.history.state?.majorDeskView;
  return isReaderView(view) || view === "interview" || view === "messages" || view === "notebook" ? view : "cover";
}

/** Keep the conversation mounted when returning to the cover. */
function App() {
  const display = usePreferences();
  const [view, setView] = useState(currentView);
  const [hasStarted, setHasStarted] = useState(() => view === "interview" || view === "messages" ||
    Boolean(window.history.state?.chatMode));
  const interview = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLElement>(null);
  const previous = useRef(view);
  const moveFocus = useRef(false);

  useEffect(() => {
    function restoreView() {
      const next = currentView();
      moveFocus.current = true;
      setView(next);
      if (next === "interview" || next === "messages") setHasStarted(true);
    }
    window.addEventListener("popstate", restoreView);
    return () => window.removeEventListener("popstate", restoreView);
  }, []);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const last = previous.current;
    previous.current = view;
    if (isReaderView(view)) {
      document.getElementById("reader-title")?.focus();
      document.querySelector(".reader-page")?.scrollIntoView?.();
    } else if (isReaderView(last) && view !== "notebook" && view !== "cover") {
      interview.current?.querySelector<HTMLButtonElement>(".reader-trigger")?.focus();
    } else if (view === "cover") cover.current?.focus();
    else if (!interview.current?.contains(document.activeElement)) interview.current?.focus();
  }, [view]);

  function navigate(next: DeskView, replace = false) {
    if (view === next) return;
    const lastChat = view === "interview" || view === "messages" ? view : window.history.state?.chatMode;
    const chatMode = next === "interview" || next === "messages" ? next : lastChat;
    const state = { ...window.history.state, majorDeskView: next, from: view, chatMode };
    const url = new URL(window.location.href);
    url.pathname = next === "cover" ? "/" : `/${next}`;
    url.hash = "";
    if (replace) window.history.replaceState(state, "", url);
    else window.history.pushState(state, "", url);
    moveFocus.current = true;
    if (next === "interview" || next === "messages") setHasStarted(true);
    setView(next);
  }

  return (
    <>
      {view === "cover" && <IllustratedCover ref={cover} onStart={() => navigate("interview")}
        onMessages={() => navigate("messages")}
        tools={<DeskBar display={display} navigate={navigate} view={view} />} />}
      {isReaderView(view) && <ReaderPage key={view} view={view} display={display} navigate={navigate} />}
      <div ref={interview} hidden={view === "cover" || isReaderView(view)} tabIndex={-1}>
        <ChatWindow display={display} view={view} started={hasStarted} navigate={navigate} />
      </div>
    </>
  );
}

export default App;
