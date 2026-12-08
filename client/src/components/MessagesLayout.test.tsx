import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ChatMessage } from "../types/dialogue";
import { MessagesLayout } from "./MessagesLayout";

/** A short conversation shared by the tests below. */
const messages: ChatMessage[] = [
  { id: "1", speaker: "mwn", text: "Come in, come in." },
  { id: "2", speaker: "user", text: "Hello, Major." },
];

describe("MessagesLayout (#144)", () => {
  it("shows Malcolm Wheeler-Nicholson's name as the page heading", () => {
    render(<MessagesLayout messages={messages} />);
    expect(screen.getByRole("heading", { level: 1, name: "Malcolm Wheeler-Nicholson" })).toBeInTheDocument();
  });

  it("renders a single main landmark for the page", () => {
    render(<MessagesLayout messages={messages} />);
    expect(screen.getAllByRole("main")).toHaveLength(1);
  });

  it("shows every message passed in, in order", () => {
    render(<MessagesLayout messages={messages} />);
    const items = within(screen.getByRole("log", { name: "Conversation" })).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Come in, come in.");
    expect(items[1]).toHaveTextContent("Hello, Major.");
  });

  it("displays the portrait, status, suggested replies and question input it is given", () => {
    render(
      <MessagesLayout
        messages={messages}
        portrait={<img alt="Portrait of the Major" />}
        status={<p role="status">The Major is typing…</p>}
        suggestedReplies={<button type="button">What happened next?</button>}
        questionInput={<input aria-label="Ask a question" />}
      />,
    );
    expect(screen.getByRole("img", { name: "Portrait of the Major" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("The Major is typing…");
    expect(screen.getByRole("button", { name: "What happened next?" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Ask a question" })).toBeInTheDocument();
  });

  it("leaves out the optional parts when they aren't given", () => {
    render(<MessagesLayout messages={[]} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
