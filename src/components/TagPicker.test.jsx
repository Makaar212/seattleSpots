import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import TagPicker from "./TagPicker";
import { findTag, MAX_TAGS, TAGS, tagsFor } from "../tags";

const Harness = ({ initial = [], onChange = () => {} }) => {
  const [value, setValue] = useState(initial);
  return (
    <TagPicker
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
};

const box = (name) => screen.getByRole("checkbox", { name });

describe("TagPicker", () => {
  it("is a labeled group that says how many tags you can pick", () => {
    render(<Harness />);

    expect(
      screen.getByRole("group", { name: `Tags (pick up to ${MAX_TAGS})` }),
    ).toBeInTheDocument();
  });

  it("checks and unchecks tags", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.click(box("Coffee"));
    expect(box("Coffee")).toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith(["coffee"]);

    await user.click(box("Coffee"));
    expect(box("Coffee")).not.toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("stops at 3 tags and frees up again when one is removed", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(box("Parks"));
    await user.click(box("Walks"));
    await user.click(box("Views"));

    expect(box("Coffee")).toBeDisabled();
    expect(box("Parks")).toBeEnabled(); // checked ones can still be removed

    await user.click(box("Walks"));
    expect(box("Coffee")).toBeEnabled();
  });

  it("can be used with the keyboard", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();
    expect(box("Restaurants")).toHaveFocus();
    await user.keyboard(" ");
    expect(box("Restaurants")).toBeChecked();
  });
});

describe("tag list", () => {
  it("has 10 tags with unique slugs", () => {
    expect(TAGS).toHaveLength(10);
    expect(new Set(TAGS.map((t) => t.slug)).size).toBe(10);
  });

  it("matches the slugs the database accepts", () => {
    // Keep in sync with supabase/migrations/0004_post_tags.sql
    expect(TAGS.map((t) => t.slug)).toEqual([
      "restaurants",
      "fast-food",
      "coffee",
      "bars",
      "activities",
      "parks",
      "walks",
      "run-bike",
      "views",
      "arts",
    ]);
  });

  it("finds tags by slug and ignores unknown ones", () => {
    expect(findTag("parks").label).toBe("Parks");
    expect(findTag("nope")).toBeNull();
    expect(findTag(null)).toBeNull();
    expect(tagsFor(["views", "nope", "coffee"]).map((t) => t.slug)).toEqual([
      "coffee",
      "views",
    ]);
    expect(tagsFor(null)).toEqual([]);
  });
});
