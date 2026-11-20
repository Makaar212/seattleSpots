import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { supabaseMock, TEST_USER } from "../test/supabaseMock";
import { renderWithRouter } from "../test/renderWithRouter";
import NoticeProvider from "../components/NoticeProvider";
import AuthProvider from "../components/AuthProvider";
import SignIn from "./SignIn";

vi.mock("../client", () => import("../test/supabaseMock"));

const renderSignIn = (options = {}) =>
  renderWithRouter(<SignIn />, {
    route: "/sign-in",
    path: "/sign-in",
    user: null,
    ...options,
  });

const fillForm = async (user, email = TEST_USER.email, password = "secret123") => {
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
};

// Makes signInWithPassword behave like Supabase: report the new session, then resolve
const signInSucceeds = () =>
  supabaseMock.auth.signInWithPassword.mockImplementationOnce(async () => {
    supabaseMock.emitAuth("SIGNED_IN", TEST_USER);
    return { data: { session: { user: TEST_USER }, user: TEST_USER }, error: null };
  });

describe("SignIn", () => {
  describe("signing in", () => {
    it("has labeled, required email and password fields", () => {
      renderSignIn();

      expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
      expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
      expect(screen.getByLabelText("Email")).toBeRequired();
      expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
      expect(screen.getByLabelText("Password")).toBeRequired();
    });

    it("signs in with email and password and goes home", async () => {
      const user = userEvent.setup();
      signInSucceeds();
      renderSignIn();

      await fillForm(user);
      await user.click(screen.getByRole("button", { name: "Sign in" }));

      expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalledWith({
        email: TEST_USER.email,
        password: "secret123",
      });
      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/),
      );
      expect(screen.getByRole("status")).toHaveTextContent("Signed in.");
    });

    it("shows a friendly message for a wrong email or password", async () => {
      const user = userEvent.setup();
      supabaseMock.auth.signInWithPassword.mockResolvedValueOnce({
        data: { session: null, user: null },
        error: { message: "Invalid login credentials" },
      });
      renderSignIn();

      await fillForm(user, TEST_USER.email, "wrongpass");
      await user.click(screen.getByRole("button", { name: "Sign in" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Wrong email or password.",
      );
      expect(screen.getByTestId("location")).toHaveTextContent("/sign-in");
      expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
    });

    it("shows other errors from Supabase as-is", async () => {
      const user = userEvent.setup();
      supabaseMock.auth.signInWithPassword.mockResolvedValueOnce({
        data: { session: null, user: null },
        error: { message: "Email not confirmed" },
      });
      renderSignIn();

      await fillForm(user);
      await user.click(screen.getByRole("button", { name: "Sign in" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Email not confirmed",
      );
    });

    it("disables the button while signing in", async () => {
      const user = userEvent.setup();
      let finish;
      supabaseMock.auth.signInWithPassword.mockImplementationOnce(
        () => new Promise((resolve) => (finish = resolve)),
      );
      renderSignIn();

      await fillForm(user);
      await user.click(screen.getByRole("button", { name: "Sign in" }));

      expect(screen.getByRole("button", { name: "Please wait..." })).toBeDisabled();
      finish({ data: {}, error: { message: "Invalid login credentials" } });
      expect(await screen.findByRole("alert")).toBeInTheDocument();
    });

    it("goes back to the page that sent the user here", async () => {
      const user = userEvent.setup();
      signInSucceeds();
      supabaseMock.setUser(null);
      const Where = () => <div data-testid="where">{useLocation().pathname}</div>;
      render(
        <MemoryRouter
          initialEntries={[{ pathname: "/sign-in", state: { from: "/post/7" } }]}
        >
          <NoticeProvider>
            <AuthProvider>
              <Routes>
                <Route path="/sign-in" element={<SignIn />} />
                <Route path="*" element={null} />
              </Routes>
              <Where />
            </AuthProvider>
          </NoticeProvider>
        </MemoryRouter>,
      );

      await fillForm(user);
      await user.click(screen.getByRole("button", { name: "Sign in" }));

      await waitFor(() =>
        expect(screen.getByTestId("where")).toHaveTextContent("/post/7"),
      );
    });

    it("redirects away if the user is already signed in", async () => {
      renderSignIn({ user: TEST_USER });

      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/),
      );
    });
  });

  describe("creating an account", () => {
    const switchToSignUp = async (user) =>
      user.click(screen.getByRole("button", { name: "New here? Create an account" }));

    it("switches to the create account form and back", async () => {
      const user = userEvent.setup();
      renderSignIn();

      await switchToSignUp(user);
      expect(
        screen.getByRole("heading", { name: "Create an account" }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Password")).toHaveAttribute("minLength", "6");

      await user.click(
        screen.getByRole("button", { name: "Already have an account? Sign in" }),
      );
      expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    });

    it("asks the user to confirm their email when Supabase requires it", async () => {
      const user = userEvent.setup();
      supabaseMock.auth.signUp.mockResolvedValueOnce({
        data: { user: { id: "new" }, session: null },
        error: null,
      });
      renderSignIn();

      await switchToSignUp(user);
      await fillForm(user, "new@example.com", "secret123");
      await user.click(screen.getByRole("button", { name: "Create account" }));

      expect(supabaseMock.auth.signUp).toHaveBeenCalledWith({
        email: "new@example.com",
        password: "secret123",
        options: { emailRedirectTo: window.location.origin },
      });
      expect(
        await screen.findByRole("heading", { name: "Check your email" }),
      ).toBeInTheDocument();
      expect(screen.getByText("new@example.com")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Back to sign in" }));
      expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    });

    it("signs the user straight in when no confirmation is needed", async () => {
      const user = userEvent.setup();
      supabaseMock.auth.signUp.mockImplementationOnce(async () => {
        supabaseMock.emitAuth("SIGNED_IN", TEST_USER);
        return { data: { user: TEST_USER, session: { user: TEST_USER } }, error: null };
      });
      renderSignIn();

      await switchToSignUp(user);
      await fillForm(user);
      await user.click(screen.getByRole("button", { name: "Create account" }));

      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/),
      );
      expect(screen.getByRole("status")).toHaveTextContent(
        "Account created. You're signed in!",
      );
    });

    it("shows sign-up errors", async () => {
      const user = userEvent.setup();
      supabaseMock.auth.signUp.mockResolvedValueOnce({
        data: { user: null, session: null },
        error: { message: "User already registered" },
      });
      renderSignIn();

      await switchToSignUp(user);
      await fillForm(user);
      await user.click(screen.getByRole("button", { name: "Create account" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "User already registered",
      );
    });
  });
});
