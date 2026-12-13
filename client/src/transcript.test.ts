import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChatMessage } from "./types/dialogue";
import { downloadTranscript, transcriptFileName, transcriptText } from "./transcript";

/** A short conversation: the opening line, a question and a reply. */
const messages: ChatMessage[] = [
  { id: "1", speaker: "mwn", text: "Come in, come in.", mood: "warm" },
  { id: "2", speaker: "user", text: "Were you in the army?" },
  { id: "3", speaker: "mwn", text: "Cavalry, mind you.", mood: "proud" },
];

/** 11:20 on 13 December 2026, local time. */
const date = new Date(2026, 11, 13, 11, 20);

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Tests for downloading the conversation as a text file (#188).
 */
describe("transcript", () => {
  it("#188: lists every message with who said it, after a heading", () => {
    const text = transcriptText(messages, ["intro", "military"], date);

    expect(text).toBe([
      "The Major's Desk: an interview with Malcolm Wheeler-Nicholson",
      "Downloaded 13 December 2026, 11:20",
      "Topics explored: Army career",
      "",
      "The Major: Come in, come in.",
      "",
      "You: Were you in the army?",
      "",
      "The Major: Cavalry, mind you.",
      "",
    ].join("\n"));
  });

  it("#188: leaves out the topics line when no story topic was explored", () => {
    const text = transcriptText(messages.slice(0, 1), ["intro"], date);

    expect(text).not.toContain("Topics explored");
    expect(text).toContain("The Major: Come in, come in.");
  });

  it("#188: names the file after the local date", () => {
    expect(transcriptFileName(date)).toBe("interview-with-malcolm-wheeler-nicholson-2026-12-13.txt");
    expect(transcriptFileName(new Date(2027, 0, 5))).toBe("interview-with-malcolm-wheeler-nicholson-2027-01-05.txt");
  });

  it("#188: saves the transcript as a plain text file", async () => {
    let saved: Blob | undefined;
    URL.createObjectURL = vi.fn((file: Blob) => { saved = file; return "blob:transcript"; });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.href).toBe("blob:transcript");
      expect(this.download).toMatch(/^interview-with-malcolm-wheeler-nicholson-\d{4}-\d{2}-\d{2}\.txt$/);
    });

    downloadTranscript(messages, ["military"]);

    expect(click).toHaveBeenCalledOnce();
    expect(saved?.type).toBe("text/plain;charset=utf-8");
    expect(await saved?.text()).toContain("You: Were you in the army?");
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:transcript");
    // The temporary link is removed again
    expect(document.querySelector("a[download]")).toBeNull();
  });
});