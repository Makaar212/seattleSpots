import { expect, test } from "@playwright/test";
import {
  cleanupTestPosts,
  seedPost,
  signIn,
  signInThroughForm,
  testUser,
  uniqueTitle,
} from "./helpers";

test.beforeAll(cleanupTestPosts);
test.afterAll(cleanupTestPosts);

test("signing in and out with email and password", async ({ page }) => {
  const { email } = testUser("A");

  await page.goto("/");
  await page.getByRole("link", { name: "Sign In" }).click();
  await expect(page).toHaveURL("/sign-in");

  await signInThroughForm(page);
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign In" })).toHaveCount(0);

  // The session survives a reload
  await page.reload();
  await expect(page.getByText(email)).toBeVisible();

  await page.getByRole("button", { name: "Sign Out" }).click();
  await expect(page.getByRole("status")).toContainText("Signed out.");
  await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();
});

test("a wrong password shows an error", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(testUser("A").email);
  await page.getByLabel("Password").fill("definitely-not-the-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page.getByRole("alert")).toContainText("Wrong email or password.");
  await expect(page).toHaveURL("/sign-in");
});

test("create page sends signed-out users to sign in, then back", async ({ page }) => {
  await page.goto("/create-post");
  await expect(page).toHaveURL("/sign-in");

  const { email, password } = testUser("A");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(page).toHaveURL("/create-post");
  await expect(page.getByRole("button", { name: "Create Post" })).toBeVisible();
});

test("signed-out visitors can read but are asked to sign in to take part", async ({
  page,
}) => {
  const post = await seedPost({ title: uniqueTitle("signed-out") });
  await page.goto(`/post/${post.id}`);

  await expect(page.getByRole("heading", { name: post.title })).toBeVisible();
  await expect(page.getByLabel("Leave a comment")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Edit" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);

  // Upvoting sends them to sign in and back to the post afterwards
  await page.getByRole("button", { name: "▲ Upvote" }).click();
  await expect(page).toHaveURL("/sign-in");
  const { email, password } = testUser("B");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(`/post/${post.id}`);
  await expect(page.getByLabel("Leave a comment")).toBeVisible();
});

test("only the author sees edit and delete", async ({ browser }) => {
  const post = await seedPost({ title: uniqueTitle("ownership") }, "A");

  const authorPage = await (await browser.newContext()).newPage();
  await signIn(authorPage, "A");
  await authorPage.goto(`/post/${post.id}`);
  await expect(authorPage.getByRole("link", { name: "Edit" })).toBeVisible();
  await expect(authorPage.getByRole("button", { name: "Delete" })).toBeVisible();

  const otherPage = await (await browser.newContext()).newPage();
  await signIn(otherPage, "B");
  await otherPage.goto(`/post/${post.id}`);
  await expect(otherPage.getByRole("heading", { name: post.title })).toBeVisible();
  await expect(otherPage.getByRole("link", { name: "Edit" })).toHaveCount(0);
  await expect(otherPage.getByRole("button", { name: "Delete" })).toHaveCount(0);

  // Going straight to the edit URL doesn't help
  await otherPage.goto(`/edit/${post.id}`);
  await expect(otherPage.getByText("You can only edit posts you created.")).toBeVisible();
  await expect(otherPage.getByLabel("Title")).toHaveCount(0);

  // But they can upvote and comment
  await otherPage.goto(`/post/${post.id}`);
  await otherPage.getByRole("button", { name: "▲ Upvote" }).click();
  await expect(otherPage.getByText("1 upvotes")).toBeVisible();
  await otherPage.getByLabel("Leave a comment").fill("Nice find");
  await otherPage.getByRole("button", { name: "Post" }).click();
  await expect(otherPage.locator(".comment")).toContainText("Nice find");
});

test("creating an account asks the user to confirm their email", async ({ page }) => {
  // Fake Supabase's sign up response so the test doesn't create real accounts
  await page.route(/\/auth\/v1\/signup/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "00000000-0000-0000-0000-000000000000",
        email: "brand-new@example.com",
        aud: "authenticated",
        role: "",
        identities: [],
        created_at: new Date().toISOString(),
      }),
    }),
  );

  await page.goto("/sign-in");
  await page.getByRole("button", { name: "New here? Create an account" }).click();
  await page.getByLabel("Email").fill("brand-new@example.com");
  await page.getByLabel("Password").fill("secret123");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(page.getByText("brand-new@example.com")).toBeVisible();
});
