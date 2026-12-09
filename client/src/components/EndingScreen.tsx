import { MalcolmPortrait } from "./MalcolmPortrait";
import { MessageList } from "./MessageList";
import type { ChatMessage, ClientState, NodeView } from "../types/dialogue";
import { TOPIC_NAMES } from "../topics";

interface EndingScreenProps {
  ending: NodeView;
  state: ClientState;
  onRestart: () => void;
  /** The conversation so far, kept on screen so the user can reread it (issue #64). */
  messages?: ChatMessage[];
}

/**
 * Shown when the conversation ends. Displays Wheeler-Nicholson's closing line,
 * the topics the user explored, and a button to start again.
 * @param ending - The final line of the conversation.
 * @param state - Session state, used to list the topics the user visited.
 * @param onRestart - Called when the user chooses to start a new conversation.
 * @param messages - The conversation so far, shown above the summary (issue #64).
 */
export function EndingScreen({ ending, state, onRestart, messages = [] }: EndingScreenProps) {
  // The closing line is shown in the summary below, so leave it out of the history
  const last = messages.at(-1);
  const history = last?.speaker === "mwn" && last.text === ending.text ? messages.slice(0, -1) : messages;

  return (
    <>
      {history.length > 0 && (
        <section className="ending-history" aria-labelledby="ending-history-title">
          <h2 id="ending-history-title">Your conversation</h2>
          <MessageList messages={history} />
        </section>
      )}

      <section className="ending-screen" aria-labelledby="ending-title">
      <h2 id="ending-title">The interview is over</h2>
      <MalcolmPortrait mood={ending.mood} />
      <p className="ending-screen__line">{ending.text}</p>

      <h3>Topics you explored</h3>
      {state.topicsVisited.length > 0 ? (
        <ul>
          {state.topicsVisited.map((topic) => (
            <li key={topic}>{TOPIC_NAMES[topic]}</li>
          ))}
        </ul>
      ) : (
        <p>You did not explore any topics this time.</p>
      )}

      <button type="button" onClick={onRestart}>
        Start a new conversation
      </button>
      </section>
    </>
  );
}