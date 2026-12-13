import { expect, test } from "@playwright/test";

/*
 * Keyboard-only use of a whole conversation (issue #205), the way a screen-reader user moves through it:
 * skip link, focus on each new reply, one Tab to the choices, never left on a changed button.
 */
test("a full conversation works with the keyboard alone, with focus on each new reply", async ({ page, browserName }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Begin the interview" })).toBeFocused();
  await page.keyboard.press("Enter");

  // The opening line gets focus, so a screen reader reads it straight away
  const reply = page.locator("#latest-reply");
  await expect(reply).toBeFocused();
  await expect(reply).toContainText("Come in, come in.");

  // One Tab reaches the first choice; Enter sends it
  await page.keyboard.press("Tab");
  const first = page.getByRole("button", { name: "How are you keeping, Major?" });
  await expect(first).toBeFocused();
  await page.keyboard.press("Enter");

  // Focus moves to the new reply, not to a button that now holds a different reply
  await expect(reply).not.toContainText("Come in, come in.");
  await expect(reply).toBeFocused();

  // Typing a question with the keyboard also ends with focus on the reply
  await page.getByRole("button", { name: "Ask your own question" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type("Were you in the army?");
  await page.keyboard.press("Enter");
  await expect(reply).toContainText(/Cavalry, mind you/);
  await expect(reply).toBeFocused();

  // The skip link is the first Tab stop on the page and returns to the latest reply.
  // Safari leaves links out of the Tab order unless the user turns on "Press Tab to highlight each item",
  // and Firefox starts tabbing from a different point after a click, so the Tab order is checked in
  // Chromium; in the other browsers the link is focused directly and must still appear and work.
  const skip = page.getByRole("link", { name: "Skip to conversation" });
  if (browserName === "chromium") {
    // Clicking the top corner of the page makes the next Tab start from the top, like a fresh page
    await page.mouse.click(2, 2);
    await page.keyboard.press("Tab");
  } else {
    await skip.focus();
  }
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(reply).toBeFocused();
});

test("Messages gives each new reply a single focus target named by its text (#213)", async ({ page }) => {
  await page.goto("/messages");
  const question = page.getByRole("textbox", { name: "Your question" });
  await expect(page.getByText("Come in, come in.")).toBeVisible();
  await question.fill("Were you in the army?");
  await question.press("Enter");

  const log = page.getByRole("log", { name: "Conversation" });
  const reply = log.getByRole("group", { name: /Cavalry, mind you/ });
  await expect(reply).toBeFocused();
  await expect(reply).toHaveAccessibleName(await reply.innerText());
  await expect(log).toHaveAttribute("aria-live", "off");

  await page.keyboard.press("Tab");
  const choices = page.getByRole("group", { name: "Choose a reply" });
  await expect(choices.getByRole("button").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(reply).toHaveCount(0);
  const next = log.getByRole("group");
  await expect(next).toBeFocused();
  await expect(next).toHaveAccessibleName(await next.innerText());
});
