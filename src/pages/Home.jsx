import { useEffect, useState } from "react";
import { Link } from "react-router";
import { supabase } from "../client";
import PostCard from "../components/PostCard";

const Home = ({ search }) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [sortBy, setSortBy] = useState("created_at");

  useEffect(() => {
    // Ignore responses from an older request (e.g. after switching sort quickly)
    let ignore = false;

    const fetchPosts = async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("*, comments(count)")
        .order(sortBy, { ascending: false, nullsFirst: false });
      if (ignore) return;
      setLoadError(Boolean(error));
      setPosts(error ? [] : (data ?? []));
      setLoading(false);
    };

    fetchPosts();
    return () => {
      ignore = true;
    };
  }, [sortBy, reloadKey]);

  const retry = () => {
    setLoading(true);
    setLoadError(false);
    setReloadKey((key) => key + 1);
  };

  const filteredPosts = posts.filter((post) =>
    post.title.toLowerCase().includes(search.toLowerCase()),
  );

  const sortButton = (value, label) => (
    <button
      type="button"
      className={`segment ${sortBy === value ? "active" : ""}`}
      aria-pressed={sortBy === value}
      onClick={() => setSortBy(value)}
    >
      {label}
    </button>
  );

  return (
    <div className="pageLayout">
      <main className="feed">
        <div className="feedHeader">
          <div>
            <h1 className="pageTitle">Where Seattle is going</h1>
            <p className="pageSubtitle">
              Spots locals actually recommend, voted up by the city.
            </p>
          </div>
          <div className="segmented" role="group" aria-label="Sort posts">
            {sortButton("created_at", "Newest")}
            {sortButton("upvotes", "Most Popular")}
          </div>
        </div>

        {loading && <p className="feedMessage">Loading posts...</p>}
        {!loading && loadError && (
          <div className="feedMessage" role="alert">
            <p>Couldn't load posts. Check your connection and try again.</p>
            <button className="secondaryButton" onClick={retry}>
              Try again
            </button>
          </div>
        )}
        {!loading && !loadError && posts.length === 0 && (
          <div className="feedMessage">
            <p>No posts yet. Be the first to share a spot!</p>
            <Link to="/create-post" className="primaryButton">
              Share a spot
            </Link>
          </div>
        )}
        {!loading && posts.length > 0 && filteredPosts.length === 0 && (
          <p className="feedMessage">No posts match "{search}".</p>
        )}
        {filteredPosts.length > 0 && (
          <ol className="postList" aria-label="Posts">
            {filteredPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </ol>
        )}
      </main>

      <aside className="sidebar">
        <section className="ctaPanel">
          <h2>Know a good spot?</h2>
          <p>Share the places you'd send a friend. The best ones rise to the top.</p>
          <Link to="/create-post" className="ctaButton">
            Share a spot
          </Link>
        </section>
        <section className="sidePanel">
          <h2 className="sideHeading">How it works</h2>
          <ol className="howList">
            <li>Post a place with a photo and the one tip that matters.</li>
            <li>Upvote the spots you'd actually go back to.</li>
            <li>Ask questions in the comments before you go.</li>
          </ol>
        </section>
      </aside>
    </div>
  );
};

export default Home;
