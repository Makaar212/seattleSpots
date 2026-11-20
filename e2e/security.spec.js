// These tests talk to the real database the way an attacker would: directly
// through the API with the public key, skipping the app's UI entirely.
// They check that the rules in supabase/migrations/0002 actually hold.
import { expect, test } from "@playwright/test";
import {
  anonClient,
  cleanupTestPosts,
  clientFor,
  seedPost,
  uniqueTitle,
} from "./helpers";

test.beforeAll(cleanupTestPosts);
test.afterAll(cleanupTestPosts);

test.describe("signed-out visitors", () => {
  test("can read posts and comments", async () => {
    const post = await seedPost({ title: uniqueTitle("anon-read") });
    const anon = anonClient();

    const posts = await anon.from("posts").select().eq("id", post.id);
    expect(posts.error).toBeNull();
    expect(posts.data).toHaveLength(1);

    const comments = await anon.from("comments").select().eq("post_id", post.id);
    expect(comments.error).toBeNull();
  });

  test("can't create posts or comments", async () => {
    const post = await seedPost({ title: uniqueTitle("anon-write") });
    const anon = anonClient();

    const newPost = await anon.from("posts").insert({ title: uniqueTitle("anon") });
    expect(newPost.error).not.toBeNull();

    const comment = await anon
      .from("comments")
      .insert({ post_id: post.id, text: "anon comment" });
    expect(comment.error).not.toBeNull();
  });

  test("can't edit, delete, or upvote", async () => {
    const post = await seedPost({ title: uniqueTitle("anon-change") });
    const anon = anonClient();

    const update = await anon
      .from("posts")
      .update({ title: "hacked" })
      .eq("id", post.id)
      .select();
    expect(update.data ?? []).toHaveLength(0);

    const del = await anon.from("posts").delete().eq("id", post.id).select();
    expect(del.data ?? []).toHaveLength(0);

    const upvote = await anon.rpc("upvote_post", { target_post_id: post.id });
    expect(upvote.error).not.toBeNull();

    const check = await anon.from("posts").select().eq("id", post.id).single();
    expect(check.data.title).toBe(post.title);
    expect(check.data.upvotes).toBe(0);
  });
});

test.describe("signed-in users", () => {
  test("new posts and comments belong to whoever made them", async () => {
    const a = await clientFor("A");
    const { data: user } = await a.auth.getUser();

    const post = await seedPost({ title: uniqueTitle("owner") }, "A");
    expect(post.user_id).toBe(user.user.id);
    expect(post.upvotes).toBe(0);

    const comment = await a
      .from("comments")
      .insert({ post_id: post.id, text: "mine" })
      .select()
      .single();
    expect(comment.error).toBeNull();
    expect(comment.data.user_id).toBe(user.user.id);
  });

  test("can't create a post as someone else", async () => {
    const a = await clientFor("A");
    const b = await clientFor("B");
    const { data: bUser } = await b.auth.getUser();

    const result = await a
      .from("posts")
      .insert({ title: uniqueTitle("impersonate"), user_id: bUser.user.id });
    expect(result.error).not.toBeNull();
  });

  test("can't edit or delete someone else's post", async () => {
    const post = await seedPost({ title: uniqueTitle("not-yours") }, "A");
    const b = await clientFor("B");

    const update = await b
      .from("posts")
      .update({ title: "hacked by B" })
      .eq("id", post.id)
      .select();
    expect(update.data ?? []).toHaveLength(0);

    const del = await b.from("posts").delete().eq("id", post.id).select();
    expect(del.data ?? []).toHaveLength(0);

    const check = await anonClient().from("posts").select().eq("id", post.id).single();
    expect(check.data.title).toBe(post.title);
  });

  test("can edit and delete their own post", async () => {
    const post = await seedPost({ title: uniqueTitle("own-edit") }, "A");
    const a = await clientFor("A");

    const update = await a
      .from("posts")
      .update({ title: `${post.title} edited` })
      .eq("id", post.id)
      .select();
    expect(update.error).toBeNull();
    expect(update.data).toHaveLength(1);

    const del = await a.from("posts").delete().eq("id", post.id).select();
    expect(del.error).toBeNull();
    expect(del.data).toHaveLength(1);
  });

  test("can't set upvotes directly, even on their own post", async () => {
    const a = await clientFor("A");

    const inflatedInsert = await a
      .from("posts")
      .insert({ title: uniqueTitle("inflated"), upvotes: 999999 });
    expect(inflatedInsert.error).not.toBeNull();

    const post = await seedPost({ title: uniqueTitle("own-votes") }, "A");
    const inflatedUpdate = await a
      .from("posts")
      .update({ upvotes: 999999 })
      .eq("id", post.id);
    expect(inflatedUpdate.error).not.toBeNull();

    const check = await anonClient().from("posts").select().eq("id", post.id).single();
    expect(check.data.upvotes).toBe(0);
  });

  test("upvote_post adds exactly 1 and returns the new total", async () => {
    const post = await seedPost({ title: uniqueTitle("rpc") }, "A");
    const b = await clientFor("B");

    const first = await b.rpc("upvote_post", { target_post_id: post.id });
    expect(first.error).toBeNull();
    expect(first.data).toBe(1);

    const second = await b.rpc("upvote_post", { target_post_id: post.id });
    expect(second.data).toBe(2);

    const missing = await b.rpc("upvote_post", { target_post_id: 999999999 });
    expect(missing.error).toBeNull();
    expect(missing.data).toBeNull();
  });
});
