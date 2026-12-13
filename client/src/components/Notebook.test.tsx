import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Notebook } from "./Notebook";
import { downloadTranscript } from "../transcript";

vi.mock("../transcript", () => ({ downloadTranscript: vi.fn() }));

const props = { large: false, returnLabel: "Return to messages", onReturn: vi.fn() };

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
  expect(screen.getAllByAltText("")[0].getAttribute("src")).toContain("press.jpg");
  for (const view of ["Comic", "Transcript"]) {
    await userEvent.click(screen.getByRole("button", { name: view }));
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("You");
    expect(items[1]).toHaveTextContent("The Major");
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