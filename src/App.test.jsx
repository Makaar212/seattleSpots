import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { supabaseMock, TEST_USER } from "./test/supabaseMock";
import App from "./App";

vi.mock("./client", () => import("./test/supabaseMock"));

const now = new Date().toISOString();

const renderApp = (route = "/", { user = null } = {}) => {
  supabaseMock.setUser(user);
  supabaseMock.setHandler(() => ({ data: [], error: null }));
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );
};

describe("App", () => {
  describe("header", () => {
    it("shows the logo, search, theme toggle, and Share a spot", () => {
      renderApp();
      const header = within(screen.getByRole("banner"));

      expect(header.getByRole("link", { name: "Seattle Spots" })).toHaveAttribute(
        "href",
        "/",
      );
      expect(header.getByRole("searchbox", { name: "Search posts" })).toBeInTheDocument();
      expect(header.getByRole("button", { name: /Switch to (dark|light) mode/ })).toBeInTheDocument();
      expect(header.getByRole("link", { name: "Share a spot" })).toHaveAttribute(
        "href",
        "/create-post",
      );
    });

    it("shows a Sign in link when signed out", async () => {
      renderApp();

      expect(await screen.findByRole("link", { name: "Sign in" })).toHaveAttribute(
        "href",
        "/sign-in",
      );
      expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
    });

    it("shows the user's email and a Sign out button when signed in", async () => {
      renderApp("/", { user: TEST_USER });

      expect(await screen.findByText(TEST_USER.email)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Sign in" })).not.toBeInTheDocument();
    });

    it("signs out, confirms, and switches back to the Sign in link", async () => {
      const user = userEvent.setup();
      renderApp("/", { user: TEST_USER });

      await user.click(await screen.findByRole("button", { name: "Sign out" }));

      expect(supabaseMock.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
      expect(await screen.findByRole("link", { name: "Sign in" })).toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent("Signed out.");
    });

    it("shows an error if signing out fails", async () => {
      const user = userEvent.setup();
      renderApp("/", { user: TEST_USER });
      supabaseMock.auth.signOut.mockResolvedValueOnce({ error: { message: "x" } });

      await user.click(await screen.findByRole("button", { name: "Sign out" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Couldn't sign out. Try again.",
      );
      expect(screen.getByText(TEST_USER.email)).toBeInTheDocument();
    });

    it("updates when Supabase reports a sign in, e.g. from an email confirmation link", async () => {
      renderApp();
      await screen.findByRole("link", { name: "Sign in" });

      supabaseMock.emitAuth("SIGNED_IN", TEST_USER);

      expect(await screen.findByText(TEST_USER.email)).toBeInTheDocument();
    });

    it("marks Share a spot as active on the create page", async () => {
      renderApp("/create-post", { user: TEST_USER });
      const header = within(screen.getByRole("banner"));

      await screen.findByRole("button", { name: "Create Post" });
      expect(header.getByRole("link", { name: "Share a spot" })).toHaveClass("active");
    });

    it("marks Sign in as active on the sign in page", async () => {
      renderApp("/sign-in");
      const header = within(screen.getByRole("banner"));

      expect(await header.findByRole("link", { name: "Sign in" })).toHaveClass("active");
      expect(header.getByRole("link", { name: "Share a spot" })).not.toHaveClass("active");
    });
  });

  describe("routes", () => {
    it("shows the create page to signed-in users", async () => {
      renderApp("/create-post", { user: TEST_USER });

      expect(
        await screen.findByRole("button", { name: "Create Post" }),
      ).toBeInTheDocument();
    });

    it("sends signed-out users from create to sign in", async () => {
      renderApp("/create-post");

      expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Create Post" }),
      ).not.toBeInTheDocument();
    });

    it("sends signed-out users from edit to sign in", async () => {
      renderApp("/edit/7");

      expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    });

    it("returns to the create page after signing in from it", async () => {
      const user = userEvent.setup();
      renderApp("/create-post");
      await screen.findByRole("heading", { name: "Sign in" });
      supabaseMock.auth.signInWithPassword.mockImplementationOnce(async () => {
        supabaseMock.emitAuth("SIGNED_IN", TEST_USER);
        return { data: { session: { user: TEST_USER } }, error: null };
      });

      await user.type(screen.getByLabelText("Email"), TEST_USER.email);
      await user.type(screen.getByLabelText("Password"), "secret123");
      await user.click(screen.getByRole("button", { name: "Sign in" }));

      expect(
        await screen.findByRole("button", { name: "Create Post" }),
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
  });

  describe("search", () => {
    it("filters the home feed as you type", async () => {
      const user = userEvent.setup();
      renderApp();
      supabaseMock.setHandler(() => ({
        data: [
          { id: 1, title: "Ramen Danbo", upvotes: 1, created_at: now },
          { id: 2, title: "Discovery Park", upvotes: 2, created_at: now },
        ],
        error: null,
      }));
      await user.click(screen.getByRole("button", { name: "Most Popular" }));
      await screen.findByText("Ramen Danbo");

      await user.type(screen.getByRole("searchbox", { name: "Search posts" }), "disc");

      expect(screen.getByText("Discovery Park")).toBeInTheDocument();
      expect(screen.queryByText("Ramen Danbo")).not.toBeInTheDocument();
    });

    it("doesn't reload the page when Enter is pressed", async () => {
      const user = userEvent.setup();
      renderApp();

      const search = screen.getByRole("searchbox", { name: "Search posts" });
      await user.type(search, "ramen{Enter}");

      await waitFor(() => expect(search).toHaveValue("ramen"));
    });
  });
});
