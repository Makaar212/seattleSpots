import { useEffect, useState } from "react";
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
        .select()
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

  return (
    <div className="mainContainer">
      <div className="filters">
        <p>
          <strong>Order By: </strong>
        </p>
        <button
          className={`filterButtons ${sortBy === "created_at" ? "active" : ""}`}
          aria-pressed={sortBy === "created_at"}
          onClick={() => setSortBy("created_at")}
        >
          Newest
        </button>
        <button
          className={`filterButtons ${sortBy === "upvotes" ? "active" : ""}`}
          aria-pressed={sortBy === "upvotes"}
          onClick={() => setSortBy("upvotes")}
        >
          Most Popular
        </button>
      </div>

      <div className="postContainer">
        {loading && <p className="feedMessage">Loading posts...</p>}
        {!loading && loadError && (
          <div className="feedMessage" role="alert">
            <p>Couldn't load posts. Check your connection and try again.</p>
            <button className="retryButton" onClick={retry}>
              Try again
            </button>
          </div>
        )}
        {!loading && !loadError && posts.length === 0 && (
          <p className="feedMessage">No posts yet. Be the first to share a spot!</p>
        )}
        {!loading && posts.length > 0 && filteredPosts.length === 0 && (
          <p className="feedMessage">No posts match "{search}".</p>
        )}
        {filteredPosts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </div>
  );
};

export default Home;
