import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { supabase } from "../client";
import { useAuth } from "../auth/AuthContext";
import { useNotice } from "../notice/NoticeContext";

const MIN_PASSWORD_LENGTH = 6;

const SignIn = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { showNotice } = useNotice();
  const [mode, setMode] = useState("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [checkEmail, setCheckEmail] = useState(false);

  // Where to go after signing in, e.g. the create page that sent us here
  const from = location.state?.from ?? "/";

  if (user) {
    return <Navigate to={from} replace />;
  }

  const isSignUp = mode === "signUp";

  const switchMode = () => {
    setMode(isSignUp ? "signIn" : "signUp");
    setError("");
    setCheckEmail(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      setSubmitting(false);

      if (error) {
        setError(error.message);
        return;
      }

      // With email confirmation on, Supabase returns a user but no session yet
      if (!data.session) {
        setCheckEmail(true);
        return;
      }

      showNotice("Account created. You're signed in!");
      navigate(from, { replace: true });
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);

    if (error) {
      setError(
        error.message === "Invalid login credentials"
          ? "Wrong email or password."
          : error.message,
      );
      return;
    }

    showNotice("Signed in.");
    navigate(from, { replace: true });
  };

  if (checkEmail) {
    return (
      <div className="createPostContainer authContainer" role="status">
        <h2 className="authTitle">Check your email</h2>
        <p>
          We sent a confirmation link to <strong>{email}</strong>. Click it to
          finish creating your account, then sign in.
        </p>
        <button className="authSwitch" onClick={switchMode}>
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div className="createPostContainer authContainer">
      <h2 className="authTitle">{isSignUp ? "Create an account" : "Sign in"}</h2>

      <form className="createPostForm" onSubmit={handleSubmit}>
        <label htmlFor="email" className="createLabel">
          Email
        </label>
        <input
          id="email"
          className="createTitle"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="password" className="createLabel">
          Password
        </label>
        <input
          id="password"
          className="createTitle"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          minLength={isSignUp ? MIN_PASSWORD_LENGTH : undefined}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <p className="createError" role="alert">
            {error}
          </p>
        )}
        <button className="submitPost" disabled={submitting}>
          {submitting
            ? "Please wait..."
            : isSignUp
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <button className="authSwitch" onClick={switchMode}>
        {isSignUp
          ? "Already have an account? Sign in"
          : "New here? Create an account"}
      </button>
    </div>
  );
};

export default SignIn;
