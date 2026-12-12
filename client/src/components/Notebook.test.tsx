import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Notebook } from "./Notebook";

const props = { large: false, returnLabel: "Return to messages", onReturn: vi.fn() };

it("offers a way back from an empty notebook without inventing dialogue", async () => {
  render(<Notebook {...props} messages={[]} topics={[]} />);
  expect(screen.getByText(/when the interview begins/)).toBeVisible();
  expect(screen.queryByRole("list")).toBeNull();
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
