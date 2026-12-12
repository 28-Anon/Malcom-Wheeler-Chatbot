import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ChatMessage, Mood } from "../types/dialogue";
import { MalcolmPortrait } from "./MalcolmPortrait";

describe("Malcolm's reactions", () => {
  it.each([
    ["military_start", "proud", "vintage-portrait"],
    ["intro_hub", "amused", "vintage-portrait"],
    ["founding_new_fun", "proud", "excited-portrait"],
    ["characters_brainiac", "amused", "excited-portrait"],
    ["military_shooting", "guarded", "expressive-pondering"],
    ["legacy_death", "amused", "skeptical-portrait"],
    ["characters_batman_origin", "guarded", "tearful-portrait"],
    ["legacy_regrets", "bitter", "tearful-portrait"],
    ["military_letter", "angry", "angry-clench"],
    ["characters_batman", "proud", "batman-blink"],
    ["military_born", "warm", "greeneville-place-date"],
    ["legacy_death_told", "guarded", "new-york-city-place-date"],
    ["founding_new_fun", "angry", "angry-clench"],
  ] satisfies [string, Mood, string][])("matches %s (%s) and its still", (nodeId, mood, image) => {
    render(<MalcolmPortrait nodeId={nodeId} mood={mood} />);
    const img = screen.getByRole<HTMLImageElement>("img");
    expect(img).toHaveAttribute("src", expect.stringContaining(image + ".gif"));
    expect(img.closest("picture")?.querySelector("source")).toHaveAttribute(
      "srcset", expect.stringContaining(image + ".webp"),
    );
  });

  it("varies consecutive reactions and restores the same portrait after waiting", () => {
    const messages: ChatMessage[] = ["characters_brainiac", "characters_mxyzptlk", "intro_hub"]
      .map(id => ({ id, nodeId: id, speaker: "mwn", mood: "amused", text: id }));
    const props = { mood: "amused", messages } as const;
    const { rerender } = render(<MalcolmPortrait {...props} nodeId="characters_mxyzptlk" messages={messages.slice(0, 2)} />);
    const img = screen.getByRole<HTMLImageElement>("img");
    expect(img.src).toContain("vintage-portrait.gif");
    rerender(<MalcolmPortrait {...props} nodeId="intro_hub" />);
    expect(img.src).toContain("skeptical-portrait.gif");
    const pending: ChatMessage = { id: "pending", speaker: "user", text: "And then?" };
    rerender(<MalcolmPortrait {...props} nodeId="intro_hub" messages={[...messages, pending]} thinking />);
    expect(screen.getByRole("img")).toBe(img);
    expect(img.src).toContain("skeptical-portrait.gif");
    rerender(<MalcolmPortrait {...props} nodeId="intro_hub" />);
    expect(img.src).toContain("skeptical-portrait.gif");
  });
});
