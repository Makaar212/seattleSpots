import { expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

// Every post an e2e test creates starts with this prefix so cleanup can find it.
export const E2E_PREFIX = "e2e-test";

export const uniqueTitle = (label) =>
  `${E2E_PREFIX} ${label} ${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

// Two test accounts from .env (see .env.example). "A" is the default author.
export const testUser = (who = "A") => {
  const email = process.env[`E2E_USER_${who}_EMAIL`];
  const password = process.env[`E2E_USER_${who}_PASSWORD`];
  if (!email || !password) {
    throw new Error(
      `Missing E2E_USER_${who}_EMAIL / E2E_USER_${who}_PASSWORD in .env. ` +
        "Create a confirmed test account in Supabase > Authentication > Users.",
    );
  }
  return { email, password };
};

const newClient = () =>
  createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

// A Supabase client with no session, like a signed-out visitor.
export const anonClient = () => newClient();

// Supabase rate-limits sign ins, so each test account signs in once per test
// run and every test reuses that client and session.
const signedIn = {};

const signInOnce = async (who) => {
  if (!signedIn[who]) {
    const client = newClient();
    const { data, error } = await client.auth.signInWithPassword(testUser(who));
    if (error) throw new Error(`e2e sign in as ${who} failed: ${error.message}`);
    signedIn[who] = { client, session: data.session };
  }
  return signedIn[who];
};

// A Supabase client signed in as test user A or B.
export const clientFor = async (who = "A") => (await signInOnce(who)).client;

// Removes posts left behind by e2e tests (comments cascade). RLS only lets each
// user delete their own, so clean up as both test users.
export const cleanupTestPosts = async () => {
  for (const who of ["A", "B"]) {
    const client = await clientFor(who);
    const { error } = await client
      .from("posts")
      .delete()
      .like("title", `${E2E_PREFIX}%`);
    if (error) throw new Error(`e2e cleanup failed: ${error.message}`);
  }
};

// Creates a post directly in the database as test user A (or B).
export const seedPost = async (fields, who = "A") => {
  const client = await clientFor(who);
  const { data, error } = await client
    .from("posts")
    .insert(fields)
    .select()
    .single();
  if (error) throw new Error(`e2e seed failed: ${error.message}`);
  return data;
};

// Has each listed test account upvote a post (one vote per account).
export const seedVotes = async (postId, voters = ["A"]) => {
  for (const who of voters) {
    const client = await clientFor(who);
    const { data, error } = await client.rpc("toggle_vote", { target_post_id: postId });
    if (error) throw new Error(`e2e vote failed: ${error.message}`);
    if (!data?.[0]?.voted) throw new Error(`e2e vote by ${who} removed a vote instead of adding one`);
  }
};

// Where supabase-js keeps the session in the browser (sb-<project ref>-auth-token)
const storageKey = () =>
  `sb-${new URL(process.env.VITE_SUPABASE_URL).hostname.split(".")[0]}-auth-token`;

// Starts the page signed in as test user A or B by handing it the saved
// session, without going through the sign in form (which is rate-limited).
// The session is re-applied on every page load, so don't use this in a test
// that signs out. Use signInThroughForm for that.
export const signIn = async (page, who = "A") => {
  const { session } = await signInOnce(who);
  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key, value),
    [storageKey(), JSON.stringify(session)],
  );
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Sign Out" })).toBeVisible();
};

// Signs in through the real sign in page, for tests about signing in itself.
export const signInThroughForm = async (page, who = "A") => {
  const { email, password } = testUser(who);
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("button", { name: "Sign Out" })).toBeVisible();
};
