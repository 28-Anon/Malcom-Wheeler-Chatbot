import { AboutSection } from "./components/AboutSection";
import { ChatWindow } from "./components/ChatWindow";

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
