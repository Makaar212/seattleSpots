import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NoticeProvider, { NOTICE_DURATION_MS } from "./NoticeProvider";
import { useNotice } from "../notice/NoticeContext";

const Trigger = ({ message, type }) => {
  const { showNotice } = useNotice();
  return <button onClick={() => showNotice(message, type)}>show</button>;
};

const renderWith = (props) =>
  render(
    <NoticeProvider>
      <Trigger {...props} />
    </NoticeProvider>,
  );

describe("NoticeProvider", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows success notices as a status message", async () => {
    const user = userEvent.setup();
    renderWith({ message: "Post created!" });

    await user.click(screen.getByRole("button", { name: "show" }));

    expect(screen.getByRole("status")).toHaveTextContent("Post created!");
    expect(screen.getByRole("status")).toHaveClass("notice", "success");
  });

  it("shows error notices as an alert", async () => {
    const user = userEvent.setup();
    renderWith({ message: "Something broke", type: "error" });

    await user.click(screen.getByRole("button", { name: "show" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Something broke");
    expect(screen.getByRole("alert")).toHaveClass("notice", "error");
  });

  it("stacks multiple notices", async () => {
    const user = userEvent.setup();
    renderWith({ message: "Hello" });

    await user.click(screen.getByRole("button", { name: "show" }));
    await user.click(screen.getByRole("button", { name: "show" }));

    expect(screen.getAllByRole("status")).toHaveLength(2);
  });

  it("can be dismissed", async () => {
    const user = userEvent.setup();
    renderWith({ message: "Bye" });

    await user.click(screen.getByRole("button", { name: "show" }));
    await user.click(screen.getByRole("button", { name: "Dismiss" }));

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("disappears on its own after a few seconds", () => {
    vi.useFakeTimers();
    renderWith({ message: "Temporary" });

    act(() => screen.getByRole("button", { name: "show" }).click());
    expect(screen.getByRole("status")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(NOTICE_DURATION_MS - 1));
    expect(screen.getByRole("status")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("does nothing when used outside the provider", async () => {
    const user = userEvent.setup();
    render(<Trigger message="nobody hears this" />);

    await user.click(screen.getByRole("button", { name: "show" }));

    expect(screen.queryByText("nobody hears this")).not.toBeInTheDocument();
  });
});
