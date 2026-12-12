import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppearanceSettings } from "./AppearanceSettings";
import { DEFAULT_PREFERENCES } from "../preferences";

afterEach(() => vi.restoreAllMocks());

function setup(saved = true) {
  const onChange = vi.fn();
  render(<AppearanceSettings preferences={DEFAULT_PREFERENCES} saved={saved} onChange={onChange} />);
  return { onChange, user: userEvent.setup(), button: screen.getByRole("button", { name: "Appearance" }) };
}

describe("AppearanceSettings (#165)", () => {
  it("opens a panel with theme, text size and motion choices", async () => {
    const { user, button } = setup();
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    for (const name of ["Theme", "Text size", "Motion"]) expect(screen.getByRole("group", { name })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Light" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Dark" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Largest (24 px)" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Reduce motion" })).toBeInTheDocument();
  });

  it("moves focus to the current choice and reports each change", async () => {
    const { user, button, onChange } = setup();
    await user.click(button);
    // The theme group starts on Follow device, so focus lands on that radio
    expect(screen.getAllByRole("radio", { name: "Follow device" })[0]).toHaveFocus();
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    expect(onChange).toHaveBeenCalledWith("theme", "dark");
    await user.click(screen.getByRole("radio", { name: "Large (21 px)" }));
    expect(onChange).toHaveBeenCalledWith("textSize", "21");
    await user.click(screen.getByRole("radio", { name: "Reduce motion" }));
    expect(onChange).toHaveBeenCalledWith("motion", "reduce");
  });

  it("closes with Escape and returns focus to the button", async () => {
    const { user, button } = setup();
    await user.click(button);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Theme" })).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it("explains when the browser blocks storage", async () => {
    const { user, button } = setup(false);
    await user.click(button);
    expect(screen.getByText(/blocked storage/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(button).toHaveFocus();
  });
});
