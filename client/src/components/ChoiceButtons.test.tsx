import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChoiceButtons } from "./ChoiceButtons";

/** Sample choices shared by the tests below. */
const choices = [
  { id: "a", text: "Tell me about the Army." },
  { id: "b", text: "How did you start publishing?" },
];

/**
 * Tests for the reply choice buttons.
 * Covers showing the available choices (1.2), reporting which one was picked,
 * disabling while waiting for the server, and the empty state on the ending screen.
 */
describe("ChoiceButtons", () => {
  // ---------------------------------------------------------------
  // Test 1: Showing one button per choice (1.2)
  // ---------------------------------------------------------------
  it("1.2: shows one button for each choice", () => {
    // onChoose isn't needed here, so an empty function is passed in
    render(<ChoiceButtons choices={choices} onChoose={() => {}} />);

    expect(screen.getByRole("group", { name: "Choose a reply" })).toBeInTheDocument();
    // There is one button per choice, and the buttons show the choice text
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Tell me about the Army." })).toBeInTheDocument();
  });

  // ---------------------------------------------------------------
  // Test 2: Reporting which choice was clicked
  // ---------------------------------------------------------------
  it("sends the id of the clicked choice", async () => {
    // A fake onChoose records which id the component reports
    const onChoose = vi.fn();
    render(<ChoiceButtons choices={choices} onChoose={onChoose} />);

    // Click the second choice, found by its visible text
    await userEvent.click(screen.getByRole("button", { name: "How did you start publishing?" }));

    // The component sends the id ("b"), not the text, as the server works with ids
    expect(onChoose).toHaveBeenCalledExactlyOnceWith("b");
  });

  // ---------------------------------------------------------------
  // Test 3: Disabling buttons while waiting for a reply
  // ---------------------------------------------------------------
  it("disables the buttons while waiting for a reply", async () => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    // Writing just "disabled" is shorthand for disabled={true}
    render(<ChoiceButtons choices={choices} onChoose={onChoose} disabled />);

    // Every button must be disabled, so the user can't send two choices at once
    for (const button of screen.getAllByRole("button")) {
      expect(button).toBeDisabled();
      await user.click(button);
    }
    await user.tab();
    expect(document.body).toHaveFocus();
    expect(onChoose).not.toHaveBeenCalled();
  });

  // ---------------------------------------------------------------
  // Test 4: Showing nothing when there are no choices (ending screen)
  // ---------------------------------------------------------------
  it("shows nothing when there are no choices", () => {
    // render returns the container the component was drawn into
    const { container } = render(<ChoiceButtons choices={[]} onChoose={() => {}} />);

    // The component returns null when there are no choices, so nothing is drawn at all.
    // This is the case on the ending screen.
    expect(container).toBeEmptyDOMElement();
  });

  // ---------------------------------------------------------------
  // Test 5: Choosing with the keyboard
  // ---------------------------------------------------------------
  it.each(["{Enter}", "[Space]"])("selects the focused reply once with %s", async (key) => {
    const user = userEvent.setup();
    const onChoose = vi.fn();
    render(<ChoiceButtons choices={choices} onChoose={onChoose} />);

    await user.tab();
    expect(screen.getByRole("button", { name: choices[0].text })).toHaveFocus();
    await user.keyboard(key);

    expect(onChoose).toHaveBeenCalledExactlyOnceWith(choices[0].id);
  });

  // ---------------------------------------------------------------
  // Test 6: Already-asked choices (#145)
  // ---------------------------------------------------------------
  it("marks asked choices but still lets the user pick them", async () => {
    const onChoose = vi.fn();
    render(<ChoiceButtons choices={[{ ...choices[0], asked: true }, choices[1]]} onChoose={onChoose} />);

    // The asked choice says so in text, not just with colour, so screen readers announce it too
    const asked = screen.getByRole("button", { name: /Tell me about the Army\..*already asked/ });
    expect(asked).toBeEnabled();
    expect(screen.getByRole("button", { name: "How did you start publishing?" })).not.toHaveTextContent("already asked");

    // Asking again is allowed: it just won't earn rapport twice
    await userEvent.click(asked);
    expect(onChoose).toHaveBeenCalledExactlyOnceWith("a");
  });
});
