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
  expect(screen.getByRole("heading", { name: "DC BEFORE THE CAPES." })).toBeVisible();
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
