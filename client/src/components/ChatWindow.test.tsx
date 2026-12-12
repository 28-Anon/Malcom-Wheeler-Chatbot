import { StrictMode } from "react";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSessionId, resumeConversation, sendChoice, sendQuestion, startConversation } from "../api/client";
import { loadConversation, saveConversation } from "../conversationStorage";
import { mockEnding, mockStart } from "../test/fixtures";
import type { DialogueResponse } from "../types/dialogue";
import { ChatWindow as Conversation, type DeskView } from "./ChatWindow";
import { useState } from "react";
import { usePreferences } from "../usePreferences";
import { ApiError } from "../api/errors";

// Isolate the conversation from browser history. App.test.tsx covers Back and Forward.
function ChatWindow() {
  const [view, setView] = useState<DeskView>("interview");
  const display = usePreferences();
  return <Conversation started view={view} navigate={setView} display={display} />;
}

// Replace the real API functions with fakes, so each test controls what the "server" returns
vi.mock("../api/client");
// Skip Malcolm's thinking delay so tests don't wait (the delay has its own tests in thinking.test.ts)
vi.mock("../thinking", () => ({ thinkingTime: () => 0, waitToThink: () => Promise.resolve() }));

/** A normal reply that is not the ending, used to check the conversation carries on. */
const mockReply: DialogueResponse = {
  node: { id: "military_01", text: "I joined the cavalry as a young man.", mood: "proud", type: "line" },
  choices: [{ id: "a", text: "What happened next?" }],
  state: { ...mockStart.state, topicsVisited: ["military"] },
};

/**
 * Tests for the main conversation screen, with the API replaced by fakes.
 * Covers the opening (1.1, 1.2), choices and typed questions (1.3, 2.1),
 * the conversation history (3.3), the ending and restart (3.1)
 * and the server being unreachable.
 */
describe("ChatWindow", () => {
  // Before every test: clear any fakes set by earlier tests,
  // then make the fake server return the opening by default
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(startConversation).mockResolvedValue(mockStart);
  });

  // ---------------------------------------------------------------
  // Test 1: Loading the opening line and suggested questions (1.1, 1.2)
  // ---------------------------------------------------------------
  it("1.1, 1.2: shows the opening line and suggested questions", async () => {
    render(<ChatWindow />);

    // While waiting for the server, a loading message is shown
    expect(screen.getByRole("status")).toHaveTextContent("The Major is typing…");

    // findBy waits for the element to appear (getBy would fail straight away)
    expect(await screen.findByText(mockStart.node.text)).toBeInTheDocument();

    // Every suggested question from the opening is shown as a button
    for (const choice of mockStart.choices) {
      expect(screen.getByRole("button", { name: choice.text })).toBeInTheDocument();
    }
  });

  // ---------------------------------------------------------------
  // Test 2: Picking a choice adds to the history (1.3, 3.3)
  // ---------------------------------------------------------------
  it("3.3: picking a choice adds the user's message and the reply to the history", async () => {
    vi.mocked(sendChoice).mockResolvedValue(mockReply);
    const user = userEvent.setup();
    render(<ChatWindow />);

    // Wait for the opening, then click the first suggested question
    await user.click(await screen.findByRole("button", { name: "Tell me about your time in the Army." }));

    // The reply appears, and the choice's id (not its text) was sent to the server
    expect(await screen.findByText(mockReply.node.text)).toBeInTheDocument();
    expect(sendChoice).toHaveBeenCalledExactlyOnceWith("a");

    // History now has three messages: the opening, the user's choice and the reply
    await user.click(screen.getByRole("button", { name: "Messages" }));
    expect(within(screen.getByRole("log", { name: "Conversation" })).getAllByRole("listitem")).toHaveLength(3);

    // The old choices are replaced by the reply's choices
    expect(screen.getByRole("button", { name: "What happened next?" })).toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Test 3: Asking a typed question (2.1)
  // ---------------------------------------------------------------
  it("2.1: sends a typed question and shows the reply", async () => {
    vi.mocked(sendQuestion).mockResolvedValue(mockReply);
    const user = userEvent.setup();
    render(<ChatWindow />);
    await screen.findByText(mockStart.node.text);

    await user.click(screen.getByRole("button", { name: "Ask your own question" }));
    await user.type(screen.getByLabelText("Your question"), "Tell me about the cavalry{Enter}");

    expect(sendQuestion).toHaveBeenCalledExactlyOnceWith("Tell me about the cavalry");
    expect(await screen.findByText(mockReply.node.text)).toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Test 4: Reaching the ending and starting again (3.1)
  // ---------------------------------------------------------------
  it("3.1: shows the ending screen and can start a new conversation", async () => {
    vi.mocked(sendChoice).mockResolvedValue(mockEnding);
    const user = userEvent.setup();
    render(<ChatWindow />);

    // Picking a choice that leads to the ending switches to the ending screen
    await user.click(await screen.findByRole("button", { name: "Tell me about your time in the Army." }));
    expect(await screen.findByRole("heading", { name: "The interview is over" })).toBeInTheDocument();

    // The conversation stays visible above the summary (issue #64)
    const history = screen.getByRole("log", { name: "Conversation" });
    expect(history).toHaveTextContent(mockStart.node.text);
    expect(history).toHaveTextContent("Tell me about your time in the Army.");

    // Restarting goes back to the opening line
    await user.click(screen.getByRole("button", { name: "Start a new interview" }));
    expect(await screen.findByText(mockStart.node.text)).toBeInTheDocument();

    // The server was asked for an opening twice: once on load and once on restart
    expect(startConversation).toHaveBeenCalledTimes(2);
  });

  // ---------------------------------------------------------------
  // Test 5: Server unreachable, then retrying
  // ---------------------------------------------------------------
  // ---------------------------------------------------------------
  // End button (3.1, issue #41): Malcolm asks to confirm, then the ending is shown
  // ---------------------------------------------------------------
  it.each(["Interview", "Messages"])("3.1: the End button in the %s view ends the conversation", async (view) => {
    const user = userEvent.setup();
    const goodbye: DialogueResponse = {
      node: { id: "ending_goodbye", text: "Is that everything, then?", mood: "neutral", type: "line" },
      choices: [
        { id: "a", text: "Thank you for your time, Major." },
        { id: "d", text: "Actually, I have more questions." },
      ],
      state: mockStart.state,
    };
    vi.mocked(sendQuestion).mockResolvedValue(goodbye);
    vi.mocked(sendChoice).mockResolvedValue(mockEnding);
    render(<ChatWindow />);
    await screen.findByRole("button", { name: "End conversation" });
    if (view === "Messages") await user.click(screen.getByRole("button", { name: "Messages" }));

    await user.click(screen.getByRole("button", { name: "End conversation" }));
    expect(sendQuestion).toHaveBeenCalledWith("goodbye");

    await user.click(await screen.findByRole("button", { name: "Thank you for your time, Major." }));
    expect(await screen.findByRole("heading", { name: "The interview is over" })).toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Topics tracker updates as topics are visited (3.2, issue #66)
  // ---------------------------------------------------------------
  it("3.2: the topics tracker updates when a new topic is reached", async () => {
    const user = userEvent.setup();
    vi.mocked(sendChoice).mockResolvedValue(mockReply);
    render(<ChatWindow />);
    expect(await screen.findByRole("heading", { name: /Topics discovered\s*0 of 5/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: mockStart.choices[0].text }));

    expect(await screen.findByRole("heading", { name: /1 of 5/ })).toBeInTheDocument();
    expect(screen.getByText("Army career")).toBeInTheDocument();
  });

  it("shows an error when the server cannot be reached, and can try again", async () => {
    // The first call fails as if the network were down. Later calls use the default from beforeEach.
    vi.mocked(startConversation).mockRejectedValueOnce(new Error("Network down"));
    const user = userEvent.setup();
    render(<ChatWindow />);

    // role="alert" is what screen readers announce straight away
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);

    // Try again calls the server a second time, which now succeeds
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(mockStart.node.text)).toBeInTheDocument();

    // The error message has gone
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Clear errors and a start instruction (#67, #97)
  // ---------------------------------------------------------------
  it("#67: offers a new conversation when the server no longer has this one (404)", async () => {
    const user = userEvent.setup();
    vi.mocked(sendChoice).mockRejectedValueOnce(new ApiError(404, "Conversation not found. Please start a new one."));
    render(<ChatWindow />);
    await user.click(await screen.findByRole("button", { name: mockStart.choices[0].text }));

    expect(await screen.findByRole("alert")).toHaveTextContent("This conversation has expired.");
    expect(screen.queryByText(/could not reach the server/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Start a new conversation" }));
    expect(startConversation).toHaveBeenCalledTimes(2);
    expect(await screen.findByText(mockStart.node.text)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("#67: when a reply can't be sent, says so and takes the unsent message back out", async () => {
    const user = userEvent.setup();
    vi.mocked(sendChoice).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<ChatWindow />);
    await user.click(await screen.findByRole("button", { name: "Messages" }));
    await user.click(await screen.findByRole("button", { name: mockStart.choices[0].text }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not reach the server. Check your internet connection, then send your reply again.",
    );
    const log = screen.getByRole("log", { name: "Conversation" });
    expect(within(log).getAllByRole("listitem")).toHaveLength(1);
    // The choices are still there, so the user can simply send again
    expect(screen.getByRole("button", { name: mockStart.choices[0].text })).toBeEnabled();
  });

  it("#97: shows a short instruction before the first reply, then hides it", async () => {
    const user = userEvent.setup();
    vi.mocked(sendChoice).mockResolvedValue(mockReply);
    render(<ChatWindow />);
    expect(await screen.findByText(/Choose a question below, or press “Ask your own question”/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: mockStart.choices[0].text }));
    await screen.findByText(mockReply.node.text);
    expect(screen.queryByText(/Choose a question below/)).not.toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Keyboard and screen-reader navigation (#205)
  // ---------------------------------------------------------------
  it("#205: the first Tab stop is a skip link that moves focus to the Major's reply", async () => {
    const user = userEvent.setup();
    render(<ChatWindow />);
    await screen.findByText(mockStart.node.text);
    (document.activeElement as HTMLElement | null)?.blur();

    await user.tab();
    const skip = screen.getByRole("link", { name: "Skip to conversation" });
    expect(skip).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(document.getElementById("latest-reply")).toHaveFocus();
    expect(document.getElementById("latest-reply")).toHaveTextContent(mockStart.node.text);
  });

  it("#205: in the Interview view, choosing a reply moves focus to the new reply, then Tab reaches the choices", async () => {
    const user = userEvent.setup();
    vi.mocked(sendChoice).mockResolvedValue(mockReply);
    render(<ChatWindow />);
    // The opening line is focused when the interview opens
    await waitFor(() => expect(document.getElementById("latest-reply")).toHaveFocus());

    await user.tab();
    expect(screen.getByRole("button", { name: mockStart.choices[0].text })).toHaveFocus();
    await user.keyboard("{Enter}");

    await waitFor(() => expect(document.getElementById("latest-reply")).toHaveTextContent(mockReply.node.text));
    expect(document.getElementById("latest-reply")).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: mockReply.choices[0].text })).toHaveFocus();
  });

  it("#205: the choices group says how many options there are", async () => {
    render(<ChatWindow />);
    const group = await screen.findByRole("group", { name: "What will you ask next?" });
    expect(group).toHaveAccessibleDescription(`${mockStart.choices.length} options`);
  });

  it("mounts one Messages page and opens only one session under StrictMode", async () => {
    render(<StrictMode><ChatWindow /></StrictMode>);
    await userEvent.click(screen.getByRole("button", { name: "Messages" }));
    const page = within(screen.getByRole("main"));
    expect(page.getByText("The Major’s Desk")).toBeVisible();
    expect(page.getByText("Messages")).toBeVisible();
    expect(page.getByRole("heading", { name: "At the Publisher’s Desk" })).toBeVisible();
    expect(page.getByRole("heading", { name: "Malcolm Wheeler-Nicholson" })).toBeVisible();
    expect(await page.findByText(mockStart.node.text)).toBeVisible();
    expect(startConversation).toHaveBeenCalledTimes(1);
    // Focus moves to each new reply instead of an automatic read-out, so replies are read once (#205)
    expect(page.getByRole("log")).toHaveAttribute("aria-live", "off");
    expect(page.getByRole("textbox", { name: "Your question" })).toHaveAttribute("placeholder", "Ask a question…");
  });

  it.each(["preset", "typed"])("blocks both controls during a %s request and preserves the log", async (path) => {
    const user = userEvent.setup();
    let resolve!: (reply: DialogueResponse) => void;
    const promise = new Promise<DialogueResponse>((done) => { resolve = done; });
    vi.mocked(sendChoice).mockReturnValue(promise);
    vi.mocked(sendQuestion).mockReturnValue(promise);
    render(<ChatWindow />);
    await user.click(screen.getByRole("button", { name: "Messages" }));
    const choice = await screen.findByRole("button", { name: mockStart.choices[0].text });
    const log = screen.getByRole("log");
    const input = screen.getByRole("textbox");
    const typed = "What was your childhood like?";
    await user.type(input, typed);
    const send = screen.getByRole("button", { name: "Send" });
    if (path === "preset") await user.click(choice);
    else await user.keyboard("{Enter}");

    expect(screen.getByRole("status")).toHaveTextContent("The Major is typing…");
    expect(screen.getByRole("img", { name: /thinking/ })).toBeInTheDocument();
    expect(input).toBeDisabled();
    expect(send).toBeDisabled();
    expect(choice).toBeDisabled();
    await user.click(choice);
    await user.click(send);
    await user.keyboard("{Enter}");
    expect(sendChoice).toHaveBeenCalledTimes(path === "preset" ? 1 : 0);
    expect(sendQuestion).toHaveBeenCalledTimes(path === "typed" ? 1 : 0);

    await act(async () => resolve(mockReply));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("log")).toBe(log);
    const items = within(log).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent(mockStart.node.text);
    expect(items[1]).toHaveTextContent(path === "typed" ? typed : mockStart.choices[0].text);
    expect(items[2]).toHaveTextContent(mockReply.node.text);
    expect(items[0]).toHaveAttribute("data-mood", "neutral");
    expect(items[1]).not.toHaveAttribute("data-mood");
    expect(items[2]).toHaveAttribute("data-mood", "proud");
    expect(within(items[2]).getByText("Mood · Proud")).toHaveAttribute("data-icon", "smile");
    // Focus moves to the Major's new reply, so a screen reader reads it and one Tab reaches the choices (#205)
    expect(document.getElementById("latest-reply")).toHaveFocus();
    expect(document.getElementById("latest-reply")).toHaveTextContent(mockReply.node.text);
    const portrait = screen.getByRole("img", { name: /proud/ });
    expect(portrait).toHaveAttribute("src", expect.stringContaining("vintage-portrait.gif"));
    expect(portrait.closest("picture")?.querySelector("source")).toHaveAttribute(
      "media", "(prefers-reduced-motion: reduce)",
    );
  });

  it("offers a retry when restarting fails and clears the old session", async () => {
    const user = userEvent.setup();
    vi.mocked(sendChoice).mockResolvedValue(mockEnding);
    render(<ChatWindow />);
    await user.click(await screen.findByRole("button", { name: mockStart.choices[0].text }));
    expect(screen.getByRole("main")).toHaveTextContent(mockEnding.node.text);
    vi.mocked(startConversation).mockRejectedValueOnce(new Error("Network down"));
    await user.click(screen.getByRole("button", { name: "Start a new interview" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(mockStart.node.text)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Messages" }));
    expect(within(screen.getByRole("log", { name: "Conversation" })).getAllByRole("listitem")).toHaveLength(1);
  });


  // ---------------------------------------------------------------
  // Carrying on after a refresh (req 3.5)
  // ---------------------------------------------------------------
  /** A conversation saved before a refresh: the opening, the user's choice and Malcolm's reply. */
  const savedMessages = [
    { id: "1", speaker: "mwn" as const, text: mockStart.node.text },
    { id: "2", speaker: "user" as const, text: mockStart.choices[0].text },
    { id: "3", speaker: "mwn" as const, text: mockReply.node.text },
  ];

  it("3.5: carries on a saved conversation after a refresh", async () => {
    saveConversation({ sessionId: "abc-123", messages: savedMessages });
    vi.mocked(resumeConversation).mockResolvedValue(mockReply);
    const user = userEvent.setup();
    render(<ChatWindow />);

    // The server's current line and choices come back, with no new conversation started
    expect(await screen.findByRole("button", { name: mockReply.choices[0].text })).toBeInTheDocument();
    expect(resumeConversation).toHaveBeenCalledExactlyOnceWith("abc-123");
    expect(startConversation).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: /1 of 5/ })).toBeInTheDocument();

    // The history from before the refresh is back
    await user.click(screen.getByRole("button", { name: "Messages" }));
    const items = within(screen.getByRole("log", { name: "Conversation" })).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[1]).toHaveTextContent(mockStart.choices[0].text);
  });

  it("3.5: starts a new conversation with a note when the server no longer has the saved one", async () => {
    saveConversation({ sessionId: "gone", messages: savedMessages });
    vi.mocked(resumeConversation).mockRejectedValue(new ApiError(404, "Conversation not found. Please start a new one."));
    vi.mocked(getSessionId).mockReturnValue("new-id");
    render(<ChatWindow />);

    expect(await screen.findByText("Your last conversation couldn't be restored, so here's a fresh start.")).toBeInTheDocument();
    expect(screen.getByText(mockStart.node.text)).toBeInTheDocument();
    expect(startConversation).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    // The old conversation is replaced by the new one
    expect(loadConversation()).toEqual({ sessionId: "new-id", messages: [expect.objectContaining({ text: mockStart.node.text })] });
  });

  it("3.5: keeps the saved conversation when the server can't be reached, and Try again carries it on", async () => {
    saveConversation({ sessionId: "abc-123", messages: savedMessages });
    vi.mocked(resumeConversation).mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValue(mockReply);
    const user = userEvent.setup();
    render(<ChatWindow />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);
    expect(loadConversation()?.sessionId).toBe("abc-123");

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: mockReply.choices[0].text })).toBeInTheDocument();
    expect(resumeConversation).toHaveBeenCalledTimes(2);
    expect(startConversation).not.toHaveBeenCalled();
  });

  it("3.5: saves the conversation after each reply and forgets it when it ends", async () => {
    vi.mocked(getSessionId).mockReturnValue("abc-123");
    vi.mocked(sendChoice).mockResolvedValueOnce(mockReply).mockResolvedValueOnce(mockEnding);
    const user = userEvent.setup();
    render(<ChatWindow />);

    await user.click(await screen.findByRole("button", { name: mockStart.choices[0].text }));
    await screen.findByText(mockReply.node.text);
    expect(loadConversation()).toEqual({
      sessionId: "abc-123",
      messages: [
        expect.objectContaining({ speaker: "mwn", text: mockStart.node.text }),
        expect.objectContaining({ speaker: "user", text: mockStart.choices[0].text }),
        expect.objectContaining({ speaker: "mwn", text: mockReply.node.text }),
      ],
    });

    // Reaching the ending clears it, so refreshing the ending screen starts a new conversation
    await user.click(screen.getByRole("button", { name: mockReply.choices[0].text }));
    expect(await screen.findByRole("heading", { name: "The interview is over" })).toBeInTheDocument();
    expect(loadConversation()).toBeNull();
  });

  it("#165: appearance choices apply to the whole page and are kept after a refresh", async () => {
    localStorage.clear();
    const user = userEvent.setup();
    const { unmount } = render(<ChatWindow />);
    expect(await screen.findByText(mockStart.node.text)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Appearance" }));
    await user.click(screen.getByRole("radio", { name: "Largest (24 px)" }));
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    expect(document.documentElement.style.fontSize).toBe("24px");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    unmount();

    // A fresh mount stands in for a page refresh
    render(<ChatWindow />);
    expect(await screen.findByText(mockStart.node.text)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Appearance" }));
    expect(screen.getByRole("radio", { name: "Largest (24 px)" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
    localStorage.clear();
    document.documentElement.removeAttribute("style");
  });
});
