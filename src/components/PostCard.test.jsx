import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithRouter } from "../test/renderWithRouter";
import PostCard from "./PostCard";

// renderWithRouter wraps pages in AuthProvider, which loads the Supabase client
vi.mock("../client", () => import("../test/supabaseMock"));

const post = {
  id: 42,
  title: "Ramen Danbo",
  description: "Great tonkotsu. Go at 2pm to skip the line.",
  imageurl: "https://example.com/ramen.jpg",
  upvotes: 3,
  created_at: new Date().toISOString(),
  comments: [{ count: 2 }],
};

const renderCard = (overrides = {}) =>
  renderWithRouter(
    <ol>
      <PostCard post={{ ...post, ...overrides }} />
    </ol>,
  );

const voteRail = (container) => container.querySelector(".voteRail");

describe("PostCard", () => {
  it("shows the title, time, and upvote count", () => {
    const { container } = renderCard();

    expect(screen.getByRole("heading", { name: "Ramen Danbo" })).toBeInTheDocument();
    expect(screen.getByText("Posted just now")).toBeInTheDocument();
    expect(voteRail(container)).toHaveTextContent("3 upvotes");
  });

  it("previews the description and shows a thumbnail", () => {
    const { container } = renderCard();

    expect(screen.getByText(/Great tonkotsu/)).toBeInTheDocument();
    const thumb = container.querySelector("img.postRowThumb");
    expect(thumb).toHaveAttribute("src", "https://example.com/ramen.jpg");
    // Decorative here: the title already says what the post is
    expect(thumb).toHaveAttribute("alt", "");
  });

  it("leaves out the preview and thumbnail when the post has neither", () => {
    const { container } = renderCard({ description: "", imageurl: null });

    expect(screen.queryByText(/Great tonkotsu/)).not.toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });

  it("shows the comment count with the right plural", () => {
    renderCard();
    expect(screen.getByText("2 comments")).toBeInTheDocument();
  });

  it("says 1 comment, not 1 comments", () => {
    renderCard({ comments: [{ count: 1 }] });
    expect(screen.getByText("1 comment")).toBeInTheDocument();
  });

  it("shows 0 comments when the count is missing", () => {
    renderCard({ comments: undefined });
    expect(screen.getByText("0 comments")).toBeInTheDocument();
  });

  it("links to the post's detail page", () => {
    renderCard();

    expect(screen.getByRole("link", { name: "Ramen Danbo" })).toHaveAttribute(
      "href",
      "/post/42",
    );
  });

  it("shows 0 upvotes when the count is null", () => {
    const { container } = renderCard({ upvotes: null });

    expect(voteRail(container)).toHaveTextContent("0 upvotes");
  });

  it("shows the post's tags as plain labels", () => {
    renderCard({ tags: ["restaurants", "fast-food"] });

    const tags = screen.getByRole("list", { name: "Tags" });
    expect(tags).toHaveTextContent("Restaurants");
    expect(tags).toHaveTextContent("Fast food");
    // The whole row is already a link, so tags aren't separate links here
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("shows no tag list when the post has no tags", () => {
    renderCard({ tags: [] });
    expect(screen.queryByRole("list", { name: "Tags" })).not.toBeInTheDocument();
  });
});
