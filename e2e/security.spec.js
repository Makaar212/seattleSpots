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

    const vote = await anon.rpc("toggle_vote", { target_post_id: post.id });
    expect(vote.error).not.toBeNull();

    const directVote = await anon.from("votes").insert({ post_id: post.id });
    expect(directVote.error).not.toBeNull();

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
});

test.describe("voting", () => {
  test("toggle_vote adds a vote, then takes it back", async () => {
    const post = await seedPost({ title: uniqueTitle("toggle") }, "A");
    const b = await clientFor("B");

    const first = await b.rpc("toggle_vote", { target_post_id: post.id });
    expect(first.error).toBeNull();
    expect(first.data).toEqual([{ voted: true, upvotes: 1 }]);

    const second = await b.rpc("toggle_vote", { target_post_id: post.id });
    expect(second.data).toEqual([{ voted: false, upvotes: 0 }]);

    const check = await anonClient().from("posts").select().eq("id", post.id).single();
    expect(check.data.upvotes).toBe(0);
  });

  test("each account counts once, and the total adds up", async () => {
    const post = await seedPost({ title: uniqueTitle("two-voters") }, "A");
    const a = await clientFor("A");
    const b = await clientFor("B");

    await a.rpc("toggle_vote", { target_post_id: post.id });
    const both = await b.rpc("toggle_vote", { target_post_id: post.id });
    expect(both.data).toEqual([{ voted: true, upvotes: 2 }]);

    // A takes their vote back; B's stays
    const aUndo = await a.rpc("toggle_vote", { target_post_id: post.id });
    expect(aUndo.data).toEqual([{ voted: false, upvotes: 1 }]);
  });

  test("a second vote can't be sneaked in through the votes table", async () => {
    const post = await seedPost({ title: uniqueTitle("double") }, "A");
    const b = await clientFor("B");

    const first = await b.from("votes").insert({ post_id: post.id });
    expect(first.error).toBeNull();
    const duplicate = await b.from("votes").insert({ post_id: post.id });
    expect(duplicate.error).not.toBeNull();

    const check = await anonClient().from("posts").select().eq("id", post.id).single();
    expect(check.data.upvotes).toBe(1);
  });

  test("users can't vote as someone else or touch other people's votes", async () => {
    const post = await seedPost({ title: uniqueTitle("vote-spoof") }, "A");
    const a = await clientFor("A");
    const b = await clientFor("B");
    const { data: aUser } = await a.auth.getUser();

    // B can't insert a vote that claims to be A's
    const spoof = await b.from("votes").insert({ post_id: post.id, user_id: aUser.user.id });
    expect(spoof.error).not.toBeNull();

    // A votes; B can't see or delete A's vote
    await a.rpc("toggle_vote", { target_post_id: post.id });
    const seen = await b.from("votes").select().eq("post_id", post.id);
    expect(seen.data).toEqual([]);
    const removed = await b
      .from("votes")
      .delete()
      .eq("post_id", post.id)
      .eq("user_id", aUser.user.id)
      .select();
    expect(removed.data ?? []).toHaveLength(0);

    const check = await anonClient().from("posts").select().eq("id", post.id).single();
    expect(check.data.upvotes).toBe(1);
  });

  test("signed-out visitors can't see anyone's votes", async () => {
    const post = await seedPost({ title: uniqueTitle("vote-privacy") }, "A");
    await (await clientFor("A")).rpc("toggle_vote", { target_post_id: post.id });

    const seen = await anonClient().from("votes").select().eq("post_id", post.id);
    expect(seen.data ?? []).toEqual([]);
  });

  test("voting on a post that doesn't exist returns nothing", async () => {
    const b = await clientFor("B");
    const missing = await b.rpc("toggle_vote", { target_post_id: 999999999 });
    expect(missing.error).toBeNull();
    expect(missing.data).toEqual([]);
  });

  test("the old add-1-every-click function is gone", async () => {
    const b = await clientFor("B");
    const old = await b.rpc("upvote_post", { target_post_id: 1 });
    expect(old.error).not.toBeNull();
  });
});

test.describe("tags", () => {
  test("only tags from the list are accepted", async () => {
    const a = await clientFor("A");
    const bad = await a
      .from("posts")
      .insert({ title: uniqueTitle("bad-tag"), tags: ["parks", "casinos"] });
    expect(bad.error).not.toBeNull();
  });

  test("a post can't have more than 3 tags", async () => {
    const a = await clientFor("A");
    const tooMany = await a
      .from("posts")
      .insert({ title: uniqueTitle("too-many"), tags: ["parks", "walks", "views", "coffee"] });
    expect(tooMany.error).not.toBeNull();

    const three = await a
      .from("posts")
      .insert({ title: uniqueTitle("three"), tags: ["parks", "walks", "views"] })
      .select()
      .single();
    expect(three.error).toBeNull();
    expect(three.data.tags).toEqual(["parks", "walks", "views"]);
  });

  test("only the author can change a post's tags", async () => {
    const post = await seedPost({ title: uniqueTitle("tag-owner"), tags: ["bars"] }, "A");
    const b = await clientFor("B");

    const hijack = await b
      .from("posts")
      .update({ tags: ["arts"] })
      .eq("id", post.id)
      .select();
    expect(hijack.data ?? []).toHaveLength(0);

    const check = await anonClient().from("posts").select("tags").eq("id", post.id).single();
    expect(check.data.tags).toEqual(["bars"]);
  });

  test("new posts default to no tags", async () => {
    const post = await seedPost({ title: uniqueTitle("default-tags") }, "A");
    expect(post.tags).toEqual([]);
  });
});
