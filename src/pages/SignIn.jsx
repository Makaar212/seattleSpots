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
      <div className="formCard" role="status">
        <h1 className="formTitle">Check your email</h1>
        <p>
          We sent a confirmation link to <strong>{email}</strong>. Click it to
          finish creating your account, then sign in.
        </p>
        <button className="linkButton" onClick={switchMode}>
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div className="formCard">
      <h1 className="formTitle">{isSignUp ? "Create an account" : "Sign in"}</h1>

      <form className="formStack" onSubmit={handleSubmit}>
        <label htmlFor="email" className="fieldLabel">
          Email
        </label>
        <input
          id="email"
          className="textInput"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="password" className="fieldLabel">
          Password
        </label>
        <input
          id="password"
          className="textInput"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          minLength={isSignUp ? MIN_PASSWORD_LENGTH : undefined}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <p className="formError" role="alert">
            {error}
          </p>
        )}
        <button className="primaryButton submitButton" disabled={submitting}>
          {submitting
            ? "Please wait..."
            : isSignUp
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <button className="linkButton" onClick={switchMode}>
        {isSignUp
          ? "Already have an account? Sign in"
          : "New here? Create an account"}
      </button>
    </div>
  );
};

export default SignIn;
