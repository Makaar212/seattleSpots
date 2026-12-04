import { expect, test } from "@playwright/test";

const themeOf = (page) =>
  page.evaluate(() => document.documentElement.dataset.theme);

const pageBackground = (page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.describe("dark mode", () => {
  test("follows the system setting when nothing is saved", async ({ browser }) => {
    for (const colorScheme of ["light", "dark"]) {
      const context = await browser.newContext({ colorScheme });
      const page = await context.newPage();
      await page.goto("/");

      expect(await themeOf(page)).toBe(colorScheme);
      await context.close();
    }
  });

  test("is set before the app loads, so the page never flashes white", async ({
    browser,
  }) => {
    const context = await browser.newContext({ colorScheme: "dark" });
    const page = await context.newPage();
    // Block the app's JavaScript: only the inline script in index.html runs
    await page.route(/\/src\/main\.jsx/, (route) => route.abort());
    await page.goto("/");

    expect(await themeOf(page)).toBe("dark");
    await context.close();
  });

  test("the toggle switches themes and remembers the choice", async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: "light" });
    const page = await context.newPage();
    await page.goto("/");
    const lightBackground = await pageBackground(page);

    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    expect(await themeOf(page)).toBe("dark");
    expect(await pageBackground(page)).not.toBe(lightBackground);

    // Survives a reload even though the system is still light
    await page.reload();
    expect(await themeOf(page)).toBe("dark");
    await expect(
      page.getByRole("button", { name: "Switch to light mode" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Switch to light mode" }).click();
    await page.reload();
    expect(await themeOf(page)).toBe("light");
    expect(await pageBackground(page)).toBe(lightBackground);
    await context.close();
  });
});
