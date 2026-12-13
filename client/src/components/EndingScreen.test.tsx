import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { mockEnding } from "../test/fixtures";
import { EndingScreen } from "./EndingScreen";

/**
 * Tests for the ending screen.
 * Covers showing the closing line, listing the topics the user explored,
 * and starting a new conversation (3.1).
 */
describe("EndingScreen", () => {
  // ---------------------------------------------------------------
  // Test 1: Showing Wheeler-Nicholson's closing line
  // ---------------------------------------------------------------
  it("shows Wheeler-Nicholson's closing line", () => {
    render(<EndingScreen ending={mockEnding.node} state={mockEnding.state} onRestart={() => {}} />);

    // The closing line from the mock data appears on screen
    expect(screen.getByText(mockEnding.node.text)).toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Test 2: Listing explored topics with readable names
  // ---------------------------------------------------------------
  it("lists the topics the user explored using readable names", () => {
    render(<EndingScreen ending={mockEnding.node} state={mockEnding.state} onRestart={() => {}} />);

    // mockEnding visited "military", "founding" and "downfall".
    // The screen should show the readable names, not the internal ids.
    expect(screen.getByText("Army career")).toBeInTheDocument();
    expect(screen.getByText("Founding National Allied")).toBeInTheDocument();
    expect(screen.getByText("Losing the company")).toBeInTheDocument();
    expect(screen.queryByText("military")).not.toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Test 3: Handling a conversation where no topics were explored
  // ---------------------------------------------------------------
  it("shows a message when no topics were explored", () => {
    // Copy the mock state but with an empty topic list.
    // The ... (spread) copies every other field unchanged.
    const noTopics = { ...mockEnding.state, topicsVisited: [] };
    render(<EndingScreen ending={mockEnding.node} state={noTopics} onRestart={() => {}} />);

    expect(screen.getByText("You did not explore any topics this time.")).toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Test 4: Starting a new conversation (3.1)
  // ---------------------------------------------------------------
  it("3.1: lets the user start a new conversation", async () => {
    const onRestart = vi.fn();
    render(<EndingScreen ending={mockEnding.node} state={mockEnding.state} onRestart={onRestart} />);

    await userEvent.click(screen.getByRole("button", { name: "Start a new interview" }));

    // Clicking once calls onRestart exactly once
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

    // ---------------------------------------------------------------
  // The conversation is read in the comic, not repeated above the ending
  // ---------------------------------------------------------------
  it("offers the comic instead of repeating the conversation", async () => {
    const onReadComic = vi.fn();
    const messages = [
      { id: "1", speaker: "mwn" as const, text: "Come in, come in." },
      { id: "2", speaker: "user" as const, text: "Goodbye, Major." },
      { id: "3", speaker: "mwn" as const, text: mockEnding.node.text },
    ];
    render(<EndingScreen ending={mockEnding.node} state={mockEnding.state} messages={messages}
      onReadComic={onReadComic} onRestart={() => {}} />);

    expect(screen.queryByRole("log", { name: "Conversation" })).not.toBeInTheDocument();
    expect(screen.queryByText("Goodbye, Major.")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Read your comic" }));
    expect(onReadComic).toHaveBeenCalledTimes(1);
  });

  it("has no comic to read when there are no messages", () => {
    render(<EndingScreen ending={mockEnding.node} state={mockEnding.state} onRestart={() => {}} />);
    expect(screen.queryByRole("button", { name: "Read your comic" })).not.toBeInTheDocument();
  });
});
it.each([
  ["ending_reconciled", "Reconciled"],
  ["ending_unfinished", "Unfinished business"],
  ["ending_door_closed", "Door closed"],
  ["ending_curt", "A short farewell"],
  ["ending_almost", "Almost there"],
])("shows the server ending %s and lets readers pause the GIF", async (id, title) => {
  render(<EndingScreen ending={{ ...mockEnding.node, id }} state={mockEnding.state} onRestart={() => {}} />);
  expect(screen.getByRole("heading", { name: title })).toHaveFocus();
  const image = screen.getByRole("img");
  expect(image.getAttribute("src")).toContain(".gif");
  await userEvent.click(screen.getByRole("button", { name: "Pause animation" }));
  expect(image.getAttribute("src")).toContain(".png");
});