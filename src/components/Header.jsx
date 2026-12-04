import { Link, NavLink, useNavigate } from "react-router";
import { Plus, Search } from "lucide-react";
import { supabase } from "../client";
import { useAuth } from "../auth/AuthContext";
import { useNotice } from "../notice/NoticeContext";
import BrandMark from "./BrandMark";
import ThemeToggle from "./ThemeToggle";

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
    <header className="siteHeader">
      <div className="headerInner">
        <Link to="/" className="brand">
          <BrandMark />
          <span className="brandName">Seattle Spots</span>
        </Link>

        <form
          className="headerSearch"
          role="search"
          onSubmit={(e) => e.preventDefault()}
        >
          <Search size={18} aria-hidden="true" className="headerSearchIcon" />
          <input
            className="headerSearchInput"
            type="search"
            placeholder="Search spots…"
            aria-label="Search posts"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </form>

        <nav className="headerNav" aria-label="Main">
          <ThemeToggle />
          {!loading && !user && (
            <NavLink to="/sign-in" className="navLink">
              Sign in
            </NavLink>
          )}
          {!loading && user && (
            <>
              <span className="accountEmail" title={user.email}>
                {user.email}
              </span>
              <button
                type="button"
                className="navLink"
                onClick={handleSignOut}
              >
                Sign out
              </button>
            </>
          )}
          <NavLink to="/create-post" className="primaryButton">
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
            Share a spot
          </NavLink>
        </nav>
      </div>
    </header>
  );
};

export default Header;
