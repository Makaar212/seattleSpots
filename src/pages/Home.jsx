import { useEffect, useState } from "react";
import { supabase } from "../client";

const Home = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      const { data } = await supabase
        .from("posts")
        .select()
        .order("created_at", { ascending: false });
      setPosts(data ?? []);
      setLoading(false);
    };

    fetchPosts();
  }, []);

  return (
    <div className="mainContainer">
      <div className="filters">
        <p>
          <strong>Order By: </strong>
        </p>
        <button className="filterButtons">Newest</button>
        <button className="filterButtons">Most Popular</button>
      </div>

      <div className="postContainer">
        {loading && <p className="feedMessage">Loading posts...</p>}
      </div>
    </div>
  );
};

export default Home;
