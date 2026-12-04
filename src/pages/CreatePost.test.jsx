import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithRouter } from "../test/renderWithRouter";
import { opArgs, supabaseMock } from "../test/supabaseMock";
import CreatePost from "./CreatePost";

vi.mock("../client", () => import("../test/supabaseMock"));

const renderCreate = () =>
  renderWithRouter(<CreatePost />, {
    route: "/create-post",
    path: "/create-post",
  });

describe("CreatePost", () => {
  it("has labeled title, content, and image url fields", () => {
    renderCreate();

    expect(screen.getByLabelText("Title")).toBeInTheDocument();
    expect(screen.getByLabelText("Content")).toBeInTheDocument();
    expect(screen.getByLabelText("Image Url")).toHaveAttribute("type", "url");
  });

  it("requires a title but not content or an image", () => {
    renderCreate();

    expect(screen.getByLabelText("Title")).toBeRequired();
    expect(screen.getByLabelText("Content")).not.toBeRequired();
    expect(screen.getByLabelText("Image Url")).not.toBeRequired();
  });

  it("does not submit without a title", async () => {
    const user = userEvent.setup();
    renderCreate();

    await user.click(screen.getByRole("button", { name: "Create Post" }));

    expect(supabaseMock.calls).toHaveLength(0);
  });

  it("inserts the text fields and tags, and goes home", async () => {
    const user = userEvent.setup();
    supabaseMock.setHandler(() => ({ data: null, error: null }));
    renderCreate();

    await user.type(screen.getByLabelText("Title"), "Gas Works Park");
    await user.type(screen.getByLabelText("Content"), "Best skyline view");
    await user.type(
      screen.getByLabelText("Image Url"),
      "https://example.com/gasworks.jpg",
    );
    await user.click(screen.getByRole("button", { name: "Create Post" }));

    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/),
    );
    const [insert] = supabaseMock.callsFor("posts", "insert");
    expect(opArgs(insert, "insert")).toEqual([
      {
        title: "Gas Works Park",
        description: "Best skyline view",
        imageurl: "https://example.com/gasworks.jpg",
        tags: [],
      },
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("Post created!");
  });

  it("works with only a title", async () => {
    const user = userEvent.setup();
    renderCreate();

    await user.type(screen.getByLabelText("Title"), "Kerry Park");
    await user.click(screen.getByRole("button", { name: "Create Post" }));

    await waitFor(() =>
      expect(supabaseMock.callsFor("posts", "insert")).toHaveLength(1),
    );
    const [insert] = supabaseMock.callsFor("posts", "insert");
    expect(opArgs(insert, "insert")[0]).toMatchObject({
      title: "Kerry Park",
      description: "",
      imageurl: "",
    });
  });

  it("disables the button while saving", async () => {
    const user = userEvent.setup();
    let finish;
    supabaseMock.setHandler(
      () => new Promise((resolve) => (finish = resolve)),
    );
    renderCreate();

    await user.type(screen.getByLabelText("Title"), "Kerry Park");
    await user.click(screen.getByRole("button", { name: "Create Post" }));

    const saving = await screen.findByRole("button", { name: "Saving..." });
    expect(saving).toBeDisabled();

    finish({ data: null, error: null });
    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/),
    );
  });

  it("shows an error, stays on the page, and re-enables the button if saving fails", async () => {
    const user = userEvent.setup();
    supabaseMock.setHandler(() => ({
      data: null,
      error: { message: "new row violates row-level security policy" },
    }));
    renderCreate();

    await user.type(screen.getByLabelText("Title"), "Kerry Park");
    await user.click(screen.getByRole("button", { name: "Create Post" }));

    expect(
      await screen.findByText("Something went wrong saving your post. Try again."),
    ).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/create-post");
    expect(screen.getByRole("button", { name: "Create Post" })).toBeEnabled();
    expect(screen.getByLabelText("Title")).toHaveValue("Kerry Park");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  describe("tags", () => {
    it("offers every tag as a checkbox", () => {
      renderCreate();

      const group = screen.getByRole("group", { name: /Tags/ });
      expect(within(group).getAllByRole("checkbox")).toHaveLength(10);
      expect(screen.getByRole("checkbox", { name: "Parks" })).not.toBeChecked();
    });

    it("saves the chosen tags with the post", async () => {
      const user = userEvent.setup();
      renderCreate();

      await user.type(screen.getByLabelText("Title"), "Discovery Park");
      await user.click(screen.getByRole("checkbox", { name: "Parks" }));
      await user.click(screen.getByRole("checkbox", { name: "Walks" }));
      await user.click(screen.getByRole("button", { name: "Create Post" }));

      await waitFor(() =>
        expect(supabaseMock.callsFor("posts", "insert")).toHaveLength(1),
      );
      const [insert] = supabaseMock.callsFor("posts", "insert");
      expect(opArgs(insert, "insert")[0].tags).toEqual(["parks", "walks"]);
    });

    it("unchecking a tag removes it", async () => {
      const user = userEvent.setup();
      renderCreate();

      await user.type(screen.getByLabelText("Title"), "Kerry Park");
      await user.click(screen.getByRole("checkbox", { name: "Parks" }));
      await user.click(screen.getByRole("checkbox", { name: "Views" }));
      await user.click(screen.getByRole("checkbox", { name: "Parks" }));
      await user.click(screen.getByRole("button", { name: "Create Post" }));

      await waitFor(() =>
        expect(supabaseMock.callsFor("posts", "insert")).toHaveLength(1),
      );
      const [insert] = supabaseMock.callsFor("posts", "insert");
      expect(opArgs(insert, "insert")[0].tags).toEqual(["views"]);
    });
  });
});
