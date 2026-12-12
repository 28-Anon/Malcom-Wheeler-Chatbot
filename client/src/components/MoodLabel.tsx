import { names, safeMood } from "../mood";
import type { Mood } from "../types/dialogue";
import "./MoodLabel.css";

const icons = {
  warm: "smile", proud: "smile", guarded: "chat", neutral: "neutral",
  amused: "laugh", bitter: "frown", angry: "angry",
} satisfies Record<Mood, string>;

export function MoodLabel({ mood }: { mood?: Mood }) {
  const value = safeMood(mood);
  const icon = icons[value];
  return <span className="desk-mood" data-mood={value} data-icon={icon}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {icon === "chat" ? <path d="M2 4H22V18H8L3 22V18H2ZM6 9H18M6 13H14" /> : <>
        <circle cx="12" cy="12" r="10" />
        {icon === "angry" ? <path d="M6 8l4 2m4 0 4-2" /> :
          <path d="M8.5 9.5h.1m6.8 0h.1" />}
        {icon === "smile" && <path d="M7 14Q12 20 17 14" />}
        {icon === "neutral" && <path d="M8 15h8" />}
        {icon === "laugh" && <path d="M7 13H17Q12 23 7 13Z" />}
        {(icon === "angry" || icon === "frown") && <path d="M8 17Q12 12 16 17" />}
      </>}
    </svg>
    Mood · {names[value]}
  </span>;
}
