import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithRouter } from "../test/renderWithRouter";
import { hasOp, opArgs, supabaseMock } from "../test/supabaseMock";
import EditPost from "./EditPost";

vi.mock("../client", () => import("../test/supabaseMock"));

const post = {
  id: 7,
  title: "Ramen Danbo",
  description: "Rich tonkotsu",
  imageurl: "https://example.com/ramen.jpg",
  upvotes: 3,
  created_at: new Date().toISOString(),
};

const setup = (row = post) => {
  supabaseMock.setHandler((table, ops) =>
    hasOp(ops, "select") ? { data: row, error: null } : { data: null, error: null },
  );
  return renderWithRouter(<EditPost />, { route: "/edit/7", path: "/edit/:id" });
};

describe("EditPost", () => {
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
    setup({ ...post, description: null, imageurl: null });

    expect(await screen.findByDisplayValue("Ramen Danbo")).toBeInTheDocument();
    expect(screen.getByLabelText("Content")).toHaveValue("");
    expect(screen.getByLabelText("Image Url")).toHaveValue("");
  });

  it("keeps the title required", async () => {
    setup();
    await screen.findByDisplayValue("Ramen Danbo");

    expect(screen.getByLabelText("Title")).toBeRequired();
  });

  it("saves the edits and returns to the post", async () => {
    const user = userEvent.setup();
    setup();
    const title = await screen.findByDisplayValue("Ramen Danbo");

    await user.clear(title);
    await user.type(title, "Ramen Danbo Capitol Hill");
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
      },
    ]);
    expect(opArgs(update, "eq")).toEqual(["id", "7"]);
  });
});
