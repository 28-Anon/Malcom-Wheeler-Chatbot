import { expect, test, type Page } from "@playwright/test";

/*
 * End-to-end tests (issue #75): the real server, real dialogue files and the real client in a browser.
 * They check that the pieces work together, which the unit tests (with a fake server) can't.
 */

/** Opens the app and goes past the cover to the interview. */
async function beginInterview(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Begin the interview" }).click();
  await expect(page.getByText("Come in, come in.")).toBeVisible();
}

/** Types a question into the question box and sends it. */
async function ask(page: Page, question: string) {
  await page.getByPlaceholder("Ask a question…").fill(question);
  await page.getByRole("button", { name: "Send" }).click();
}

test("plays a full conversation with choices and a typed question, reaches an ending, and restarts", async ({ page }) => {
  await beginInterview(page);

  // 1. Pick a reply button
  await page.getByRole("button", { name: "How are you keeping, Major?" }).click();
  await expect(page.getByText("The Major is typing…")).toBeHidden();

  // 2. Type a question: it should reach the Army topic and update the topics tracker
  await page.getByRole("button", { name: "Ask your own question" }).click();
  await ask(page, "Were you in the army?");
  await expect(page.getByText(/Cavalry, mind you/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /Topics discovered\s*1 of 5/ })).toBeVisible();

  // 3. End the conversation: Malcolm asks to confirm, then the ending screen appears
  await page.getByRole("button", { name: "End conversation" }).click();
  await expect(page.getByText(/Is that everything, then\?/)).toBeVisible();
  await page.getByRole("button", { name: "Thank you for your time, Major." }).click();
  await expect(page.getByRole("heading", { name: "The interview is over" })).toBeVisible();

  // 4. The conversation is still there to reread, with the explored topic listed
  const history = page.getByRole("log", { name: "Conversation" });
  await expect(history).toContainText("How are you keeping, Major?");
  await expect(history).toContainText("Were you in the army?");
  await expect(page.getByRole("listitem").filter({ hasText: "Army career" }).last()).toBeVisible();

  // 5. Start again: back to the opening line, with no topics found
  await page.getByRole("button", { name: "Start a new conversation" }).click();
  await expect(page.getByText("Come in, come in.")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Topics discovered\s*0 of 5/ })).toBeVisible();
});

test("works the same in the Messages view", async ({ page }) => {
  await beginInterview(page);
  await page.getByRole("button", { name: "Messages" }).click();

  await ask(page, "Who is the Joker?");
  const history = page.getByRole("log", { name: "Conversation" });
  await expect(history).toContainText("Who is the Joker?");
  await expect(history.getByRole("listitem")).toHaveCount(3);

  await page.getByRole("button", { name: "End conversation" }).click();
  await page.getByRole("button", { name: "Thank you for your time, Major." }).click();
  await expect(page.getByRole("heading", { name: "The interview is over" })).toBeVisible();
});

test("explains the problem when a question is too long, and won't send it", async ({ page }) => {
  await beginInterview(page);
  await page.getByRole("button", { name: "Ask your own question" }).click();
  await page.getByPlaceholder("Ask a question…").fill("a".repeat(201));

  await expect(page.getByRole("alert")).toHaveText(/too long.*200 characters or fewer/);
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();

  // Shortening it fixes the problem
  await page.getByPlaceholder("Ask a question…").fill("Were you in the army?");
  await expect(page.getByRole("button", { name: "Send" })).toBeEnabled();
});

test("3.5: carries on the conversation after the page is refreshed", async ({ page }) => {
  await beginInterview(page);
  await page.getByRole("button", { name: "Ask your own question" }).click();
  await ask(page, "Were you in the army?");
  await expect(page.getByText(/Cavalry, mind you/)).toBeVisible();

  await page.reload();

  // Same place in the conversation: his last line, the topic found so far, and the history
  await expect(page.getByText(/Cavalry, mind you/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /Topics discovered\s*1 of 5/ })).toBeVisible();
  await page.getByRole("button", { name: "Messages" }).click();
  const history = page.getByRole("log", { name: "Conversation" });
  await expect(history).toContainText("Were you in the army?");
  await expect(history.getByRole("listitem")).toHaveCount(3);
});

test("3.5: starts a new conversation with a note if the server has forgotten the saved one", async ({ page }) => {
  await beginInterview(page);
  // A conversation the server has never heard of, as if the server had been restarted
  await page.evaluate(() => localStorage.setItem("majors-desk-conversation", JSON.stringify({
    sessionId: "no-such-conversation",
    messages: [{ id: "1", speaker: "mwn", text: "A line from before the restart." }],
  })));

  await page.reload();

  await expect(page.getByText("Your last conversation couldn't be restored, so here's a fresh start.")).toBeVisible();
  await expect(page.getByText("Come in, come in.")).toBeVisible();
});
