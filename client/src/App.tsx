import { useEffect, useRef, useState } from "react";
import { AboutSection } from "./components/AboutSection";
import { ChatWindow } from "./components/ChatWindow";
import { IllustratedCover } from "./components/IllustratedCover";

function isInterviewOpen() {
  return window.history.state?.majorDeskView === "interview";
}

/** Start the conversation only on entry, and keep it alive when going Back. */
function App() {
  const [interviewOpen, setInterviewOpen] = useState(isInterviewOpen);
  const [hasStarted, setHasStarted] = useState(isInterviewOpen);
  const interview = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    function restoreView() {
      const open = isInterviewOpen();
      moveFocus.current = true;
      setInterviewOpen(open);
      if (open) setHasStarted(true);
    }
    window.addEventListener("popstate", restoreView);
    return () => window.removeEventListener("popstate", restoreView);
  }, []);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (interviewOpen ? interview.current : cover.current)?.focus();
  }, [interviewOpen]);

  function beginInterview() {
    if (isInterviewOpen()) return;
    window.history.pushState({ ...window.history.state, majorDeskView: "interview" }, "");
    moveFocus.current = true;
    setHasStarted(true);
    setInterviewOpen(true);
  }

  return (
    <>
      {!interviewOpen && <IllustratedCover ref={cover} onStart={beginInterview} />}
      {hasStarted && (
        <div ref={interview} hidden={!interviewOpen} tabIndex={-1}>
          <ChatWindow />
        </div>
      )}
/** Root component of the app: the conversation, with the About section below it. */
function App() {
  return (
    <>
      <ChatWindow />
      <AboutSection />
    </>
  );
}

export default App;
