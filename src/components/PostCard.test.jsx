import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithRouter } from "../test/renderWithRouter";
import PostCard from "./PostCard";

// renderWithRouter wraps pages in AuthProvider, which loads the Supabase client
vi.mock("../client", () => import("../test/supabaseMock"));

const post = {
  id: 42,
  title: "Ramen Danbo",
  description: "Great tonkotsu",
  imageurl: "https://example.com/ramen.jpg",
  upvotes: 3,
  created_at: new Date().toISOString(),
};

describe("PostCard", () => {
  it("shows the title, time, and upvote count", () => {
    renderWithRouter(<PostCard post={post} />);

    expect(screen.getByRole("heading", { name: "Ramen Danbo" })).toBeInTheDocument();
    expect(screen.getByText("Posted just now")).toBeInTheDocument();
    expect(screen.getByText("3 upvotes")).toBeInTheDocument();
  });

  it("only shows title, time, and upvotes on the feed", () => {
    renderWithRouter(<PostCard post={post} />);

    expect(screen.queryByText("Great tonkotsu")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("links to the post's detail page", () => {
    renderWithRouter(<PostCard post={post} />);

    expect(screen.getByRole("link")).toHaveAttribute("href", "/post/42");
  });

  it("shows 0 upvotes when the count is null", () => {
    renderWithRouter(<PostCard post={{ ...post, upvotes: null }} />);

    expect(screen.getByText("0 upvotes")).toBeInTheDocument();
  });
});
