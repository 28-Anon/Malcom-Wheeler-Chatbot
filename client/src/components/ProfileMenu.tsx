import { useId, useRef } from "react";
import { isReaderView, titles, type DeskView } from "../navigation";
import "./ProfileMenu.css";

export function ProfileMenu({ view, navigate }: { view: DeskView; navigate: (next: DeskView) => void }) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  function open(next: "account" | "settings") {
    menu.current?.hidePopover?.();
    navigate(next);
  }

  return (
    <>
      <button className="reader-trigger" popoverTarget={id} aria-label="Profile menu"
        aria-current={isReaderView(view) ? "true" : undefined}
        aria-description={isReaderView(view) ? titles[view] : undefined}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="7" r="4" /><path d="M3 22a9 9 0 0 1 18 0" />
        </svg>
      </button>
      <div popover="auto" id={id} className="reader-menu" ref={menu}>
        <button aria-current={view === "account" ? "page" : undefined} onClick={() => open("account")}>Account</button>
        <button aria-current={view === "settings" ? "page" : undefined} onClick={() => open("settings")}>Settings</button>
        {(view === "appearance" || view === "privacy") && (
          <span aria-current="page">{titles[view]}</span>
        )}
      </div>
    </>
  );
}
