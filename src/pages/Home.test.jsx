import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithRouter } from "../test/renderWithRouter";
import { opArgs, supabaseMock } from "../test/supabaseMock";
import Home from "./Home";

vi.mock("../client", () => import("../test/supabaseMock"));

const now = new Date().toISOString();
const posts = [
  { id: 1, title: "Ramen Danbo", upvotes: 3, created_at: now },
  { id: 2, title: "Discovery Park", upvotes: 10, created_at: now },
  { id: 3, title: "Pike Place Market", upvotes: null, created_at: now },
];

const returnPosts = (rows) =>
  supabaseMock.setHandler(() => ({ data: rows, error: null }));

describe("Home", () => {
  it("shows a loading message until posts arrive", async () => {
    returnPosts(posts);
    renderWithRouter(<Home search="" />);

    expect(screen.getByText("Loading posts...")).toBeInTheDocument();
    expect(await screen.findByText("Ramen Danbo")).toBeInTheDocument();
    expect(screen.queryByText("Loading posts...")).not.toBeInTheDocument();
  });

  it("renders a card for every post", async () => {
    returnPosts(posts);
    renderWithRouter(<Home search="" />);

    expect(await screen.findByText("Ramen Danbo")).toBeInTheDocument();
    expect(screen.getByText("Discovery Park")).toBeInTheDocument();
    expect(screen.getByText("Pike Place Market")).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });

  it("shows an empty message when there are no posts", async () => {
    returnPosts([]);
    renderWithRouter(<Home search="" />);

    expect(
      await screen.findByText("No posts yet. Be the first to share a spot!"),
    ).toBeInTheDocument();
  });

  it("treats a null response as no posts", async () => {
    returnPosts(null);
    renderWithRouter(<Home search="" />);

    expect(
      await screen.findByText("No posts yet. Be the first to share a spot!"),
    ).toBeInTheDocument();
  });

  it("fetches newest first by default", async () => {
    returnPosts(posts);
    renderWithRouter(<Home search="" />);
    await screen.findByText("Ramen Danbo");

    const [call] = supabaseMock.callsFor("posts", "select");
    expect(opArgs(call, "order")).toEqual([
      "created_at",
      { ascending: false, nullsFirst: false },
    ]);
    expect(screen.getByRole("button", { name: "Newest" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("refetches ordered by upvotes when Most Popular is clicked", async () => {
    const user = userEvent.setup();
    returnPosts(posts);
    renderWithRouter(<Home search="" />);
    await screen.findByText("Ramen Danbo");

    await user.click(screen.getByRole("button", { name: "Most Popular" }));

    await waitFor(() =>
      expect(supabaseMock.callsFor("posts", "select")).toHaveLength(2),
    );
    const latest = supabaseMock.callsFor("posts", "select").at(-1);
    expect(opArgs(latest, "order")).toEqual([
      "upvotes",
      { ascending: false, nullsFirst: false },
    ]);
    expect(
      screen.getByRole("button", { name: "Most Popular" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Newest" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("switches back to newest when Newest is clicked", async () => {
    const user = userEvent.setup();
    returnPosts(posts);
    renderWithRouter(<Home search="" />);
    await screen.findByText("Ramen Danbo");

    await user.click(screen.getByRole("button", { name: "Most Popular" }));
    await user.click(screen.getByRole("button", { name: "Newest" }));

    await waitFor(() =>
      expect(supabaseMock.callsFor("posts", "select")).toHaveLength(3),
    );
    const latest = supabaseMock.callsFor("posts", "select").at(-1);
    expect(opArgs(latest, "order")[0]).toBe("created_at");
  });

  it("filters posts by title", async () => {
    returnPosts(posts);
    renderWithRouter(<Home search="park" />);

    expect(await screen.findByText("Discovery Park")).toBeInTheDocument();
    expect(screen.queryByText("Ramen Danbo")).not.toBeInTheDocument();
    expect(screen.queryByText("Pike Place Market")).not.toBeInTheDocument();
  });

  it("ignores case when searching", async () => {
    returnPosts(posts);
    renderWithRouter(<Home search="RAMEN" />);

    expect(await screen.findByText("Ramen Danbo")).toBeInTheDocument();
    expect(screen.queryByText("Discovery Park")).not.toBeInTheDocument();
  });

  it("shows a no-match message when the search finds nothing", async () => {
    returnPosts(posts);
    renderWithRouter(<Home search="tacos" />);

    expect(await screen.findByText('No posts match "tacos".')).toBeInTheDocument();
    expect(
      screen.queryByText("No posts yet. Be the first to share a spot!"),
    ).not.toBeInTheDocument();
  });
});
