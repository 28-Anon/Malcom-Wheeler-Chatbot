import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppearanceSettings } from "./AppearanceSettings";
import { DEFAULT_PREFERENCES } from "../preferences";

afterEach(() => vi.restoreAllMocks());

function setup(saved = true) {
  const onChange = vi.fn();
  render(<AppearanceSettings preferences={DEFAULT_PREFERENCES} saved={saved} onChange={onChange} />);
  return { onChange, user: userEvent.setup() };
}

describe("AppearanceSettings (#165)", () => {
  it("shows theme, text size and motion choices", () => {
    setup();
    for (const name of ["Theme", "Text size", "Motion"]) expect(screen.getByRole("group", { name })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Light" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Dark" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Largest (24 px)" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Reduce motion" })).toBeInTheDocument();
  });

  it("tabs to the current choice and reports each change", async () => {
    const { user, onChange } = setup();
    await user.tab();
    // The theme group starts on Follow device, so focus lands on that radio
    expect(screen.getAllByRole("radio", { name: "Follow device" })[0]).toHaveFocus();
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    expect(onChange).toHaveBeenCalledWith("theme", "dark");
    await user.click(screen.getByRole("radio", { name: "Large (21 px)" }));
    expect(onChange).toHaveBeenCalledWith("textSize", "21");
    await user.click(screen.getByRole("radio", { name: "Reduce motion" }));
    expect(onChange).toHaveBeenCalledWith("motion", "reduce");
  });

  it("explains when the browser blocks storage", () => {
    setup(false);
    expect(screen.getByRole("status")).toHaveTextContent(/blocked storage/);
  });
});
