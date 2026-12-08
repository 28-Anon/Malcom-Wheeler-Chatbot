import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AboutSection } from "./AboutSection";

describe("AboutSection (#69)", () => {
  it("is closed by default and opens when clicked", async () => {
    const user = userEvent.setup();
    render(<AboutSection />);
    const toggle = screen.getByText("About this app");
    expect(toggle.closest("details")).not.toHaveAttribute("open");

    await user.click(toggle);
    expect(toggle.closest("details")).toHaveAttribute("open");
  });

  it("says the dialogue is original writing, not real quotes", () => {
    render(<AboutSection />);
    expect(screen.getByText(/written by our team in his\s+voice/)).toBeInTheDocument();
    expect(screen.getByText(/not a record of\s+anything he actually said/)).toBeInTheDocument();
  });

  it("says DC characters are named only, with no DC artwork", () => {
    render(<AboutSection />);
    expect(screen.getByText(/mentioned by name only/)).toBeInTheDocument();
    expect(screen.getByText(/uses no\s+DC artwork/)).toBeInTheDocument();
  });

  it("gives a biography and a list of sources", () => {
    render(<AboutSection />);
    expect(screen.getByText(/1890–1965/)).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(3);
  });
});
