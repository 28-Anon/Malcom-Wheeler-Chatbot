import { expect, test } from "@playwright/test";

for (const width of [375, 1440]) {
  test(`Account demo preserves the conversation and focus at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    await button("Begin the interview").click();
    await page.getByRole("button", { name: /Ask your own question/ }).click();
    const question = page.getByPlaceholder("Ask a question…");
    await question.fill("Keep this draft");
    await button("Profile menu").click();
    await button("Account").click();
    const account = page.getByRole("main", { name: "Account" });
    await expect(account).toBeVisible();
    expect(await account.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);

    await button("Edit profile").click();
    await expect(page.getByRole("heading", { name: "Edit profile" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(button("Edit profile")).toBeFocused();
    await button("Edit profile").click();
    const name = page.getByLabel("Display name");
    await name.selectOption("");
    await button("Save changes (demo)").click();
    await expect(name).toBeFocused();
    await name.selectOption("Sam Green");
    await button("Save changes (demo)").click();
    await expect(page.getByText(/Nothing was saved/)).toBeVisible();
    await button("Cancel").click();
    await expect(button("Edit profile")).toBeFocused();
    await expect(account.getByText("Alex Reed", { exact: true }).last()).toBeVisible();

    for (const dismiss of ["Escape", "Cancel"]) {
      await button("Preview sign out").click();
      await expect(button("Sign out")).toBeDisabled();
      await expect(button("Cancel")).toBeFocused();
      if (dismiss === "Escape") await page.keyboard.press("Escape");
      else await button("Cancel").click();
      await expect(button("Preview sign out")).toBeFocused();
    }
    await expect(button("Close account")).toHaveCount(0);
    await page.goBack();
    await expect(button("Profile menu")).toBeFocused();
    await expect(question).toHaveValue("Keep this draft");
  });
}
