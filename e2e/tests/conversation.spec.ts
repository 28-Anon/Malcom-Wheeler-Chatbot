import { readFileSync } from "node:fs";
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
  await page.getByRole("button", { name: "Send", exact: true }).click();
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
  await expect(page.getByRole("heading", { name: "Unfinished business", level: 1 })).toBeVisible();

  // 4. The explored topic is listed, and the conversation can be reread in the comic
  await expect(page.getByRole("listitem").filter({ hasText: "Army career" }).last()).toBeVisible();
  await expect(page.getByRole("log", { name: "Conversation" })).toHaveCount(0);
  await page.getByRole("button", { name: "Read your comic" }).click();
  await expect(page.getByRole("main")).toContainText("How are you keeping, Major?");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("main")).toContainText("Were you in the army?");
  await page.getByRole("button", { name: "Back to the ending" }).click();

  // 5. Start again: back to the opening line, with no topics found
  await page.getByRole("button", { name: "Start a new interview" }).click();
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
  await expect(page.getByRole("heading", { name: "Unfinished business", level: 1 })).toBeVisible();
});

test("both cover shortcuts share a single session and the notebook remembers the page", async ({ page }) => {
  let sessions = 0;
  page.on("request", request => {
    if (request.method() === "POST" && new URL(request.url()).pathname === "/api/sessions") sessions++;
  });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await button("Open messages").click();
  await expect(page).toHaveURL(/\/messages$/);
  await expect(page.getByRole("log").getByRole("listitem")).toHaveCount(1);
  await ask(page, "Were you in the army?");
  await expect(page.getByText(/Cavalry, mind you/)).toBeVisible();
  await button("The Major’s Desk — Home").click();
  await button("Begin the interview").click();
  await expect(page.getByRole("blockquote")).toContainText("Cavalry, mind you");
  await button("The Major’s Desk — Home").click();
  await button("Open messages").click();
  await ask(page, "What did you write for the pulps?");
  await expect(page.getByRole("log").getByRole("listitem")).toHaveCount(5);
  await button("Notebook").click();
  await expect(page.getByRole("status")).toHaveText("Page 1 of 2");
  await button("Next").press("Enter");
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await button("Return to messages").click();
  await button("Notebook").click();
  await expect(page.getByRole("status")).toHaveText("Page 2 of 2");
  await button("Transcript").click();
  await expect(page.getByRole("listitem")).toHaveCount(5);
  expect(sessions).toBe(1);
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

test("Notebook keeps the draft, includes the ending, and resets with the session", async ({ page }) => {
  await beginInterview(page);
  const button = (name: string) => page.getByRole("button", { name });
  await button("Ask your own question").click();
  const draft = page.getByPlaceholder("Ask a question…");
  await draft.fill("Unsent question");
  await button("Notebook").click();
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await button("Read transcript").click();
  await button("Return to interview").click();
  await expect(draft).toHaveValue("Unsent question");
  await button("Messages").click();
  await button("Notebook").click();
  await button("Return to messages").click();
  await button("End conversation").click();
  await button("Thank you for your time, Major.").click();
  await button("Read your comic").click();
  await button("Next").click();
  await expect(page.getByRole("listitem").last()).toContainText("that's enough for one day");
  await button("Back to the ending").click();
  await button("Start a new interview").click();
  await expect(page.getByText("Come in, come in.")).toBeVisible();
  await button("Notebook").click();
  await expect(page.getByRole("listitem")).toHaveCount(1);
});

test("long questions reflow in large comic panels and the transcript", async ({ page }) => {
  await beginInterview(page);
  await page.getByRole("button", { name: "Ask your own question" }).click();
  const question = "a".repeat(200);
  await ask(page, question);
  await expect(page.getByPlaceholder("Ask a question…")).toBeEnabled();
  await page.getByRole("button", { name: "Notebook" }).click();
  await page.getByRole("button", { name: "Profile menu" }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: /Appearance Light/ }).click();
  await page.getByRole("radio", { name: "Largest (24 px)" }).check();
  await page.goBack();
  await page.goBack();
  for (const view of ["Comic", "Transcript"]) {
    await page.getByRole("button", { name: view, exact: true }).click();
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const caption = page.getByText(question, { exact: true });
      await expect(caption).toBeVisible();
      expect(await caption.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});

test("keeps the masthead and portrait visible while the same conversation scrolls", async ({ page }) => {
  await beginInterview(page);
  await page.getByRole("button", { name: "Can you tell me about yourself?" }).click();
  await page.getByRole("button", { name: "Messages" }).click();
  const log = page.getByRole("log");
  await expect(log.getByRole("listitem")).toHaveCount(3);
  await expect(log).toContainText("Can you tell me about yourself?");
  const title = page.getByRole("heading", { name: "At the Publisher’s Desk" });
  const portrait = page.locator(".malcolm-portrait");
  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 720 });
    await page.getByPlaceholder("Ask a question…").focus();
    await expect(title).toBeInViewport({ ratio: 0.98 });
    await expect(portrait).toBeInViewport({ ratio: 0.98 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(720);
  }
  await page.goBack();
  await expect(page.getByRole("button", { name: "Interview" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#latest-reply")).not.toContainText("Come in, come in.");
});


test("#188: downloads the conversation as a text file from the notebook", async ({ page }) => {
  await beginInterview(page);
  await page.getByRole("button", { name: "Ask your own question" }).click();
  await ask(page, "Were you in the army?");
  await expect(page.getByText(/Cavalry, mind you/)).toBeVisible();

  await page.getByRole("button", { name: "Notebook" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download transcript (.txt)" }).click(),
  ]);

  expect(download.suggestedFilename()).toMatch(/^interview-with-malcolm-wheeler-nicholson-\d{4}-\d{2}-\d{2}\.txt$/);
  const text = readFileSync(await download.path(), "utf8");
  expect(text).toContain("The Major: Come in, come in.");
  expect(text).toContain("You: Were you in the army?");
  expect(text).toContain("Topics explored: Army career");
});

test("Messages scrolls each new reply fully into place, so the reply buttons line up with what is drawn", async ({ page }) => {
  await beginInterview(page);
  await page.getByRole("button", { name: "Messages", exact: true }).click();
  for (const choice of ["How are you keeping, Major?", "Can you tell me about yourself?"]) {
    await page.getByRole("button", { name: choice }).click();
    await expect(page.getByText("The Major is typing…")).toBeHidden();
    // The newest message should end up at the top of the chat pane, not stop part-way
    await expect.poll(() => page.evaluate(() => {
      const pane = document.querySelector(".conversation-scroll")!;
      const last = [...pane.querySelectorAll("[role=log] li")].pop()!;
      return Math.round(last.getBoundingClientRect().top - pane.getBoundingClientRect().top);
    })).toBeLessThan(40);
  }
});