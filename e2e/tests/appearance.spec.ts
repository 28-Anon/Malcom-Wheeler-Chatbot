import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/*
 * Appearance preferences (issue #165): theme, text size and motion are applied across the app,
 * kept after a refresh, usable with the keyboard, and never cause sideways scrolling.
 */

async function beginInterview(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Begin the interview" }).click();
  await expect(page.getByText("Come in, come in.")).toBeVisible();
}

const rootStyle = (page: Page) => page.evaluate(() => ({
  fontSize: getComputedStyle(document.documentElement).fontSize,
  scheme: document.documentElement.style.colorScheme,
  motion: document.documentElement.dataset.motion ?? null,
}));

test("choices apply across the app and are kept after a refresh", async ({ page }) => {
  await beginInterview(page);
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("radio", { name: "Dark" }).check();
  await page.getByRole("radio", { name: "Largest (24 px)" }).check();
  await page.getByRole("radio", { name: "Reduce motion" }).check();
  expect(await rootStyle(page)).toEqual({ fontSize: "24px", scheme: "dark", motion: "reduce" });

  // After a refresh the saved choices are applied straight away
  await page.reload();
  expect(await rootStyle(page)).toEqual({ fontSize: "24px", scheme: "dark", motion: "reduce" });
  await expect(page.getByText("Come in, come in.")).toBeVisible();
  await page.getByRole("button", { name: "Appearance" }).click();
  await expect(page.getByRole("radio", { name: "Largest (24 px)" })).toBeChecked();

  // Back to Follow device and the default size
  await page.getByRole("radio", { name: "Follow device" }).first().check();
  await page.getByRole("radio", { name: "Default (18 px)" }).check();
  expect(await rootStyle(page)).toMatchObject({ fontSize: "18px", scheme: "light dark" });
});

test("Follow device switches theme when the device does", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await beginInterview(page);
  const background = () => page.locator(".interview-shell").first().evaluate((el) => getComputedStyle(el).backgroundColor);
  const light = await background();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(background).not.toBe(light);
});

test("the panel works with the keyboard and Escape returns focus", async ({ page }) => {
  await beginInterview(page);
  const button = page.getByRole("button", { name: "Appearance" });
  await button.focus();
  await page.keyboard.press("Enter");
  // Focus starts on the current theme; arrow keys move between options in the group
  await expect(page.getByRole("radio", { name: "Follow device" }).first()).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("no sideways scrolling or hidden panel at the largest text size", async ({ page }) => {
  await beginInterview(page);
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("radio", { name: "Largest (24 px)" }).check();
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const box = await page.locator(".appearance-panel").boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
  }
});

for (const theme of ["Light", "Dark"]) {
  test(`${theme} theme at 24 px passes contrast and accessibility checks on a device with the opposite setting`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Accessibility scan runs in Chromium only");
    // The device asks for the other theme, so this proves the app's choice wins over the device
    await page.emulateMedia({ colorScheme: theme === "Dark" ? "light" : "dark" });
    await beginInterview(page);
    await page.getByRole("button", { name: "Appearance" }).click();
    await page.getByRole("radio", { name: theme }).check();
    await page.getByRole("radio", { name: "Largest (24 px)" }).check();
    for (const view of ["Interview", "Messages"]) {
      if (view === "Messages") {
        await page.getByRole("button", { name: "Done" }).click();
        await page.getByRole("button", { name: "Messages" }).click();
      }
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const problems = results.violations.map((v) => `${theme} ${view}: ${v.id} on ${v.nodes.length} element(s): ${v.help}`);
      expect(problems, problems.join("\n")).toEqual([]);
    }
  });
}
