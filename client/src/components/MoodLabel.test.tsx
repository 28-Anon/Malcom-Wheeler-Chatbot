import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import type { Mood } from "../types/dialogue";
import { MoodLabel } from "./MoodLabel";
import css from "./MoodLabel.css?raw";

it("shows neutral for missing or invalid server moods", () => {
  const { rerender } = render(<MoodLabel />);
  expect(screen.getByText("Mood · Neutral")).toHaveAttribute("data-icon", "neutral");
  rerender(<MoodLabel mood={"unrecognised" as Mood} />);
  expect(screen.getByText("Mood · Neutral")).toHaveAttribute("data-mood", "neutral");
});

it("keeps seven distinct readable text and bubble pairs in each theme", () => {
  const moods = ["warm", "proud", "guarded", "neutral", "amused", "angry", "bitter"] as const;
  const seen = Array.from({ length: 4 }, () => new Set<string>());
  function luminance(hex: string) {
    return hex.match(/[a-f0-9]{2}/gi)!.reduce((sum, part, index) => {
      const c = parseInt(part, 16) / 255;
      return sum + [0.2126, 0.7152, 0.0722][index] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    }, 0.05);
  }
  for (const mood of moods) {
    const { container, unmount } = render(<MoodLabel mood={mood} />);
    expect(container.firstChild).toHaveAttribute("data-mood", mood);
    const rule = css.split('[data-mood="' + mood + '"]')[1].split("}")[0];
    const colors = rule.match(/#[a-f0-9]{6}/gi)!;
    expect(colors).toHaveLength(4);
    colors.forEach((color, i) => seen[i].add(color.toLowerCase()));
    const [light, dark, paper, midnight] = colors.map(luminance);
    expect(paper / light).toBeGreaterThanOrEqual(4.5);
    expect(dark / midnight).toBeGreaterThanOrEqual(4.5);
    unmount();
  }
  for (const values of seen) expect(values.size).toBe(7);
});
