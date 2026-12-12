import { useRef } from "react";
import { ProfileMenu } from "./ProfileMenu";
import { AppearanceSettings } from "./AppearanceSettings";
import { usePreferences } from "../usePreferences";

interface DeskToolsProps {
  display: ReturnType<typeof usePreferences>;
  notebook?: React.ReactNode;
  onNotebook: (trigger: HTMLButtonElement) => void;
}

/** Each visible masthead targets its own Appearance control, including in Notebook. */
export function DeskTools({ display, notebook, onNotebook }: DeskToolsProps) {
  const settings = useRef<HTMLButtonElement>(null);
  const { preferences, update, saved } = display;
  // Appearance (#165) is offered in the masthead and inside the Account dialog (#166)
  const appearanceControls = <AppearanceSettings preferences={preferences} saved={saved} onChange={update} />;
  const resolvedScheme = preferences.theme !== "device" ? preferences.theme
    : window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  return <>
    {notebook}
    <ProfileMenu scheme={resolvedScheme} size={1} controls={appearanceControls} onSettings={() => settings.current?.click()}
      onNotebook={onNotebook} />
    <AppearanceSettings trigger={settings} preferences={preferences} saved={saved} onChange={update} />
  </>;
}
