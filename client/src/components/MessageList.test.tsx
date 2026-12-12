import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChatMessage } from "../types/dialogue";
import { MessageList } from "./MessageList";

/** Sample conversation shared by the tests below. */
const messages: ChatMessage[] = [
  { id: "1", speaker: "mwn", text: "Major Malcolm Wheeler-Nicholson, at your service." },
  { id: "2", speaker: "user", text: "Tell me about the Army." },
  { id: "3", speaker: "mwn", text: "I joined the cavalry as a young man." },
];

/**
 * Tests for the conversation history.
 * Covers keeping earlier messages visible (3.3), labelling who said each message,
 * and the screen reader settings that announce new messages.
 */
describe("MessageList", () => {
  // ---------------------------------------------------------------
  // Test 1: Showing every message in order (3.3)
  // ---------------------------------------------------------------
  it("3.3: shows every message in the order it was said", () => {
    render(<MessageList messages={messages} />);

    // Each message is one item in the list
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);

    // The first and last items match the first and last messages, so the order is kept
    expect(items[0]).toHaveTextContent("at your service");
    expect(items[2]).toHaveTextContent("I joined the cavalry");
  });

  // ---------------------------------------------------------------
  // Test 2: Labelling who said each message
  // ---------------------------------------------------------------
  it("labels each message with who said it", () => {
    render(<MessageList messages={messages} />);
    const items = screen.getAllByRole("listitem");

    // within() limits the search to one list item, so each label is checked
    // against the right message
    expect(within(items[0]).getByText("The Major")).toBeInTheDocument();
    expect(within(items[1]).getByText("You")).toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Test 3: Announcing new messages to screen readers
  // ---------------------------------------------------------------
  it("marks the Major's newest reply as the focus target, instead of reading out every change (#205)", () => {
    render(<MessageList messages={messages} />);

    // ChatWindow moves focus to the newest reply, so an automatic read-out would read it twice
    expect(screen.getByRole("log")).toHaveAttribute("aria-live", "off");
    const latest = document.getElementById("latest-reply");
    expect(latest).toHaveAttribute("tabindex", "-1");
    expect(latest).toHaveTextContent(messages.at(-1)!.text);
  });

  // ---------------------------------------------------------------
  // Test 4: Handling an empty conversation
  // ---------------------------------------------------------------
  it("shows no messages before the conversation starts", () => {
    render(<MessageList messages={[]} />);

    // queryAllBy returns an empty array instead of failing when nothing is found
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);

    // The log itself is still there, ready for the first message
    expect(screen.getByRole("log")).toBeInTheDocument();
  });
});
describe("scrolling to the newest message (#63)", () => {
  const messages = [
    { id: "1", speaker: "mwn" as const, text: "Come in." },
    { id: "2", speaker: "user" as const, text: "Hello, Major." },
  ];

  function mockMotion(reduce: boolean) {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduce && query.includes("reduce") }));
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("scrolls the newest message into view smoothly", () => {
    mockMotion(false);
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(<MessageList messages={messages} />);
    expect(scroll).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
    expect(scroll.mock.contexts.at(-1)).toHaveTextContent("Hello, Major.");
  });

  it("jumps without animation when the user prefers reduced motion", () => {
    mockMotion(true);
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(<MessageList messages={messages} />);
    expect(scroll).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
  });
});
