import { expect, test } from "@playwright/test";
import { cleanupTestPosts, seedPost, signIn, uniqueTitle } from "./helpers";

test.beforeAll(cleanupTestPosts);
test.afterAll(cleanupTestPosts);

// supabase-js retries failed reads for about 7 seconds before reporting an error.
const READ_RETRY_TIMEOUT = 15_000;

// Makes requests to a Supabase table with the given HTTP method fail like a dropped connection.
const blockRequests = async (page, table, method) => {
  const pattern = new RegExp(`/rest/v1/${table}(\\?|$)`);
  const handler = (route) =>
    route.request().method() === method ? route.abort("failed") : route.continue();
  await page.route(pattern, handler);
  return () => page.unroute(pattern, handler);
};

test("feed shows an error when posts can't load, and Try again recovers", async ({
  page,
}) => {
  const post = await seedPost({ title: uniqueTitle("feed-retry") });
  const unblock = await blockRequests(page, "posts", "GET");

  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("Couldn't load posts.", {
    timeout: READ_RETRY_TIMEOUT,
  });
  await expect(page.getByText("No posts yet.")).toHaveCount(0);

  await unblock();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("link", { name: new RegExp(post.title) })).toBeVisible();
});

test("creating a post shows a confirmation", async ({ page }) => {
  await signIn(page);
  await page.goto("/create-post");
  await page.getByLabel("Title").fill(uniqueTitle("notice"));
  await page.getByRole("button", { name: "Create Post" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("status")).toContainText("Post created!");
});

test("a failed upvote rolls back and shows an error", async ({ page }) => {
  const post = await seedPost({ title: uniqueTitle("upvote-fail") });
  await signIn(page);
  await page.goto(`/post/${post.id}`);
  await expect(page.getByText("0 upvotes")).toBeVisible();

  await blockRequests(page, "rpc/toggle_vote", "POST");
  await page.getByRole("button", { name: "▲ Upvote" }).click();

  await expect(page.getByRole("alert")).toContainText("Couldn't save your upvote.");
  await expect(page.getByText("0 upvotes")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "▲ Upvote", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");

  await page.reload();
  await expect(page.getByText("0 upvotes")).toBeVisible();
});

test("a failed comment shows an error, keeps the text, and can be retried", async ({
  page,
}) => {
  const post = await seedPost({ title: uniqueTitle("comment-fail") });
  await signIn(page);
  await page.goto(`/post/${post.id}`);
  await expect(page.getByText("No comments yet.")).toBeVisible();

  const unblock = await blockRequests(page, "comments", "POST");
  await page.getByLabel("Leave a comment").fill("Retry me");
  await page.getByRole("button", { name: "Post" }).click();

  await expect(page.getByRole("alert")).toContainText("Couldn't post your comment.");
  await expect(page.getByLabel("Leave a comment")).toHaveValue("Retry me");
  await expect(page.locator(".comment")).toHaveCount(0);

  await unblock();
  await page.getByRole("button", { name: "Post" }).click();
  await expect(page.locator(".comment")).toHaveCount(1);
  await expect(page.locator(".comment")).toContainText("Retry me");
  await expect(page.getByLabel("Leave a comment")).toHaveValue("");
});

test("a failed delete shows an error and keeps the post", async ({ page }) => {
  const post = await seedPost({ title: uniqueTitle("delete-fail") });
  await signIn(page);
  await page.goto(`/post/${post.id}`);
  await expect(page.getByRole("heading", { name: post.title })).toBeVisible();

  await blockRequests(page, "posts", "DELETE");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).click();

  await expect(page.getByRole("alert")).toContainText("Couldn't delete this post.");
  await expect(page).toHaveURL(`/post/${post.id}`);
  await expect(page.getByRole("button", { name: "Delete" })).toBeEnabled();

  await page.reload();
  await expect(page.getByRole("heading", { name: post.title })).toBeVisible();
});

test("a successful delete shows a confirmation on the home page", async ({ page }) => {
  const post = await seedPost({ title: uniqueTitle("delete-ok") });
  await signIn(page);
  await page.goto(`/post/${post.id}`);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("status")).toContainText("Post deleted.");
});

test("a failed edit shows an error and keeps the changes", async ({ page }) => {
  const post = await seedPost({ title: uniqueTitle("edit-fail") });
  await signIn(page);
  await page.goto(`/edit/${post.id}`);
  await expect(page.getByLabel("Title")).toHaveValue(post.title);

  const unblock = await blockRequests(page, "posts", "PATCH");
  await page.getByLabel("Title").fill(`${post.title} changed`);
  await page.getByRole("button", { name: "Save Changes" }).click();

  await expect(
    page.getByText("Something went wrong saving your changes. Try again."),
  ).toBeVisible();
  await expect(page).toHaveURL(`/edit/${post.id}`);
  await expect(page.getByLabel("Title")).toHaveValue(`${post.title} changed`);

  await unblock();
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page).toHaveURL(`/post/${post.id}`);
  await expect(page.getByRole("status")).toContainText("Changes saved.");
  await expect(
    page.getByRole("heading", { name: `${post.title} changed` }),
  ).toBeVisible();
});

test("editing a post that doesn't exist shows not-found instead of an empty form", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/edit/999999999");

  await expect(page.getByText("This post doesn't exist or was deleted.")).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveCount(0);
});

test("post page shows an error when the post can't load, and Try again recovers", async ({
  page,
}) => {
  const post = await seedPost({ title: uniqueTitle("detail-retry") });
  const unblock = await blockRequests(page, "posts", "GET");

  await page.goto(`/post/${post.id}`);
  await expect(page.getByRole("alert")).toContainText("Couldn't load this post.", {
    timeout: READ_RETRY_TIMEOUT,
  });

  await unblock();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: post.title })).toBeVisible();
});
