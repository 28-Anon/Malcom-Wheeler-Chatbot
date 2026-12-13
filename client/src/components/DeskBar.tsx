import { useSyncExternalStore } from "react";
import type { usePreferences } from "../usePreferences";
import type { DeskView } from "../navigation";
import { ProfileMenu } from "./ProfileMenu";

interface Props {
  view: DeskView;
  display: ReturnType<typeof usePreferences>;
  navigate: (next: DeskView) => void;
  onNotebook?: React.MouseEventHandler<HTMLButtonElement>;
}

const darkScheme = window.matchMedia?.("(prefers-color-scheme: dark)");
function subscribe(listener: () => void) {
  darkScheme?.addEventListener("change", listener);
  return () => darkScheme?.removeEventListener("change", listener);
}

export function DeskBar({ view, display, navigate, onNotebook }: Props) {
  const deviceDark = useSyncExternalStore(subscribe, () => darkScheme?.matches ?? false);
  const { theme } = display.preferences;
  const dark = theme === "device" ? deviceDark : theme === "dark";
  const nextTheme = dark ? "light" : "dark";

  return (
    <div className="desk-bar">
      <button className="desk-brand" aria-current={view === "cover" ? "page" : undefined}
        onClick={() => navigate("cover")} aria-label="The Major’s Desk — Home">
        <span className="desk-monogram" aria-hidden="true" /> The Major’s Desk
      </button>
      <div className="desk-tools">
        <button type="button" className="open-notebook" onClick={onNotebook ?? (() => navigate("notebook"))}
          aria-label="Notebook" aria-current={view === "notebook" ? "page" : undefined} disabled={view === "notebook"}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />
          </svg>
          Notebook
        </button>
        <ProfileMenu view={view} navigate={navigate} />
        <button className="theme-toggle" aria-label={`Switch to ${nextTheme} mode`}
          onClick={() => display.update("theme", nextTheme)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {dark ? <path d="M20.7 14.4A9 9 0 0 1 9.6 3.3a9 9 0 1 0 11.1 11.1Z" /> :
              <><circle cx="12" cy="12" r="4.5" /><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4m0-15.6-1.4 1.4M5.6 18.4l-1.4 1.4" /></>}
          </svg>
        </button>
      </div>
    </div>
  );
}
