import { useEffect, useRef, useState } from "react";
import { ChatWindow, type DeskView } from "./components/ChatWindow";
import { DeskTools } from "./components/DeskTools";
import { usePreferences } from "./usePreferences";
import { IllustratedCover } from "./components/IllustratedCover";

function currentView(): DeskView {
  const view = window.history.state?.majorDeskView;
  return view === "interview" || view === "messages" || view === "notebook" ? view : "cover";
}

/** Keep the conversation mounted when returning to the cover. */
function App() {
  const display = usePreferences();
  const [view, setView] = useState(currentView);
  const [hasStarted, setHasStarted] = useState(() => view === "interview" || view === "messages" ||
    (view === "notebook" && ["interview", "messages"].includes(window.history.state?.from)));
  const interview = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLElement>(null);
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
    if (view === "cover") cover.current?.focus();
    else if (!interview.current?.contains(document.activeElement)) interview.current?.focus();
  }, [view]);

  function navigate(next: DeskView, replace = false) {
    if (view === next) return;
    const state = { ...window.history.state, majorDeskView: next, from: view };
    if (replace) window.history.replaceState(state, "");
    else window.history.pushState(state, "");
    moveFocus.current = true;
    if (next === "interview" || next === "messages") setHasStarted(true);
    setView(next);
  }

  return (
    <>
      {view === "cover" && <IllustratedCover ref={cover} onStart={() => navigate("interview")}
        onNotebook={() => navigate("notebook")}
        tools={<DeskTools display={display} onNotebook={() => navigate("notebook")} />} />}
      <div ref={interview} hidden={view === "cover"} tabIndex={-1}>
        <ChatWindow display={display} view={view} started={hasStarted} navigate={navigate} />
      </div>
    </>
  );
}

export default App;
