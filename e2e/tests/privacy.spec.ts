import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/*
 * Privacy policy (issue #107): the page shows the real policy, not a placeholder,
 * passes the accessibility scan and fits a phone screen without sideways scrolling.
 */

test("the privacy policy is complete, accessible and fits a phone", async ({ page, browserName }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy policy", level: 1 })).toBeVisible();
  for (const name of ["What we collect", "Where it is kept", "What we don’t do", "Removing your data", "Terms of use"]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
  await expect(page.getByText("not available yet")).toHaveCount(0);

  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  if (browserName === "chromium") {
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  }
});
