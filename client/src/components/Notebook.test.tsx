import { useState } from "react";
import type { ChatMessage } from "../types/dialogue";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Notebook } from "./Notebook";
import { comicArtwork } from "./comicArtwork";
import { downloadTranscript } from "../transcript";

vi.mock("../transcript", () => ({ downloadTranscript: vi.fn() }));

const props = { large: false, bookmark: 0, onBookmark: vi.fn(), returnLabel: "Return to messages", onReturn: vi.fn() };

it("offers a way back from an empty notebook without inventing dialogue", async () => {
  render(<Notebook {...props} messages={[]} topics={[]} />);
  expect(screen.getByText(/when the interview begins/)).toBeVisible();
  expect(screen.queryByRole("list")).toBeNull();
  // Nothing to download yet (#188)
  expect(screen.queryByRole("button", { name: /Download transcript/ })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Return to messages" }));
  expect(props.onReturn).toHaveBeenCalledOnce();
});

it("preserves every speaker, topic and long caption in both views", async () => {
  const line = "A long line of dialogue. ".repeat(40).trim();
  const messages = [
    { id: "a", speaker: "user" as const, text: "How did it begin?" },
    { id: "b", speaker: "mwn" as const, text: line, mood: "warm" as const, nodeId: "founding_start" },
  ];
  render(<Notebook {...props} large messages={messages} topics={["intro", "founding"]} />);
  expect(screen.getByText(/Founding National Allied/)).toBeVisible();
  expect(screen.getByRole("list")).toHaveAttribute("data-large", "true");
  expect(screen.getAllByAltText("")[0].getAttribute("src")).toContain("reporter-eyes.webp");
  expect(screen.getAllByAltText("")[1].getAttribute("src")).toContain("malcolm-welcome.webp");
  for (const view of ["Comic", "Transcript"]) {
    await userEvent.click(screen.getByRole("button", { name: view }));
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("You");
    expect(items[1]).toHaveTextContent("The Major");
    if (view === "Comic") expect(items[1]).toHaveClass("wide");
    expect(within(items[0]).getByText(messages[0].text)).toBeVisible();
    expect(within(items[1]).getByText(line)).toBeVisible();
  }
  expect(screen.queryAllByAltText("")).toHaveLength(0);
  expect(screen.getByText(/Mood · warm/)).toBeVisible();
});


it("#188: downloads the conversation as a text file from either view", async () => {
  const messages = [
    { id: "a", speaker: "user" as const, text: "Were you in the army?" },
    { id: "b", speaker: "mwn" as const, text: "Cavalry, mind you.", nodeId: "military_start" },
  ];
  render(<Notebook {...props} messages={messages} topics={["intro", "military"]} />);

  await userEvent.click(screen.getByRole("button", { name: "Download transcript (.txt)" }));
  expect(downloadTranscript).toHaveBeenCalledExactlyOnceWith(messages, ["intro", "military"]);

  await userEvent.click(screen.getByRole("button", { name: "Transcript" }));
  expect(screen.getByRole("button", { name: "Download transcript (.txt)" })).toBeVisible();
});

it("pages one chronological history, keeps the bookmark and downloads every message", async () => {
  const user = userEvent.setup();
  const messages = Array.from({ length: 23 }, (_, i) => ({
    id: String(i), speaker: i % 2 ? "user" as const : "mwn" as const, text: `Message number ${i}`,
  }));
  function Reader({ history }: { history: ChatMessage[] }) {
    const [bookmark, setBookmark] = useState(0);
    return <Notebook {...props} bookmark={bookmark} onBookmark={setBookmark} messages={history} topics={[]} />;
  }
  const { rerender } = render(<Reader history={messages} />);
  const button = (name: string) => screen.getByRole("button", { name });
  const captions = () => screen.getAllByRole("listitem").map(item => item.querySelector("p")?.textContent);
  const texts = messages.map(message => message.text);

  expect(button("Previous")).toHaveAttribute("aria-disabled", "true");
  const checkSpeakers = () => {
    for (const item of screen.getAllByRole("listitem")) {
      const image = within(item).getByAltText("");
      const source = image.getAttribute("src");
      if (item.textContent?.includes("You")) expect(source).toMatch(/\/reporter[-.]/);
      else expect(source).toMatch(/\/(malcolm-|desk-|editor\.)/);
    }
  };
  checkSpeakers();
  const read = captions();
  expect(read).toEqual(texts.slice(0, 3));
  for (let i = 2; i <= 6; i++) {
    await user.click(button("Next"));
    expect(screen.getByRole("status")).toHaveTextContent(`Page ${i} of 6`);
    expect(captions()).toHaveLength(4);
    checkSpeakers();
    read.push(...captions());
  }
  expect(read).toEqual(texts);
  await user.keyboard("{Enter}");
  expect(button("Next")).toHaveFocus();
  expect(button("Next")).toHaveAttribute("aria-disabled", "true");
  await user.click(button("Previous"));
  expect(captions()).toEqual(texts.slice(15, 19));

  await user.click(button("Transcript"));
  expect(captions()).toEqual(texts.slice(10, 20));
  expect(screen.queryAllByAltText("")).toHaveLength(0);
  await user.click(button("Comic"));
  expect(captions()).toEqual(texts.slice(15, 19));
  await user.click(button("Transcript"));
  await user.click(button("Next"));
  expect(captions()).toEqual(texts.slice(20));
  await user.click(button("Previous"));
  await user.click(button("Previous"));
  expect(captions()).toEqual(texts.slice(0, 10));
  await user.click(button("Download transcript (.txt)"));
  expect(downloadTranscript).toHaveBeenLastCalledWith(messages, []);

  await user.click(button("Comic"));
  await user.click(button("Next"));
  const more = [...messages, { id: "23", speaker: "user" as const, text: "New question" }];
  rerender(<Reader history={more} />);
  expect(screen.getByRole("status")).toHaveTextContent("Page 2 of 7");
  expect(captions()).toEqual(texts.slice(3, 7));
  expect(button("Next")).toHaveFocus();
});

it("uses distinct drawings for the interview, reactions, moods and a friendly goodbye", () => {
  const messages: ChatMessage[] = [
    { id: "1", speaker: "mwn", nodeId: "intro_start", text: "Come in.", mood: "warm" },
    { id: "2", speaker: "user", text: "How did you begin?" },
    { id: "3", speaker: "mwn", text: "I remember.", mood: "proud" },
    { id: "4", speaker: "user", text: "And then?" },
    { id: "5", speaker: "mwn", text: "That is personal.", mood: "guarded" },
    { id: "6", speaker: "user", text: "Thank you." },
    { id: "7", speaker: "mwn", text: "Goodbye.", nodeId: "ending_reconciled", mood: "warm" },
  ];
  const art = comicArtwork(messages);
  expect(art.slice(0, 3)).toEqual(comicArtwork(messages.slice(0, 3)));
  expect(art.map(frame => frame.src.split("/").pop())).toEqual([
    "desk-interview.webp", "reporter-eyes.webp", "malcolm-proud.webp",
    "reporter-followup.webp", "malcolm-eyes.webp", "reporter-writing.webp", "desk-handshake.webp",
  ]);
  expect(art.filter(frame => frame.eyes)).toHaveLength(2);
  const curt = { ...messages[6], nodeId: "ending_door_closed", mood: "angry" as const };
  expect(comicArtwork([curt])[0].src).toContain("malcolm-angry.webp");
});
