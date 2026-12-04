import { expect, test } from "@playwright/test";
import {
  cleanupTestPosts,
  seedPost,
  seedVotes,
  signIn,
  uniqueTitle,
} from "./helpers";

test.beforeAll(cleanupTestPosts);
test.afterAll(cleanupTestPosts);

test("full post lifecycle: create, view, upvote, comment, edit, delete", async ({
  page,
}) => {
  const title = uniqueTitle("lifecycle");
  const edited = `${title} edited`;

  // Create
  await signIn(page);
  await page.getByRole("banner").getByRole("link", { name: "Share a spot" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Content").fill("Line one\nLine two");
  await page
    .getByLabel("Image Url")
    .fill("https://upload.wikimedia.org/wikipedia/commons/6/6a/PNG_Test.png");
  await page.getByRole("button", { name: "Create Post" }).click();

  // Back on the feed with the new post showing only title, time, upvotes
  await expect(page).toHaveURL("/");
  const card = page.locator(".postRow").filter({ hasText: title });
  await expect(card).toBeVisible();
  await expect(card).toContainText("Posted just now");
  await expect(card).toContainText("0 upvotes");
  await expect(card).toContainText("0 comments");
  // The feed previews the description and shows a thumbnail
  await expect(card).toContainText("Line one");
  await expect(card.locator("img.postRowThumb")).toBeVisible();

  // Detail page shows the extra info
  await card.click();
  await expect(page).toHaveURL(/\/post\/\d+$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Line one")).toBeVisible();
  await expect(page.getByRole("img", { name: title })).toBeVisible();
  await expect(page.getByText("No comments yet.")).toBeVisible();

  // Upvote once, and it persists after a reload
  const upvote = page.getByRole("button", { name: /Upvote/ });
  await upvote.click();
  await expect(page.getByText("1 upvotes")).toBeVisible();
  await expect(upvote).toHaveText("Upvoted");
  await expect(upvote).toBeEnabled();
  await page.reload();
  await expect(page.getByText("1 upvotes")).toBeVisible();
  await expect(upvote).toHaveAttribute("aria-pressed", "true");

  // Clicking again takes the vote back, and that persists too
  await upvote.click();
  await expect(page.getByText("0 upvotes")).toBeVisible();
  await expect(upvote).toHaveText("Upvote");
  await expect(upvote).toBeEnabled();
  await page.reload();
  await expect(page.getByText("0 upvotes")).toBeVisible();
  await expect(upvote).toHaveAttribute("aria-pressed", "false");

  // Comment, and it persists after a reload
  await page.getByLabel("Leave a comment").fill("Great spot");
  await page.getByRole("button", { name: "Post" }).click();
  await expect(page.getByText("Great spot")).toBeVisible();
  await expect(page.getByLabel("Leave a comment")).toHaveValue("");
  await page.reload();
  await expect(page.getByText("Great spot")).toBeVisible();

  // Edit
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page).toHaveURL(/\/edit\/\d+$/);
  await expect(page.getByLabel("Title")).toHaveValue(title);
  await page.getByLabel("Title").fill(edited);
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page).toHaveURL(/\/post\/\d+$/);
  await expect(page.getByRole("heading", { name: edited })).toBeVisible();

  // Delete: cancel first, then confirm
  const postUrl = page.url();
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(postUrl);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: new RegExp(edited) })).toHaveCount(0);

  // The old URL now shows the not-found message
  await page.goto(postUrl);
  await expect(
    page.getByText("This post doesn't exist or was deleted."),
  ).toBeVisible();
});

test("feed can be sorted by upvotes and searched by title", async ({ page }) => {
  // high is created first, so it's older but has more votes
  const high = await seedPost({ title: uniqueTitle("zzz-high") });
  const low = await seedPost({ title: uniqueTitle("aaa-low") });
  await seedVotes(high.id, ["A", "B"]);

  await page.goto("/");
  await expect(page.getByRole("link", { name: new RegExp(low.title) })).toBeVisible();

  // Newest first: low was created last, so it comes before high
  const titles = () => page.locator(".postRowTitle").allTextContents();
  let order = await titles();
  expect(order.indexOf(low.title)).toBeLessThan(order.indexOf(high.title));

  // Most popular flips them
  await page.getByRole("button", { name: "Most Popular" }).click();
  await expect
    .poll(async () => {
      const sorted = await titles();
      return sorted.indexOf(high.title) < sorted.indexOf(low.title);
    })
    .toBe(true);
  await expect(
    page.getByRole("button", { name: "Most Popular" }),
  ).toHaveAttribute("aria-pressed", "true");

  // Search is case-insensitive and filters the feed
  await page.getByLabel("Search posts").fill("AAA-LOW");
  await expect(page.getByRole("link", { name: new RegExp(low.title) })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(high.title) })).toHaveCount(0);

  // No match message
  await page.getByLabel("Search posts").fill("zz-nothing-matches-this-zz");
  await expect(page.getByText('No posts match "zz-nothing-matches-this-zz".')).toBeVisible();
  order = await titles();
  expect(order).toHaveLength(0);
});

test("create form requires a title", async ({ page }) => {
  await signIn(page);
  await page.goto("/create-post");
  await page.getByRole("button", { name: "Create Post" }).click();

  await expect(page).toHaveURL("/create-post");
  const valid = await page
    .getByLabel("Title")
    .evaluate((input) => input.validity.valid);
  expect(valid).toBe(false);
});

test("unknown routes show the not-found page, even on a hard refresh", async ({
  page,
}) => {
  await page.goto("/nope/not/here");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL("/");
});
