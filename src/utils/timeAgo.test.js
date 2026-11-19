import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import timeAgo from "./timeAgo";

const NOW = new Date("2026-06-15T12:00:00Z");
const ago = (ms) => new Date(NOW.getTime() - ms).toISOString();

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("timeAgo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("says just now for anything under a minute", () => {
    expect(timeAgo(ago(0))).toBe("just now");
    expect(timeAgo(ago(59 * SECOND))).toBe("just now");
  });

  it("uses singular units for exactly one", () => {
    expect(timeAgo(ago(MINUTE))).toBe("1 minute ago");
    expect(timeAgo(ago(HOUR))).toBe("1 hour ago");
    expect(timeAgo(ago(DAY))).toBe("1 day ago");
  });

  it("uses plural units for more than one", () => {
    expect(timeAgo(ago(5 * MINUTE))).toBe("5 minutes ago");
    expect(timeAgo(ago(3 * HOUR))).toBe("3 hours ago");
    expect(timeAgo(ago(6 * DAY))).toBe("6 days ago");
  });

  it("rounds down to the largest whole unit", () => {
    expect(timeAgo(ago(90 * MINUTE))).toBe("1 hour ago");
    expect(timeAgo(ago(59 * MINUTE + 59 * SECOND))).toBe("59 minutes ago");
  });

  it("handles months and years", () => {
    expect(timeAgo(ago(45 * DAY))).toBe("1 month ago");
    expect(timeAgo(ago(400 * DAY))).toBe("1 year ago");
    expect(timeAgo(ago(800 * DAY))).toBe("2 years ago");
  });

  it("accepts the timestamp format Supabase returns", () => {
    expect(timeAgo("2026-06-15T08:59:59.119986+00:00")).toBe("3 hours ago");
  });
});
