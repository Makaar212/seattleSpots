import { expect, test } from "@playwright/test";
import { cleanupTestPosts, seedPost, signIn, uniqueTitle } from "./helpers";

test.beforeAll(cleanupTestPosts);
test.afterAll(cleanupTestPosts);

const row = (page, title) => page.locator(".postRow").filter({ hasText: title });

test("tag a new post, filter the feed by tag, and edit the tags", async ({ page }) => {
  const title = uniqueTitle("tagged");
  await signIn(page);

  // Create with two tags; a third pick is the limit
  await page.goto("/create-post");
  await page.getByLabel("Title").fill(title);
  await page.getByRole("checkbox", { name: "Parks" }).check({ force: true });
  await page.getByRole("checkbox", { name: "Walks" }).check({ force: true });
  await page.getByRole("checkbox", { name: "Views" }).check({ force: true });
  await expect(page.getByRole("checkbox", { name: "Coffee" })).toBeDisabled();
  await page.getByRole("checkbox", { name: "Views" }).uncheck({ force: true });
  await page.getByRole("button", { name: "Create Post" }).click();

  // The feed row shows the tags
  await expect(page).toHaveURL("/");
  await expect(row(page, title).getByRole("list", { name: "Tags" })).toHaveText(/Parks\s*Walks/);

  // Filtering by a tag it has keeps it; a tag it doesn't have hides it
  const filter = page.getByRole("navigation", { name: "Filter by tag" });
  await filter.getByRole("link", { name: "Walks" }).click();
  await expect(page).toHaveURL("/?tag=walks");
  await expect(row(page, title)).toBeVisible();
  await filter.getByRole("link", { name: "Coffee" }).click();
  await expect(page).toHaveURL("/?tag=coffee");
  await expect(row(page, title)).toHaveCount(0);

  // A shared filtered link works on a fresh load
  await page.goto("/?tag=parks");
  await expect(row(page, title)).toBeVisible();

  // Tags on the post page link back to the filtered feed
  await row(page, title).getByRole("link", { name: title }).click();
  await page.getByRole("list", { name: "Tags" }).getByRole("link", { name: "Parks" }).click();
  await expect(page).toHaveURL("/?tag=parks");

  // Edit: swap Walks for Coffee, and it persists
  await row(page, title).getByRole("link", { name: title }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByRole("checkbox", { name: "Parks" })).toBeChecked();
  await page.getByRole("checkbox", { name: "Walks" }).uncheck({ force: true });
  await page.getByRole("checkbox", { name: "Coffee" }).check({ force: true });
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByRole("list", { name: "Tags" })).toHaveText(/Coffee\s*Parks/);
  await page.reload();
  await expect(page.getByRole("list", { name: "Tags" })).toHaveText(/Coffee\s*Parks/);
});

test("posts without tags still show up under All", async ({ page }) => {
  const post = await seedPost({ title: uniqueTitle("untagged") });
  await page.goto("/");

  await expect(row(page, post.title)).toBeVisible();
  await expect(row(page, post.title).getByRole("list", { name: "Tags" })).toHaveCount(0);
});
