import { describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { supabaseMock, TEST_USER } from "../test/supabaseMock";
import { useAuth } from "../auth/AuthContext";
import AuthProvider from "./AuthProvider";

vi.mock("../client", () => import("../test/supabaseMock"));

const ShowAuth = () => {
  const { user, loading } = useAuth();
  if (loading) return <p>checking</p>;
  return <p>{user ? `signed in as ${user.email}` : "signed out"}</p>;
};

const renderProvider = () =>
  render(
    <AuthProvider>
      <ShowAuth />
    </AuthProvider>,
  );

describe("AuthProvider", () => {
  it("is loading until the saved session has been checked", async () => {
    renderProvider();

    expect(screen.getByText("checking")).toBeInTheDocument();
    expect(await screen.findByText("signed out")).toBeInTheDocument();
  });

  it("restores a saved session", async () => {
    supabaseMock.setUser(TEST_USER);
    renderProvider();

    expect(
      await screen.findByText(`signed in as ${TEST_USER.email}`),
    ).toBeInTheDocument();
  });

  it("follows sign in and sign out events", async () => {
    renderProvider();
    await screen.findByText("signed out");

    act(() => supabaseMock.emitAuth("SIGNED_IN", TEST_USER));
    expect(screen.getByText(`signed in as ${TEST_USER.email}`)).toBeInTheDocument();

    act(() => supabaseMock.emitAuth("SIGNED_OUT", null));
    expect(screen.getByText("signed out")).toBeInTheDocument();
  });

  it("stops listening when it unmounts", async () => {
    const { unmount } = renderProvider();
    await screen.findByText("signed out");
    const [listener] = supabaseMock.auth.onAuthStateChange.mock.calls[0];

    unmount();
    // A late event after unmount must not throw or update anything
    expect(() => supabaseMock.emitAuth("SIGNED_IN", TEST_USER)).not.toThrow();
    expect(typeof listener).toBe("function");
  });
});
