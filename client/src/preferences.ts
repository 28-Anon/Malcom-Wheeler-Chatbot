/**
 * Appearance preferences (#165): theme, text size and motion.
 * Saved on this device only (localStorage). No profile or chat data is stored.
 */

export type Theme = "light" | "dark" | "device";
export type TextSize = "default" | "21" | "24";
export type Motion = "device" | "reduce";

export interface Preferences {
  theme: Theme;
  textSize: TextSize;
  motion: Motion;
}

export const DEFAULT_PREFERENCES: Preferences = { theme: "device", textSize: "default", motion: "device" };
export const STORAGE_KEY = "mwn-appearance";

/** Root font size in pixels for each choice. 18px is the default from #89. */
export const TEXT_SIZE_PX: Record<TextSize, number> = { default: 18, "21": 21, "24": 24 };

const THEMES: readonly Theme[] = ["light", "dark", "device"];
const TEXT_SIZES: readonly TextSize[] = ["default", "21", "24"];
const MOTIONS: readonly Motion[] = ["device", "reduce"];

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Reads saved preferences. Falls back to the defaults if storage is blocked, empty or corrupted. */
export function loadPreferences(): Preferences {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<Preferences>;
    return {
      theme: pick(saved.theme, THEMES, DEFAULT_PREFERENCES.theme),
      textSize: pick(saved.textSize, TEXT_SIZES, DEFAULT_PREFERENCES.textSize),
      motion: pick(saved.motion, MOTIONS, DEFAULT_PREFERENCES.motion),
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

/** Saves preferences. Returns false if the browser does not allow storage (e.g. some private modes). */
export function savePreferences(preferences: Preferences): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}

/**
 * Applies preferences to the whole page. "Follow device" uses `color-scheme: light dark`, so the
 * CSS light-dark() colours switch live when the system theme changes.
 */
export function applyPreferences(preferences: Preferences): void {
  const root = document.documentElement;
  root.dataset.theme = preferences.theme;
  root.style.colorScheme = preferences.theme === "device" ? "light dark" : preferences.theme;
  root.style.fontSize = `${TEXT_SIZE_PX[preferences.textSize]}px`;
  if (preferences.motion === "reduce") root.dataset.motion = "reduce";
  else delete root.dataset.motion;
}

/** True if the user chose reduced motion here or on their device (#95). */
export function reducedMotion(): boolean {
  return document.documentElement.dataset.motion === "reduce"
    || (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
}
