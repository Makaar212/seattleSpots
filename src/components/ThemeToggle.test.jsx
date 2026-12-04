import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ThemeToggle from "./ThemeToggle";
import { getTheme, setTheme } from "../theme/theme";

const html = document.documentElement;

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    html.dataset.theme = "light";
  });

  afterEach(() => {
    delete html.dataset.theme;
    localStorage.clear();
  });

  it("offers dark mode when the page is light", () => {
    render(<ThemeToggle />);

    expect(
      screen.getByRole("button", { name: "Switch to dark mode" }),
    ).toBeInTheDocument();
  });

  it("switches to dark, remembers it, and then offers light", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button", { name: "Switch to dark mode" }));

    expect(html.dataset.theme).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(
      screen.getByRole("button", { name: "Switch to light mode" }),
    ).toBeInTheDocument();
  });

  it("switches back to light", async () => {
    html.dataset.theme = "dark";
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole("button", { name: "Switch to light mode" }));

    expect(html.dataset.theme).toBe("light");
    expect(localStorage.getItem("theme")).toBe("light");
  });
});

describe("theme helpers", () => {
  afterEach(() => {
    delete html.dataset.theme;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("reads anything other than dark as light", () => {
    html.dataset.theme = "something-else";
    expect(getTheme()).toBe("light");
    html.dataset.theme = "dark";
    expect(getTheme()).toBe("dark");
  });

  it("still applies the theme when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(() => setTheme("dark")).not.toThrow();
    expect(html.dataset.theme).toBe("dark");
  });
});
