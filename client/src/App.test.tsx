import { StrictMode } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import App from "./App";
import { startConversation } from "./api/client";
import { saveConversation } from "./conversationStorage";
import { mockStart } from "./test/fixtures";

vi.mock("./api/client");

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.mocked(startConversation).mockReset().mockResolvedValue(mockStart);
});
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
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

it("opens Messages directly and reuses the same conversation from either cover button", async () => {
  const user = userEvent.setup();
  render(<StrictMode><App /></StrictMode>);
  const click = (name: string) => user.click(screen.getByRole("button", { name }));
  await click("Open messages");
  expect(window.location.pathname).toBe("/messages");
  expect(await screen.findByRole("log")).toHaveTextContent(mockStart.node.text);
  expect(screen.queryByText(/dramati[sz]ed chat/i)).not.toBeInTheDocument();
  window.history.back();
  await screen.findByRole("button", { name: "Begin the interview" });
  await click("Begin the interview");
  expect(await screen.findByRole("blockquote")).toHaveTextContent(mockStart.node.text);
  await click("The Major’s Desk — Home");
  await click("Open messages");
  expect(screen.getByRole("log")).toHaveTextContent(mockStart.node.text);
  expect(startConversation).toHaveBeenCalledTimes(1);
});

it("restores the chat view with Back and returns from Notebook without a new session", async () => {
  const user = userEvent.setup();
  render(<App />);
  const click = (name: string) => user.click(screen.getByRole("button", { name }));
  await click("Notebook");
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

it("uses the saved Appearance choices for the header toggle and keeps other preferences", async () => {
  const user = userEvent.setup();
  window.history.replaceState({ majorDeskView: "appearance", from: "settings" }, "");
  const { unmount } = render(<App />);
  await user.click(screen.getByRole("radio", { name: "Largest (24 px)" }));
  await user.click(screen.getByRole("radio", { name: "Reduce motion" }));
  await user.click(screen.getByRole("radio", { name: "Dark" }));
  expect(document.documentElement.style.fontSize).toBe("24px");
  expect(document.documentElement.style.colorScheme).toBe("dark");
  unmount();
  render(<App />);
  expect(screen.getByRole("radio", { name: "Largest (24 px)" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
  await user.click(screen.getByRole("button", { name: "Switch to light mode" }));
  expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Reduce motion" })).toBeChecked();
  expect(document.documentElement.style.fontSize).toBe("24px");
  await user.click(screen.getByRole("button", { name: "Switch to dark mode" }));
  expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
});

it("keeps a Messages draft through Settings, Home, Back and Privacy", async () => {
  const user = userEvent.setup();
  render(<App />);
  const click = (name: string) => user.click(screen.getByRole("button", { name }));
  await click("Begin the interview");
  await screen.findByText(mockStart.node.text);
  await click("Messages");
  await user.type(screen.getByPlaceholderText("Ask a question…"), "My draft");
  await click("Profile menu");
  // jsdom does not expose the native popover in its accessibility tree.
  await user.click(screen.getByText("Settings"));
  expect(screen.getByRole("heading", { name: "Settings" })).toHaveFocus();
  await click("The Major’s Desk — Home");
  expect(screen.getByRole("button", { name: "Begin the interview" })).toBeVisible();
  window.history.back();
  await screen.findByRole("heading", { name: "Settings" });
  await click("Privacy policy");
  // The real policy, not a placeholder (#107)
  expect(screen.getByRole("heading", { name: "What we collect" })).toBeVisible();
  expect(screen.getByText(/No cookies, analytics, adverts or tracking/)).toBeVisible();
  await click("Back to settings");
  await screen.findByRole("heading", { name: "Settings" });
  await click("Back to messages");
  expect(await screen.findByRole("textbox")).toHaveValue("My draft");
  expect(startConversation).toHaveBeenCalledOnce();
});

it.each([
  ["/account", "Account"],
  ["/settings", "Settings"],
  ["/appearance", "Appearance"],
  ["/privacy", "Privacy policy"],
])("marks the exact reader page on a direct visit to %s", (path, title) => {
  window.history.replaceState(null, "", path);
  const { container } = render(<App />);
  expect(screen.getByRole("button", { name: "Notebook" })).not.toHaveAttribute("aria-current");
  expect(screen.getByRole("button", { name: "Profile menu" })).toHaveAttribute("aria-current", "true");
  expect(container.querySelector('.reader-menu [aria-current="page"]')).toHaveTextContent(title);
  expect(container.querySelector('.reader-grid nav [aria-current="page"]')).toHaveTextContent(title);
  expect(startConversation).not.toHaveBeenCalled();
});

it("moves the current marker between the chat tabs and Notebook, including Back and Forward", async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, "", "/messages");
  render(<App />);
  const button = (name: string) => screen.getByRole("button", { name });
  await screen.findByRole("log");
  expect(button("Messages")).toHaveAttribute("aria-current", "page");
  expect(button("Interview")).not.toHaveAttribute("aria-current");
  expect(button("Notebook")).not.toHaveAttribute("aria-current");
  await user.click(button("Interview"));
  expect(window.location.pathname).toBe("/interview");
  expect(button("Interview")).toHaveAttribute("aria-current", "page");
  expect(button("Messages")).not.toHaveAttribute("aria-current");
  await user.click(button("Notebook"));
  expect(button("Notebook")).toHaveAttribute("aria-current", "page");
  window.history.back();
  await waitFor(() => expect(button("Interview")).toHaveAttribute("aria-current", "page"));
  expect(button("Notebook")).not.toHaveAttribute("aria-current");
  window.history.forward();
  await waitFor(() => expect(button("Notebook")).toHaveAttribute("aria-current", "page"));
  expect(startConversation).toHaveBeenCalledOnce();
});

it("shows the saved transcript on a direct Notebook visit without starting another chat", () => {
  saveConversation({ sessionId: "saved", messages: [{ id: "1", speaker: "mwn", text: mockStart.node.text }] });
  window.history.replaceState(null, "", "/notebook");
  render(<App />);
  expect(screen.getByText(mockStart.node.text)).toBeVisible();
  expect(screen.getByRole("button", { name: "Notebook" })).toHaveAttribute("aria-current", "page");
  expect(startConversation).not.toHaveBeenCalled();
});
