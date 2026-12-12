import { useEffect, useId, useRef, useState } from "react";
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
  trigger?: React.RefObject<HTMLButtonElement | null>;
  preferences: Preferences;
  saved: boolean;
  onChange: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
}

/**
 * Appearance button and panel (#165): theme, text size and motion.
 * Uses native radio buttons, so arrow keys move between options and screen readers
 * announce each group. Escape or Done closes the panel and returns focus to the button.
 */
export function AppearanceSettings({ trigger, preferences, saved, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const localButton = useRef<HTMLButtonElement>(null);
  const button = trigger ?? localButton;
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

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
    <div className="appearance">
      <button type="button" ref={button} aria-label="Appearance" aria-expanded={open} aria-controls={`${id}-panel`}
        onClick={() => (open ? close() : setOpen(true))}>Appearance</button>
      {open && (
        <div id={`${id}-panel`} ref={panel} className="appearance-panel" role="group" aria-labelledby={`${id}-title`}
          onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); close(); } }}>
          <h2 id={`${id}-title`}>Appearance</h2>
          {group("theme", "Theme", THEME_OPTIONS)}
          {group("textSize", "Text size", SIZE_OPTIONS)}
          {group("motion", "Motion", MOTION_OPTIONS)}
          <p className="appearance-note">
            {saved ? "Saved on this device only." : "Your browser blocked storage, so these choices will reset when you leave."}
          </p>
          <button type="button" className="appearance-done" onClick={close}>Done</button>
        </div>
      )}
    </div>
  );
}
