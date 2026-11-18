import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { supabase } from "../client";
import timeAgo from "../utils/timeAgo";

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");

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

  useEffect(() => {
    const fetchComments = async () => {
      const { data } = await supabase
        .from("comments")
        .select()
        .eq("post_id", id)
        .order("created_at", { ascending: true });
      setComments(data ?? []);
    };

    fetchComments();
  }, [id]);

  const handleUpvote = async () => {
    const newUpvotes = (post.upvotes ?? 0) + 1;
    setPost({ ...post, upvotes: newUpvotes });

    await supabase.from("posts").update({ upvotes: newUpvotes }).eq("id", id);
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();

    if (!commentText.trim()) {
      return;
    }

    const { data } = await supabase
      .from("comments")
      .insert({ post_id: id, text: commentText })
      .select()
      .single();

    if (data) {
      setComments([...comments, data]);
      setCommentText("");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this post?")) {
      return;
    }

    await supabase.from("posts").delete().eq("id", id);
    navigate("/");
  };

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
      <p className="detailTime">Posted {timeAgo(post.created_at)}</p>
      <h2 className="detailTitle">{post.title}</h2>
      {post.description && (
        <p className="detailDescription">{post.description}</p>
      )}
      {post.imageurl && (
        <img className="detailImage" src={post.imageurl} alt={post.title} />
      )}
      <div className="upvoteRow">
        <button className="upvoteButton" onClick={handleUpvote}>▲ Upvote</button>
        <p className="detailUpvotes">{post.upvotes ?? 0} upvotes</p>
      </div>

      <div className="postActions">
        <Link to={`/edit/${post.id}`} className="editLink">
          Edit
        </Link>
        <button className="deleteButton" onClick={handleDelete}>
          Delete
        </button>
      </div>

      <section className="commentsSection">
        <h3 className="commentsHeading">Comments</h3>
        {comments.length === 0 && (
          <p className="noComments">No comments yet.</p>
        )}
        <ul className="commentList">
          {comments.map((comment) => (
            <li key={comment.id} className="comment">
              <p className="commentText">{comment.text}</p>
              <p className="commentTime">{timeAgo(comment.created_at)}</p>
            </li>
          ))}
        </ul>

        <form className="commentForm" onSubmit={handleCommentSubmit}>
          <label htmlFor="comment" className="visuallyHidden">
            Leave a comment
          </label>
          <input
            id="comment"
            className="commentInput"
            type="text"
            placeholder="Leave a comment..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
          />
          <button className="commentSubmit">Post</button>
        </form>
      </section>
    </div>
  );
};

export default PostDetail;
