import { describe, expect, it, vi } from "vitest";
import { StrictMode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import userEvent from "@testing-library/user-event";
import { renderWithRouter } from "../test/renderWithRouter";
import { hasOp, opArgs, supabaseMock, TEST_USER } from "../test/supabaseMock";
import AuthProvider from "../components/AuthProvider";
import EditPost from "./EditPost";

vi.mock("../client", () => import("../test/supabaseMock"));

const post = {
  id: 7,
  title: "Ramen Danbo",
  description: "Rich tonkotsu",
  imageurl: "https://example.com/ramen.jpg",
  upvotes: 3,
  created_at: new Date().toISOString(),
  user_id: TEST_USER.id,
  tags: ["restaurants"],
};

const ok = (data) => ({ data, error: null });
const fail = (message = "network error") => ({ data: null, error: { message } });

const setup = ({
  onFetch = () => ok(post),
  onUpdate = (changes) => ok([{ ...post, ...changes }]),
  user = TEST_USER,
} = {}) => {
  supabaseMock.setHandler((table, ops) => {
    if (hasOp(ops, "update")) return onUpdate(opArgs({ ops }, "update")[0]);
    if (hasOp(ops, "select")) return onFetch();
    return ok(null);
  });
  return renderWithRouter(<EditPost />, {
    route: "/edit/7",
    path: "/edit/:id",
    user,
  });
};

const changeTitle = async (user, text) => {
  const title = await screen.findByDisplayValue("Ramen Danbo");
  await user.clear(title);
  await user.type(title, text);
};

describe("EditPost", () => {
  describe("loading", () => {
    it("shows a loading message, then the form", async () => {
      setup();

      expect(screen.getByText("Loading post...")).toBeInTheDocument();
      expect(await screen.findByDisplayValue("Ramen Danbo")).toBeInTheDocument();
    });

    it("fills the form with the post's current values", async () => {
      setup();

      expect(await screen.findByDisplayValue("Ramen Danbo")).toBeInTheDocument();
      expect(screen.getByLabelText("Content")).toHaveValue("Rich tonkotsu");
      expect(screen.getByLabelText("Image Url")).toHaveValue(
        "https://example.com/ramen.jpg",
      );

      const [call] = supabaseMock.callsFor("posts", "select");
      expect(opArgs(call, "eq")).toEqual(["id", "7"]);
    });

    it("fills empty strings for missing optional fields", async () => {
      setup({ onFetch: () => ok({ ...post, description: null, imageurl: null }) });

      expect(await screen.findByDisplayValue("Ramen Danbo")).toBeInTheDocument();
      expect(screen.getByLabelText("Content")).toHaveValue("");
      expect(screen.getByLabelText("Image Url")).toHaveValue("");
    });

    it("shows a not-found message instead of an empty form for a missing post", async () => {
      setup({ onFetch: () => ok(null) });

      expect(
        await screen.findByText("This post doesn't exist or was deleted."),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
        "href",
        "/",
      );
    });

    it("shows an error with a retry button if the post fails to load", async () => {
      const user = userEvent.setup();
      let attempts = 0;
      setup({ onFetch: () => (++attempts === 1 ? fail() : ok(post)) });

      expect(
        await screen.findByText(
          "Couldn't load this post. Check your connection and try again.",
        ),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Try again" }));

      expect(await screen.findByDisplayValue("Ramen Danbo")).toBeInTheDocument();
    });
  });

  it("doesn't let a slow duplicate load overwrite what the user typed", async () => {
    // In development, StrictMode runs the load effect twice. If the second
    // response lands after the user starts typing, it must be ignored.
    const user = userEvent.setup();
    const resolvers = [];
    supabaseMock.setHandler(
      () => new Promise((resolve) => resolvers.push(resolve)),
    );
    supabaseMock.setUser(TEST_USER);
    render(
      <StrictMode>
        <MemoryRouter initialEntries={["/edit/7"]}>
          <AuthProvider>
            <Routes>
              <Route path="/edit/:id" element={<EditPost />} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      </StrictMode>,
    );
    await waitFor(() => expect(resolvers).toHaveLength(2));

    resolvers[1](ok(post));
    const title = await screen.findByDisplayValue("Ramen Danbo");
    await user.clear(title);
    await user.type(title, "Typed by user");

    resolvers[0](ok(post));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByLabelText("Title")).toHaveValue("Typed by user");
  });

  describe("saving", () => {
    it("keeps the title required", async () => {
      setup();
      await screen.findByDisplayValue("Ramen Danbo");

      expect(screen.getByLabelText("Title")).toBeRequired();
    });

    it("saves the edits, returns to the post, and confirms", async () => {
      const user = userEvent.setup();
      setup();

      await changeTitle(user, "Ramen Danbo Capitol Hill");
      await user.clear(screen.getByLabelText("Content"));
      await user.type(screen.getByLabelText("Content"), "Still great");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));

      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent("/post/7"),
      );
      const [update] = supabaseMock.callsFor("posts", "update");
      expect(opArgs(update, "update")).toEqual([
        {
          title: "Ramen Danbo Capitol Hill",
          description: "Still great",
          imageurl: "https://example.com/ramen.jpg",
          tags: ["restaurants"],
        },
      ]);
      expect(opArgs(update, "eq")).toEqual(["id", "7"]);
      expect(screen.getByRole("status")).toHaveTextContent("Changes saved.");
    });

    it("disables the button while saving", async () => {
      const user = userEvent.setup();
      let finish;
      setup({ onUpdate: () => new Promise((resolve) => (finish = resolve)) });

      await changeTitle(user, "New title");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));

      expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
      finish(ok([post]));
      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent("/post/7"),
      );
    });

    it("shows an error, keeps the edits, and stays on the page if saving fails", async () => {
      const user = userEvent.setup();
      setup({ onUpdate: () => fail() });

      await changeTitle(user, "Unsaved title");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));

      expect(
        await screen.findByText("Something went wrong saving your changes. Try again."),
      ).toBeInTheDocument();
      expect(screen.getByTestId("location")).toHaveTextContent("/edit/7");
      expect(screen.getByLabelText("Title")).toHaveValue("Unsaved title");
      expect(screen.getByRole("button", { name: "Save Changes" })).toBeEnabled();
    });

    it("treats an update that changed no rows as a failure", async () => {
      const user = userEvent.setup();
      setup({ onUpdate: () => ok([]) });

      await changeTitle(user, "Blocked title");
      await user.click(screen.getByRole("button", { name: "Save Changes" }));

      expect(
        await screen.findByText("Something went wrong saving your changes. Try again."),
      ).toBeInTheDocument();
      expect(screen.getByTestId("location")).toHaveTextContent("/edit/7");
    });
  });

  describe("ownership", () => {
    it("won't show the form to someone who isn't the author", async () => {
      setup({ user: { id: "someone-else", email: "other@example.com" } });

      expect(
        await screen.findByText("You can only edit posts you created."),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Back to the post" }),
      ).toHaveAttribute("href", "/post/7");
    });

    it("won't show the form for posts with no author", async () => {
      setup({ onFetch: () => ok({ ...post, user_id: null }) });

      expect(
        await screen.findByText("You can only edit posts you created."),
      ).toBeInTheDocument();
    });
  });

  describe("tags", () => {
    it("starts with the post's current tags checked", async () => {
      setup();
      await screen.findByDisplayValue("Ramen Danbo");

      expect(screen.getByRole("checkbox", { name: "Restaurants" })).toBeChecked();
      expect(screen.getByRole("checkbox", { name: "Parks" })).not.toBeChecked();
    });

    it("treats a post with no tags as an empty list", async () => {
      setup({ onFetch: () => ok({ ...post, tags: null }) });
      await screen.findByDisplayValue("Ramen Danbo");

      expect(screen.getByRole("checkbox", { name: "Restaurants" })).not.toBeChecked();
    });

    it("saves changed tags", async () => {
      const user = userEvent.setup();
      setup();
      await screen.findByDisplayValue("Ramen Danbo");

      await user.click(screen.getByRole("checkbox", { name: "Restaurants" }));
      await user.click(screen.getByRole("checkbox", { name: "Fast food" }));
      await user.click(screen.getByRole("button", { name: "Save Changes" }));

      await waitFor(() =>
        expect(supabaseMock.callsFor("posts", "update")).toHaveLength(1),
      );
      const [update] = supabaseMock.callsFor("posts", "update");
      expect(opArgs(update, "update")[0].tags).toEqual(["fast-food"]);
    });
  });
});
