import { NavLink, useNavigate } from "react-router";
import { supabase } from "../client";
import { useAuth } from "../auth/AuthContext";
import { useNotice } from "../notice/NoticeContext";

const Header = ({ search, onSearchChange }) => {
  const { user, loading } = useAuth();
  const { showNotice } = useNotice();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    // "local" only signs out this browser. The default ("global") would also
    // sign the user out on every other device they use.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      showNotice("Couldn't sign out. Try again.", "error");
      return;
    }
    showNotice("Signed out.");
    navigate("/");
  };

  return (
    <header className="header">
      <NavLink to="/" className="link">
        <h1 className="title">Seattle Spots!</h1>
      </NavLink>

      <form className="search" onSubmit={(e) => e.preventDefault()}>
        <input
          className="search input"
          placeholder="Search"
          aria-label="Search posts"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        ></input>
      </form>

      <nav className="navigation">
        <NavLink to="/" className="link">
          <p className="homeNav">Home</p>
        </NavLink>
        <NavLink to="/create-post" className="link">
          <p className="createNav">Create New Post</p>
        </NavLink>
        {!loading && !user && (
          <NavLink to="/sign-in" className="link">
            <p className="createNav">Sign In</p>
          </NavLink>
        )}
        {!loading && user && (
          <div className="accountNav">
            <span className="accountEmail" title={user.email}>
              {user.email}
            </span>
            <button className="signOutButton" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;
