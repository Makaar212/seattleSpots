import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithRouter } from "../test/renderWithRouter";
import { hasOp, opArgs, supabaseMock, TEST_USER } from "../test/supabaseMock";
import PostDetail from "./PostDetail";

vi.mock("../client", () => import("../test/supabaseMock"));

const now = new Date().toISOString();

const basePost = {
  id: 7,
  title: "Ramen Danbo",
  description: "Rich tonkotsu.\nGo early, the line gets long.",
  imageurl: "https://example.com/ramen.jpg",
  upvotes: 3,
  created_at: now,
  user_id: TEST_USER.id,
};

const baseComments = [
  { id: 1, post_id: 7, text: "So good", created_at: now },
  { id: 2, post_id: 7, text: "Agreed", created_at: now },
];

// Routes each query to a response based on table and operation.
const ok = (data) => ({ data, error: null });
const fail = (message = "network error") => ({ data: null, error: { message } });

const setup = ({
  post = basePost,
  comments = baseComments,
  onFetchPost = () => ok(post),
  onFetchComments = () => ok(comments),
  onUpvote = () => ok((post?.upvotes ?? 0) + 1),
  onDeletePost = () => ok([post]),
  onInsertComment = (row) => ok({ id: 99, created_at: now, ...row }),
  user = TEST_USER,
} = {}) => {
  supabaseMock.setHandler((table, ops) => {
    const arg = (method) => ops.find(([m]) => m === method)?.[1];
    if (table === "rpc:upvote_post") return onUpvote(arg("rpc"));
    if (table === "posts" && hasOp(ops, "delete")) return onDeletePost();
    if (table === "posts" && hasOp(ops, "select")) return onFetchPost();
    if (table === "comments" && hasOp(ops, "insert")) return onInsertComment(arg("insert"));
    if (table === "comments" && hasOp(ops, "select")) return onFetchComments();
    return ok(null);
  });

  return renderWithRouter(<PostDetail />, {
    route: `/post/${post?.id ?? 404}`,
    path: "/post/:id",
    user,
  });
};

describe("PostDetail", () => {
  describe("loading and missing posts", () => {
    it("shows a loading message first", async () => {
      setup();

      expect(screen.getByText("Loading post...")).toBeInTheDocument();
      expect(await screen.findByText("Ramen Danbo")).toBeInTheDocument();
    });

    it("fetches the post by the id in the URL", async () => {
      setup();
      await screen.findByText("Ramen Danbo");

      const [call] = supabaseMock.callsFor("posts", "select");
      expect(opArgs(call, "eq")).toEqual(["id", "7"]);
      expect(hasOp(call.ops, "maybeSingle")).toBe(true);
    });

    it("shows a not-found message with a link home for a missing post", async () => {
      setup({ post: null });

      expect(
        await screen.findByText("This post doesn't exist or was deleted."),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
        "href",
        "/",
      );
    });
  });

  describe("load errors", () => {
    it("shows an error with a retry button if the post fails to load", async () => {
      const user = userEvent.setup();
      let attempts = 0;
      setup({
        onFetchPost: () => (++attempts === 1 ? fail() : ok(basePost)),
      });

      expect(
        await screen.findByText(
          "Couldn't load this post. Check your connection and try again.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByText("This post doesn't exist or was deleted."),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Try again" }));

      expect(
        await screen.findByRole("heading", { name: "Ramen Danbo" }),
      ).toBeInTheDocument();
    });
  });

  describe("post content", () => {
    it("shows the title, time, description, image, and upvotes", async () => {
      setup();

      expect(
        await screen.findByRole("heading", { name: "Ramen Danbo" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Posted just now")).toBeInTheDocument();
      expect(screen.getByText(/Rich tonkotsu/)).toBeInTheDocument();
      expect(screen.getByRole("img", { name: "Ramen Danbo" })).toHaveAttribute(
        "src",
        "https://example.com/ramen.jpg",
      );
      expect(screen.getByText("3 upvotes")).toBeInTheDocument();
    });

    it("leaves out the description and image when the post has none", async () => {
      setup({ post: { ...basePost, description: "", imageurl: null } });

      await screen.findByText("Ramen Danbo");
      expect(screen.queryByText(/Rich tonkotsu/)).not.toBeInTheDocument();
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    it("links to the edit page", async () => {
      setup();

      expect(await screen.findByRole("link", { name: "Edit" })).toHaveAttribute(
        "href",
        "/edit/7",
      );
    });
  });

  describe("upvotes", () => {
    it("increases the count and saves it", async () => {
      const user = userEvent.setup();
      setup();
      await screen.findByText("3 upvotes");

      await user.click(screen.getByRole("button", { name: "▲ Upvote" }));

      expect(screen.getByText("4 upvotes")).toBeInTheDocument();
      await waitFor(() =>
        expect(supabaseMock.callsFor("rpc:upvote_post", "rpc")).toHaveLength(1),
      );
      const [call] = supabaseMock.callsFor("rpc:upvote_post", "rpc");
      expect(opArgs(call, "rpc")).toEqual([{ target_post_id: 7 }]);
      // Never updates the post row directly
      expect(supabaseMock.callsFor("posts", "update")).toHaveLength(0);
    });

    it("allows upvoting any number of times", async () => {
      const user = userEvent.setup();
      setup();
      await screen.findByText("3 upvotes");

      const button = screen.getByRole("button", { name: "▲ Upvote" });
      await user.click(button);
      await user.click(button);
      await user.click(button);

      expect(screen.getByText("6 upvotes")).toBeInTheDocument();
      await waitFor(() =>
        expect(supabaseMock.callsFor("rpc:upvote_post", "rpc")).toHaveLength(3),
      );
    });

    it("starts from 0 when the post has no upvote count", async () => {
      const user = userEvent.setup();
      setup({ post: { ...basePost, upvotes: null } });
      await screen.findByText("0 upvotes");

      await user.click(screen.getByRole("button", { name: "▲ Upvote" }));

      expect(screen.getByText("1 upvotes")).toBeInTheDocument();
    });
    it("rolls back and shows an error if the upvote fails to save", async () => {
      const user = userEvent.setup();
      setup({ onUpvote: () => fail() });
      await screen.findByText("3 upvotes");

      await user.click(screen.getByRole("button", { name: "▲ Upvote" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Couldn't save your upvote. Try again.",
      );
      expect(screen.getByText("3 upvotes")).toBeInTheDocument();
    });

    it("treats a null result (post no longer exists) as a failure", async () => {
      const user = userEvent.setup();
      setup({ onUpvote: () => ok(null) });
      await screen.findByText("3 upvotes");

      await user.click(screen.getByRole("button", { name: "▲ Upvote" }));

      expect(await screen.findByRole("alert")).toBeInTheDocument();
      expect(screen.getByText("3 upvotes")).toBeInTheDocument();
    });
  });

  describe("comments", () => {
    it("lists the post's comments oldest first", async () => {
      setup();

      const list = await screen.findByRole("list");
      const items = within(list).getAllByRole("listitem");
      expect(items).toHaveLength(2);
      expect(items[0]).toHaveTextContent("So good");
      expect(items[1]).toHaveTextContent("Agreed");

      const [call] = supabaseMock.callsFor("comments", "select");
      expect(opArgs(call, "eq")).toEqual(["post_id", "7"]);
      expect(opArgs(call, "order")).toEqual(["created_at", { ascending: true }]);
    });

    it("shows an empty message when there are no comments", async () => {
      setup({ comments: [] });

      expect(await screen.findByText("No comments yet.")).toBeInTheDocument();
    });

    it("adds a new comment to the list and clears the input", async () => {
      const user = userEvent.setup();
      setup({ comments: [] });
      await screen.findByText("No comments yet.");

      const input = screen.getByLabelText("Leave a comment");
      await user.type(input, "Try the spicy one");
      await user.click(screen.getByRole("button", { name: "Post" }));

      expect(await screen.findByText("Try the spicy one")).toBeInTheDocument();
      expect(input).toHaveValue("");
      expect(screen.queryByText("No comments yet.")).not.toBeInTheDocument();

      const [insert] = supabaseMock.callsFor("comments", "insert");
      expect(opArgs(insert, "insert")).toEqual([
        { post_id: "7", text: "Try the spicy one" },
      ]);
    });

    it("ignores empty and whitespace-only comments", async () => {
      const user = userEvent.setup();
      setup();
      await screen.findByText("So good");

      await user.click(screen.getByRole("button", { name: "Post" }));
      await user.type(screen.getByLabelText("Leave a comment"), "   ");
      await user.click(screen.getByRole("button", { name: "Post" }));

      expect(supabaseMock.callsFor("comments", "insert")).toHaveLength(0);
    });

    it("shows an error and keeps the text if the comment fails to save", async () => {
      const user = userEvent.setup();
      setup({ onInsertComment: () => fail() });
      await screen.findByText("So good");

      const input = screen.getByLabelText("Leave a comment");
      await user.type(input, "Lost comment");
      await user.click(screen.getByRole("button", { name: "Post" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Couldn't post your comment. Try again.",
      );
      expect(input).toHaveValue("Lost comment");
      expect(screen.getAllByRole("listitem")).toHaveLength(2);
    });

    it("disables the Post button while the comment is saving", async () => {
      const user = userEvent.setup();
      let finish;
      setup({
        onInsertComment: () => new Promise((resolve) => (finish = resolve)),
      });
      await screen.findByText("So good");

      await user.type(screen.getByLabelText("Leave a comment"), "Hi");
      await user.click(screen.getByRole("button", { name: "Post" }));

      expect(screen.getByRole("button", { name: "Posting..." })).toBeDisabled();
      finish(ok({ id: 50, post_id: 7, text: "Hi", created_at: now }));
      expect(await screen.findByText("Hi")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Post" })).toBeEnabled();
    });

    it("shows a message when comments fail to load", async () => {
      setup({ onFetchComments: () => fail() });

      expect(await screen.findByText("Couldn't load comments.")).toBeInTheDocument();
      expect(screen.queryByText("No comments yet.")).not.toBeInTheDocument();
      // The post itself still shows
      expect(screen.getByRole("heading", { name: "Ramen Danbo" })).toBeInTheDocument();
    });
  });

  describe("deleting", () => {
    it("does nothing if the user cancels the confirm", async () => {
      const user = userEvent.setup();
      vi.spyOn(window, "confirm").mockReturnValue(false);
      setup();
      await screen.findByText("Ramen Danbo");

      await user.click(screen.getByRole("button", { name: "Delete" }));

      expect(window.confirm).toHaveBeenCalled();
      expect(supabaseMock.callsFor("posts", "delete")).toHaveLength(0);
      expect(screen.getByTestId("location")).toHaveTextContent("/post/7");
    });

    it("deletes the post and goes home after confirming", async () => {
      const user = userEvent.setup();
      vi.spyOn(window, "confirm").mockReturnValue(true);
      setup();
      await screen.findByText("Ramen Danbo");

      await user.click(screen.getByRole("button", { name: "Delete" }));

      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/),
      );
      const [del] = supabaseMock.callsFor("posts", "delete");
      expect(opArgs(del, "eq")).toEqual(["id", "7"]);
      expect(screen.getByRole("status")).toHaveTextContent("Post deleted.");
    });

    it("shows an error and stays on the post if the delete fails", async () => {
      const user = userEvent.setup();
      vi.spyOn(window, "confirm").mockReturnValue(true);
      setup({ onDeletePost: () => fail() });
      await screen.findByText("Ramen Danbo");

      await user.click(screen.getByRole("button", { name: "Delete" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Couldn't delete this post. Try again.",
      );
      expect(screen.getByTestId("location")).toHaveTextContent("/post/7");
      expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled();
    });

    it("treats a delete that removed no rows as a failure", async () => {
      const user = userEvent.setup();
      vi.spyOn(window, "confirm").mockReturnValue(true);
      setup({ onDeletePost: () => ok([]) });
      await screen.findByText("Ramen Danbo");

      await user.click(screen.getByRole("button", { name: "Delete" }));

      expect(await screen.findByRole("alert")).toBeInTheDocument();
      expect(screen.getByTestId("location")).toHaveTextContent("/post/7");
    });

    it("disables the button while deleting", async () => {
      const user = userEvent.setup();
      vi.spyOn(window, "confirm").mockReturnValue(true);
      let finish;
      setup({ onDeletePost: () => new Promise((resolve) => (finish = resolve)) });
      await screen.findByText("Ramen Danbo");

      await user.click(screen.getByRole("button", { name: "Delete" }));

      expect(screen.getByRole("button", { name: "Deleting..." })).toBeDisabled();
      finish(ok([basePost]));
      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/),
      );
    });
  });

  describe("who can do what", () => {
    it("shows edit and delete only to the post's author", async () => {
      setup();

      expect(await screen.findByRole("link", { name: "Edit" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    });

    it("hides edit and delete from other signed-in users", async () => {
      setup({ user: { id: "someone-else", email: "other@example.com" } });
      await screen.findByText("Ramen Danbo");

      expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
      // They can still upvote and comment
      expect(screen.getByRole("button", { name: "▲ Upvote" })).toBeInTheDocument();
      expect(screen.getByLabelText("Leave a comment")).toBeInTheDocument();
    });

    it("hides edit and delete on posts that have no author", async () => {
      setup({ post: { ...basePost, user_id: null } });
      await screen.findByText("Ramen Danbo");

      expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    });

    it("lets signed-out visitors read the post and comments", async () => {
      setup({ user: null });

      expect(await screen.findByRole("heading", { name: "Ramen Danbo" })).toBeInTheDocument();
      expect(screen.getByText("So good")).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    });

    it("asks signed-out visitors to sign in to comment", async () => {
      setup({ user: null });
      await screen.findByText("So good");

      expect(screen.queryByLabelText("Leave a comment")).not.toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
        "href",
        "/sign-in",
      );
      expect(screen.getByText(/to leave a comment/)).toBeInTheDocument();
    });

    it("sends signed-out visitors to sign in when they upvote", async () => {
      const user = userEvent.setup();
      setup({ user: null });
      await screen.findByText("3 upvotes");

      await user.click(screen.getByRole("button", { name: "▲ Upvote" }));

      expect(screen.getByTestId("location")).toHaveTextContent("/sign-in");
      expect(supabaseMock.callsFor("rpc:upvote_post", "rpc")).toHaveLength(0);
    });
  });
});
