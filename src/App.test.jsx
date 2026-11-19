import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { supabaseMock } from "./test/supabaseMock";
import App from "./App";

vi.mock("./client", () => import("./test/supabaseMock"));

const now = new Date().toISOString();

const renderApp = (route = "/") =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );

describe("App", () => {
  it("shows the header with the title, search, and nav links", () => {
    supabaseMock.setHandler(() => ({ data: [], error: null }));
    renderApp();

    expect(
      screen.getByRole("heading", { name: "Seattle Spots!" }),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: "Create New Post" }),
    ).toHaveAttribute("href", "/create-post");
  });

  it("marks the current page's nav link as active", () => {
    renderApp("/create-post");

    expect(screen.getByRole("link", { name: "Create New Post" })).toHaveClass(
      "active",
    );
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveClass("active");
  });

  it("renders the create page at /create-post", () => {
    renderApp("/create-post");

    expect(
      screen.getByRole("button", { name: "Create Post" }),
    ).toBeInTheDocument();
  });

  it("renders the not-found page for unknown URLs", () => {
    renderApp("/this/does/not/exist");

    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("filters the home feed as you type in the search bar", async () => {
    const user = userEvent.setup();
    supabaseMock.setHandler(() => ({
      data: [
        { id: 1, title: "Ramen Danbo", upvotes: 1, created_at: now },
        { id: 2, title: "Discovery Park", upvotes: 2, created_at: now },
      ],
      error: null,
    }));
    renderApp();
    await screen.findByText("Ramen Danbo");

    await user.type(screen.getByPlaceholderText("Search"), "disc");

    expect(screen.getByText("Discovery Park")).toBeInTheDocument();
    expect(screen.queryByText("Ramen Danbo")).not.toBeInTheDocument();
  });

  it("doesn't reload the page when Enter is pressed in search", async () => {
    const user = userEvent.setup();
    supabaseMock.setHandler(() => ({ data: [], error: null }));
    renderApp();

    const search = screen.getByPlaceholderText("Search");
    await user.type(search, "ramen{Enter}");

    expect(search).toHaveValue("ramen");
  });
});
