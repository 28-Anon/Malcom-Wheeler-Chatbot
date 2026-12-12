import { useId } from "react";
import type { Motion, Preferences, TextSize, Theme } from "../preferences";
import "./AppearanceSettings.css";

interface Option<T extends string> { value: T; label: string }

const THEME_OPTIONS: Option<Theme>[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "device", label: "Follow device" },
];
const SIZE_OPTIONS: Option<TextSize>[] = [
  { value: "default", label: "Default (18 px)" },
  { value: "21", label: "Large (21 px)" },
  { value: "24", label: "Largest (24 px)" },
];
const MOTION_OPTIONS: Option<Motion>[] = [
  { value: "device", label: "Follow device" },
  { value: "reduce", label: "Reduce motion" },
];

interface Props {
  preferences: Preferences;
  saved: boolean;
  onChange: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
}

/** Native radio groups retain arrow-key navigation and announce the current choice. */
export function AppearanceSettings({ preferences, saved, onChange }: Props) {
  const id = useId();
  function group<K extends keyof Preferences>(key: K, legend: string, options: Option<Preferences[K]>[]) {
    return (
      <fieldset>
        <legend>{legend}</legend>
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={`${id}-${key}`} value={option.value}
              checked={preferences[key] === option.value}
              onChange={() => onChange(key, option.value)} />
            {option.label}
          </label>
        ))}
      </fieldset>
    );
  }

  return (
    <div className="appearance-panel">
      {group("theme", "Theme", THEME_OPTIONS)}
      {group("textSize", "Text size", SIZE_OPTIONS)}
      {group("motion", "Motion", MOTION_OPTIONS)}
      <p className="appearance-note" role="status">
        {saved ? "Saved on this device only." : "Your browser blocked storage, so these choices will reset when you leave."}
      </p>
    </div>
  );
}
