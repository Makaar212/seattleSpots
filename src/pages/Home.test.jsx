import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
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
    const list = screen.getByRole("list", { name: "Posts" });
    expect(within(list).getAllByRole("link")).toHaveLength(3);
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

  it("shows an error with a retry button if posts fail to load", async () => {
    const user = userEvent.setup();
    let attempts = 0;
    supabaseMock.setHandler(() =>
      ++attempts === 1
        ? { data: null, error: { message: "network error" } }
        : { data: posts, error: null },
    );
    renderWithRouter(<Home search="" />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't load posts. Check your connection and try again.",
    );
    expect(
      screen.queryByText("No posts yet. Be the first to share a spot!"),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Ramen Danbo")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("ignores a slow older response after the sort changes", async () => {
    const user = userEvent.setup();
    const resolvers = [];
    supabaseMock.setHandler(
      () => new Promise((resolve) => resolvers.push(resolve)),
    );
    renderWithRouter(<Home search="" />);

    // Newest is still loading when the user switches to Most Popular
    await user.click(screen.getByRole("button", { name: "Most Popular" }));
    await waitFor(() => expect(resolvers).toHaveLength(2));

    // The popular response arrives first, then the stale newest one
    resolvers[1]({ data: [posts[1]], error: null });
    expect(await screen.findByText("Discovery Park")).toBeInTheDocument();
    resolvers[0]({ data: [posts[0]], error: null });

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByText("Discovery Park")).toBeInTheDocument();
    expect(screen.queryByText("Ramen Danbo")).not.toBeInTheDocument();
  });

  describe("tag filter", () => {
    it("shows All and every tag, with All selected by default", async () => {
      returnPosts(posts);
      renderWithRouter(<Home search="" />);
      await screen.findByText("Ramen Danbo");

      const filter = screen.getByRole("navigation", { name: "Filter by tag" });
      expect(within(filter).getAllByRole("link")).toHaveLength(11);
      expect(within(filter).getByRole("link", { name: "All" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(within(filter).getByRole("link", { name: "Parks" })).toHaveAttribute(
        "href",
        "/?tag=parks",
      );
      // No tag selected: no tag filter in the query
      const [call] = supabaseMock.callsFor("posts", "select");
      expect(call.ops.some(([m]) => m === "contains")).toBe(false);
    });

    it("filters the query by the tag in the URL", async () => {
      returnPosts([posts[1]]);
      renderWithRouter(<Home search="" />, { route: "/?tag=parks", path: "/" });
      await screen.findByText("Discovery Park");

      const [call] = supabaseMock.callsFor("posts", "select");
      expect(opArgs(call, "contains")).toEqual(["tags", ["parks"]]);
      const filter = screen.getByRole("navigation", { name: "Filter by tag" });
      expect(within(filter).getByRole("link", { name: "Parks" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(within(filter).getByRole("link", { name: "All" })).not.toHaveAttribute(
        "aria-current",
      );
    });

    it("ignores tags that aren't on the list", async () => {
      returnPosts(posts);
      renderWithRouter(<Home search="" />, { route: "/?tag=nope", path: "/" });
      await screen.findByText("Ramen Danbo");

      const [call] = supabaseMock.callsFor("posts", "select");
      expect(call.ops.some(([m]) => m === "contains")).toBe(false);
    });

    it("says when nothing has that tag yet", async () => {
      returnPosts([]);
      renderWithRouter(<Home search="" />, { route: "/?tag=bars", path: "/" });

      expect(
        await screen.findByText("No posts tagged Bars yet. Be the first!"),
      ).toBeInTheDocument();
    });

    it("refetches when you pick a different tag", async () => {
      const user = userEvent.setup();
      returnPosts(posts);
      renderWithRouter(<Home search="" />);
      await screen.findByText("Ramen Danbo");

      await user.click(screen.getByRole("link", { name: "Coffee" }));

      await waitFor(() =>
        expect(supabaseMock.callsFor("posts", "select")).toHaveLength(2),
      );
      const latest = supabaseMock.callsFor("posts", "select").at(-1);
      expect(opArgs(latest, "contains")).toEqual(["tags", ["coffee"]]);
    });
  });
});
