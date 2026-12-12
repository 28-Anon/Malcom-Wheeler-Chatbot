import { afterEach, describe, expect, it, vi } from "vitest";
import { applyPreferences, DEFAULT_PREFERENCES, loadPreferences, reducedMotion, savePreferences, STORAGE_KEY } from "./preferences";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.removeAttribute("style");
  delete document.documentElement.dataset.motion;
});

describe("appearance preferences (#165)", () => {
  it("uses the defaults when nothing is saved", () => {
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
  });

  it("saves and loads a choice", () => {
    const choice = { theme: "dark", textSize: "24", motion: "reduce" } as const;
    expect(savePreferences(choice)).toBe(true);
    expect(loadPreferences()).toEqual(choice);
  });

  it("ignores corrupted or unknown saved values", () => {
    localStorage.setItem(STORAGE_KEY, "{not json");
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme: "purple", textSize: "21" }));
    expect(loadPreferences()).toEqual({ ...DEFAULT_PREFERENCES, textSize: "21" });
  });

  it("falls back to the defaults when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);
    expect(savePreferences(DEFAULT_PREFERENCES)).toBe(false);
  });

  it("applies theme, text size and motion to the whole page", () => {
    const root = document.documentElement;
    applyPreferences({ theme: "dark", textSize: "21", motion: "reduce" });
    expect(root.style.colorScheme).toBe("dark");
    expect(root.style.fontSize).toBe("21px");
    expect(reducedMotion()).toBe(true);

    applyPreferences(DEFAULT_PREFERENCES);
    expect(root.style.colorScheme).toBe("light dark");
    expect(root.style.fontSize).toBe("18px");
    expect(root.dataset.motion).toBeUndefined();
  });
});
