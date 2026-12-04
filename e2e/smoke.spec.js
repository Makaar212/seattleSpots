// Read-only checks that are safe to run against the live site.
//
// Locally they run with the rest of the e2e suite. Against a deployment:
//   SMOKE_URL=https://your-site.vercel.app npm run test:smoke
//
// They catch the problems a deploy can introduce on its own: missing
// environment variables (blank page), and hosting that doesn't send deep
// links like /post/5 to the app (Vercel's own 404 page).
import { expect, test } from "@playwright/test";

const collectErrors = (page) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
};

test("home page loads and talks to Supabase", async ({ page }) => {
  const errors = collectErrors(page);
  const response = await page.goto("/");

  expect(response.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Seattle Spots" })).toBeVisible();

  // Either posts or the empty message, but never the load error
  await expect(
    page.locator(".postCard").first().or(page.getByText("No posts yet.")),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Couldn't load posts.")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("deep links work on a hard refresh", async ({ page }) => {
  const errors = collectErrors(page);
  const response = await page.goto("/post/999999999");

  expect(response.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Seattle Spots" })).toBeVisible();
  await expect(
    page.getByText("This post doesn't exist or was deleted."),
  ).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test("unknown paths show the app's not-found page", async ({ page }) => {
  const response = await page.goto("/definitely/not/a/page");

  expect(response.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("sign in page loads", async ({ page }) => {
  await page.goto("/sign-in");

  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});

test("the browser tab has the Seattle Spots icon", async ({ page, request }) => {
  await page.goto("/");

  const href = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute("href");
  expect(href).toBe("/favicon.svg");

  for (const path of ["/favicon.svg", "/favicon-32.png", "/apple-touch-icon.png"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"], path).toMatch(/image\/(svg\+xml|png)/);
  }
});
