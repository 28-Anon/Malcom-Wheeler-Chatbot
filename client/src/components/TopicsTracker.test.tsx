import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TopicsTracker } from "./TopicsTracker";

describe("TopicsTracker (3.2, #66)", () => {
  it("shows nothing discovered at the start", () => {
    render(<TopicsTracker visited={[]} />);
    expect(screen.getByRole("heading", { name: /Topics discovered\s*0 of 5/ })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: /Topics discovered/ })).toHaveAttribute("tabindex", "0");
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getAllByText("Undiscovered")).toHaveLength(5);
  });

  it("names the topics the user has visited, in story order", () => {
    render(<TopicsTracker visited={["pulps", "military"]} />);
    expect(screen.getByRole("heading", { name: /2 of 5/ })).toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Army career");
    expect(items[1]).toHaveTextContent("Pulp writing");
    expect(within(items[2]).getByText("Undiscovered")).toBeInTheDocument();
  });

  it("doesn't count the intro or ending", () => {
    render(<TopicsTracker visited={["intro", "military", "ending"]} />);
    expect(screen.getByRole("heading", { name: /1 of 5/ })).toBeInTheDocument();
  });
});
