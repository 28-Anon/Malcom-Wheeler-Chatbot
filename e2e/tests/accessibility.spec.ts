import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/*
 * Automated accessibility checks (issue #96) with axe-core, on every screen of a conversation.
 * Checks WCAG 2.1 A and AA rules: labels, names, roles, heading order, contrast, landmarks.
 */
async function audit(page: Page, screen: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const problems = results.violations.map((v) => `${screen}: ${v.id} (${v.impact}) on ${v.nodes.length} element(s): ${v.help}`);
  expect(problems, problems.join("\n")).toEqual([]);
}

test("every screen passes automated accessibility checks", async ({ page, browserName }) => {
  // The page structure axe checks is the same in every browser, so scan once, in Chromium
  test.skip(browserName !== "chromium", "Accessibility scan runs in Chromium only");
  await page.goto("/");
  await audit(page, "Cover");

  await page.getByRole("button", { name: "Begin the interview" }).click();
  await expect(page.getByText("Come in, come in.")).toBeVisible();
  await audit(page, "Interview view");

  await page.getByRole("button", { name: "Messages" }).click();
  await page.getByPlaceholder("Ask a question…").fill("Were you in the army?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(/Cavalry, mind you/)).toBeVisible();
  await audit(page, "Messages view");

  await page.getByRole("button", { name: "End conversation" }).click();
  await page.getByRole("button", { name: "Thank you for your time, Major." }).click();
  await expect(page.getByRole("button", { name: "Start a new interview" })).toBeVisible();
  await audit(page, "Ending screen");
});
