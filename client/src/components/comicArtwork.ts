import type { ChatMessage, Mood } from "../types/dialogue";
import { safeMood } from "../mood";
import interview from "../assets/notebook/desk-interview.webp";
import overhead from "../assets/notebook/desk-overhead.webp";
import angle from "../assets/notebook/desk-angle.webp";
import handshake from "../assets/notebook/desk-handshake.webp";
import welcome from "../assets/notebook/malcolm-welcome.webp";
import laughing from "../assets/notebook/malcolm-laughing.webp";
import proud from "../assets/notebook/malcolm-proud.webp";
import thinking from "../assets/notebook/malcolm-thinking.webp";
import angry from "../assets/notebook/malcolm-angry.webp";
import weary from "../assets/notebook/malcolm-weary.webp";
import explains from "../assets/notebook/malcolm-explains.webp";
import glare from "../assets/notebook/malcolm-eyes.webp";
import memory from "../assets/notebook/malcolm-memory.webp";
import curious from "../assets/notebook/reporter-eyes.webp";
import surprise from "../assets/notebook/reporter-surprise.webp";
import smile from "../assets/notebook/reporter-smile.webp";
import writing from "../assets/notebook/reporter-writing.webp";
import question from "../assets/notebook/reporter-question.webp";
import reaction from "../assets/notebook/reporter-reaction.webp";
import gesture from "../assets/notebook/reporter-gesture.webp";
import listening from "../assets/notebook/reporter-listening.webp";
import followUp from "../assets/notebook/reporter-followup.webp";
import reporter from "../../../docs/design/illustrated-frontend/reporter.jpg";
import editor from "../../../docs/design/illustrated-frontend/editor.jpg";

const eyeStrips = new Set([curious, surprise, glare, memory]);
const questions = [curious, followUp, writing, gesture, listening, surprise, question, reaction, smile, reporter];
const replies: Record<Mood, string[]> = {
  warm: [welcome, explains, overhead, editor],
  neutral: [explains, overhead, thinking, editor],
  proud: [proud, overhead, angle, editor, explains],
  amused: [laughing, welcome, angle, editor],
  bitter: [memory, weary, thinking, angle],
  guarded: [glare, thinking, explains, angle],
  angry: [angry, glare, thinking],
};

// Choose the least recently used suitable drawing. Reading forwards keeps earlier
// panels stable across page turns, new replies and switches to the transcript.
export function comicArtwork(messages: ChatMessage[]) {
  const lastUsed = new Map<string, number>();
  return messages.map((message, index) => {
    let src: string;
    if (message.speaker === "user") {
      src = leastRecent(questions);
    } else if (index === 0 && message.nodeId === "intro_start") {
      src = interview;
    } else if (message.nodeId === "ending_reconciled" || message.nodeId === "ending_almost") {
      src = handshake;
    } else {
      src = leastRecent(replies[safeMood(message.mood)]);
    }
    lastUsed.set(src, index);
    return { src, eyes: eyeStrips.has(src) };
  });

  function leastRecent(options: string[]) {
    return options.reduce((best, shot) => (lastUsed.get(shot) ?? -1) < (lastUsed.get(best) ?? -1) ? shot : best);
  }
}
