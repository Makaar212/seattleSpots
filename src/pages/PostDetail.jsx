import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { supabase } from "../client";

const PostDetail = () => {
  const { id } = useParams();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPost = async () => {
      const { data } = await supabase
        .from("posts")
        .select()
        .eq("id", id)
        .maybeSingle();
      setPost(data);
      setLoading(false);
    };

    fetchPost();
  }, [id]);

  if (loading) {
    return <p className="feedMessage">Loading post...</p>;
  }

  if (!post) {
    return (
      <div className="feedMessage">
        <p>This post doesn't exist or was deleted.</p>
        <Link to="/">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="postDetail">
      <h2 className="detailTitle">{post.title}</h2>
    </div>
  );
};

export default PostDetail;
