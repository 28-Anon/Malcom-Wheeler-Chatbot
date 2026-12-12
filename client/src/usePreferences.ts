import { useState } from "react";
import { applyPreferences, loadPreferences, savePreferences, type Preferences } from "./preferences";

/**
 * Holds the appearance preferences (#165). Loads them once, applies them to the page straight
 * away (before children render, so portraits pick up the motion choice), and saves each change.
 * `saved` is false when storage is unavailable, so the panel can say the choice won't be kept.
 */
export function usePreferences() {
  const [preferences, setPreferences] = useState<Preferences>(() => {
    const loaded = loadPreferences();
    applyPreferences(loaded);
    return loaded;
  });
  const [saved, setSaved] = useState(true);

  function update<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    const next = { ...preferences, [key]: value };
    applyPreferences(next);
    setSaved(savePreferences(next));
    setPreferences(next);
  }

  return { preferences, update, saved };
}
