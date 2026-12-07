import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MAX_QUESTION_LENGTH, QuestionInput } from "./QuestionInput";

/**
 * Tests for the free-text question box.
 * Covers sending a question (2.1), blocking empty questions (2.4)
 * and the length limit (2.4), including boundary tests at the limit.
 */
describe("QuestionInput", () => {
  // ---------------------------------------------------------------
  // Test 1: Sending a question (2.1)
  // ---------------------------------------------------------------
  it("2.1: clicking Send submits the trimmed question exactly once", async () => {
    // Arrange: a fake onSubmit that records how it was called, and a simulated user
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<QuestionInput onSubmit={onSubmit} />);

    // Act: type a question into the box (found by its label) and click Send
    const input = screen.getByRole("textbox", { name: "Ask your own question" });
    await user.type(input, "  Tell me about Superman  ");
    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue("");
    expect(onSubmit).toHaveBeenCalledWith("Tell me about Superman");
  });

  // ---------------------------------------------------------------
  // Test 2: Trimming spaces and clearing the box
  // ---------------------------------------------------------------
  it("Enter submits the trimmed question exactly once and clears the box", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<QuestionInput onSubmit={onSubmit} />);
    const input = screen.getByLabelText("Ask your own question");

    // Type a question with spaces at both ends, then press Enter instead of clicking Send
    await user.type(input, "  Who was Donenfeld?  {Enter}");

    // The spaces are removed before sending, and the box is emptied afterwards
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith("Who was Donenfeld?");
    expect(input).toHaveValue("");
  });

  // ---------------------------------------------------------------
  // Test 3: Blocking empty or blank questions (2.4)
  // ---------------------------------------------------------------
  it("2.4: does not send an empty or blank question", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<QuestionInput onSubmit={onSubmit} />);

    // Send starts disabled because nothing has been typed yet
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();

    // Typing only spaces and pressing Enter must not get past the check
    await user.type(screen.getByLabelText("Ask your own question"), "   {Enter}");

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });

  // ---------------------------------------------------------------
  // Test 4: Blocking questions over the length limit (2.4)
  // ---------------------------------------------------------------
  it("2.4: blocks questions over the limit and tells the user the limit", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<QuestionInput onSubmit={onSubmit} />);

    // Paste one character more than the limit (pasting is faster than typing each key)
    await user.click(screen.getByLabelText("Ask your own question"));
    await user.paste("a".repeat(MAX_QUESTION_LENGTH + 1));
    await user.keyboard("{Enter}");

    // The error message appears (regex so small wording changes don't break the test),
    // Send is disabled, and nothing was sent
    expect(screen.getByRole("alert")).toHaveTextContent(/too long/i);
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(/200 characters or fewer/i);
    expect(screen.getByRole("textbox")).toBeInvalid();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  // ---------------------------------------------------------------
  // Test 5: Allowing a question exactly at the limit (2.4, boundary)
  // ---------------------------------------------------------------
  it("2.4: allows a question exactly at the limit", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<QuestionInput onSubmit={onSubmit} />);

    // Boundary test: exactly the limit must still be allowed.
    // Together with Test 4, this would catch a > vs >= mistake.
    await user.click(screen.getByLabelText("Ask your own question"));
    const question = "a".repeat(MAX_QUESTION_LENGTH);
    await user.paste(`  ${question}  `);

    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
    await user.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(question);
  });

  it("blocks a valid draft while waiting and preserves it until re-enabled", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<QuestionInput onSubmit={onSubmit} />);
    const input = screen.getByRole("textbox");
    const send = screen.getByRole("button", { name: "Send" });
    await user.type(input, "What happened next?");

    rerender(<QuestionInput onSubmit={onSubmit} disabled />);
    expect(input).toBeDisabled();
    expect(send).toBeDisabled();
    await user.click(send);
    await user.keyboard("{Enter}");
    // Also exercise the form guard independently of native disabled controls.
    fireEvent.submit(send.closest("form")!);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input).toHaveValue("What happened next?");

    rerender(<QuestionInput onSubmit={onSubmit} />);
    await user.click(send);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith("What happened next?");
  });
});
