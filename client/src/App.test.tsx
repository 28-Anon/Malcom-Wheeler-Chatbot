import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";
import { startConversation } from "./api/client";
import { mockStart } from "./test/fixtures";

vi.mock("./api/client");

beforeEach(() => {
  window.history.replaceState(null, "");
  vi.mocked(startConversation).mockReset().mockResolvedValue(mockStart);
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "");
});

it("opens Interview with Enter, and does not start another session after going Back", async () => {
  const user = userEvent.setup();
  render(<App />);
  const start = screen.getByRole("button", { name: "Begin the interview" });
  expect(screen.getByRole("heading", { name: "DC before the capes." })).toBeVisible();
  expect(startConversation).not.toHaveBeenCalled();

  await user.tab();
  expect(start).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(await screen.findByRole("heading", { name: "Malcolm Wheeler-Nicholson" })).toBeVisible();
  expect(startConversation).toHaveBeenCalledTimes(1);

  window.history.back();
  expect(await screen.findByRole("button", { name: "Begin the interview" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Malcolm Wheeler-Nicholson" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Begin the interview" }));
  await waitFor(() => expect(screen.getByRole("heading", { name: "Malcolm Wheeler-Nicholson" })).toBeVisible());
  expect(startConversation).toHaveBeenCalledTimes(1);
});

it("restores the chat view with Back and returns from Notebook without a new session", async () => {
  const user = userEvent.setup();
  render(<App />);
  const click = (name: string) => user.click(screen.getByRole("button", { name }));
  await click("Open notebook");
  expect(startConversation).not.toHaveBeenCalled();
  await click("Back to cover");
  await screen.findByRole("button", { name: "Begin the interview" });
  await click("Begin the interview");
  await screen.findByText(mockStart.node.text);
  await click("Messages");
  await click("Notebook");
  await click("Return to messages");
  expect(await screen.findByRole("log")).toHaveTextContent(mockStart.node.text);
  window.history.back();
  await waitFor(() => expect(screen.getByRole("button", { name: "Interview" })).toHaveAttribute("aria-pressed", "true"));
  expect(screen.getAllByRole("main")).toHaveLength(1);
  expect(startConversation).toHaveBeenCalledTimes(1);
});
