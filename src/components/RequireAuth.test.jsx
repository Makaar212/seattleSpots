import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { AuthContext } from "../auth/AuthContext";
import RequireAuth from "./RequireAuth";

vi.mock("../client", () => import("../test/supabaseMock"));

const SignInSpy = () => {
  const location = useLocation();
  return <p>sign in page, from {location.state?.from}</p>;
};

const renderAt = (auth) =>
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={["/create-post"]}>
        <Routes>
          <Route
            path="/create-post"
            element={
              <RequireAuth>
                <p>secret form</p>
              </RequireAuth>
            }
          />
          <Route path="/sign-in" element={<SignInSpy />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );

describe("RequireAuth", () => {
  it("shows the page to signed-in users", () => {
    renderAt({ user: { id: "u1" }, loading: false });

    expect(screen.getByText("secret form")).toBeInTheDocument();
  });

  it("redirects signed-out users to sign in and remembers where they were", () => {
    renderAt({ user: null, loading: false });

    expect(screen.queryByText("secret form")).not.toBeInTheDocument();
    expect(
      screen.getByText("sign in page, from /create-post"),
    ).toBeInTheDocument();
  });

  it("waits while the saved session is still being checked", () => {
    renderAt({ user: null, loading: true });

    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByText(/sign in page/)).not.toBeInTheDocument();
    expect(screen.queryByText("secret form")).not.toBeInTheDocument();
  });
});
