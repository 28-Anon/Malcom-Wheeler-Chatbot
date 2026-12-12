import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

/** Removes rendered components and any saved conversation after each test so tests don't affect each other. */
afterEach(() => {
  cleanup();
  localStorage.clear();
});