import { useId, useRef } from "react";
import type { DeskView } from "../navigation";
import "./ProfileMenu.css";

export function ProfileMenu({ navigate }: { navigate: (next: DeskView) => void }) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  function open(view: "account" | "settings") {
    menu.current?.hidePopover?.();
    navigate(view);
  }

  return (
    <>
      <button className="reader-trigger" popoverTarget={id} aria-label="Profile menu">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="7" r="4" /><path d="M3 22a9 9 0 0 1 18 0" />
        </svg>
      </button>
      <div popover="auto" id={id} className="reader-menu" ref={menu}>
        <button onClick={() => open("account")}>Account</button>
        <button onClick={() => open("settings")}>Settings</button>
      </div>
    </>
  );
}
