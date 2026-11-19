import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithRouter } from "../test/renderWithRouter";
import { hasOp, opArgs, supabaseMock } from "../test/supabaseMock";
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
};

const baseComments = [
  { id: 1, post_id: 7, text: "So good", created_at: now },
  { id: 2, post_id: 7, text: "Agreed", created_at: now },
];

// Routes each query to a response based on table and operation.
const setup = ({
  post = basePost,
  comments = baseComments,
  onInsertComment = (row) => ({
    data: { id: 99, created_at: now, ...row },
    error: null,
  }),
} = {}) => {
  supabaseMock.setHandler((table, ops) => {
    if (table === "posts" && hasOp(ops, "select")) {
      return { data: post, error: null };
    }
    if (table === "comments" && hasOp(ops, "insert")) {
      return onInsertComment(ops.find(([m]) => m === "insert")[1]);
    }
    if (table === "comments" && hasOp(ops, "select")) {
      return { data: comments, error: null };
    }
    return { data: null, error: null };
  });

  return renderWithRouter(<PostDetail />, {
    route: `/post/${post?.id ?? 404}`,
    path: "/post/:id",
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
        expect(supabaseMock.callsFor("posts", "update")).toHaveLength(1),
      );
      const [update] = supabaseMock.callsFor("posts", "update");
      expect(opArgs(update, "update")).toEqual([{ upvotes: 4 }]);
      expect(opArgs(update, "eq")).toEqual(["id", "7"]);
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
        expect(supabaseMock.callsFor("posts", "update")).toHaveLength(3),
      );
    });

    it("starts from 0 when the post has no upvote count", async () => {
      const user = userEvent.setup();
      setup({ post: { ...basePost, upvotes: null } });
      await screen.findByText("0 upvotes");

      await user.click(screen.getByRole("button", { name: "▲ Upvote" }));

      expect(screen.getByText("1 upvotes")).toBeInTheDocument();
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

    it("keeps the text if the comment fails to save", async () => {
      const user = userEvent.setup();
      setup({
        onInsertComment: () => ({ data: null, error: { message: "nope" } }),
      });
      await screen.findByText("So good");

      const input = screen.getByLabelText("Leave a comment");
      await user.type(input, "Lost comment");
      await user.click(screen.getByRole("button", { name: "Post" }));

      await waitFor(() =>
        expect(supabaseMock.callsFor("comments", "insert")).toHaveLength(1),
      );
      expect(input).toHaveValue("Lost comment");
      expect(screen.getAllByRole("listitem")).toHaveLength(2);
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
    });
  });
});
