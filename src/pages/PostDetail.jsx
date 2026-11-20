import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { supabase } from "../client";
import { useNotice } from "../notice/NoticeContext";
import { useAuth } from "../auth/AuthContext";
import timeAgo from "../utils/timeAgo";

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showNotice } = useNotice();
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [comments, setComments] = useState([]);
  const [commentsError, setCommentsError] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    // Ignore responses from an older request so they can't overwrite newer state
    let ignore = false;

    const fetchPost = async () => {
      const { data, error } = await supabase
        .from("posts")
        .select()
        .eq("id", id)
        .maybeSingle();
      if (ignore) return;
      setLoadError(Boolean(error));
      setPost(error ? null : data);
      setLoading(false);
    };

    fetchPost();
    return () => {
      ignore = true;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    let ignore = false;

    const fetchComments = async () => {
      const { data, error } = await supabase
        .from("comments")
        .select()
        .eq("post_id", id)
        .order("created_at", { ascending: true });
      if (ignore) return;
      setCommentsError(Boolean(error));
      setComments(error ? [] : (data ?? []));
    };

    fetchComments();
    return () => {
      ignore = true;
    };
  }, [id, reloadKey]);

  const retry = () => {
    setLoading(true);
    setLoadError(false);
    setReloadKey((key) => key + 1);
  };

  const handleUpvote = async () => {
    if (!user) {
      navigate("/sign-in", { state: { from: `/post/${id}` } });
      return;
    }

    setPost((current) => ({ ...current, upvotes: (current.upvotes ?? 0) + 1 }));

    // upvote_post can only add 1 and returns the new total (null if the post is gone)
    const { data, error } = await supabase.rpc("upvote_post", {
      target_post_id: Number(id),
    });

    if (error || data === null || data === undefined) {
      setPost((current) => ({ ...current, upvotes: (current.upvotes ?? 1) - 1 }));
      showNotice("Couldn't save your upvote. Try again.", "error");
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();

    if (!commentText.trim()) {
      return;
    }

    setPostingComment(true);
    const { data, error } = await supabase
      .from("comments")
      .insert({ post_id: id, text: commentText })
      .select()
      .single();
    setPostingComment(false);

    if (error || !data) {
      showNotice("Couldn't post your comment. Try again.", "error");
      return;
    }

    setComments((current) => [...current, data]);
    setCommentText("");
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this post?")) {
      return;
    }

    setDeleting(true);
    const { data, error } = await supabase
      .from("posts")
      .delete()
      .eq("id", id)
      .select();

    if (error || !data?.length) {
      setDeleting(false);
      showNotice("Couldn't delete this post. Try again.", "error");
      return;
    }

    showNotice("Post deleted.");
    navigate("/");
  };

  if (loading) {
    return <p className="feedMessage">Loading post...</p>;
  }

  if (loadError) {
    return (
      <div className="feedMessage" role="alert">
        <p>Couldn't load this post. Check your connection and try again.</p>
        <button className="retryButton" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="feedMessage">
        <p>This post doesn't exist or was deleted.</p>
        <Link to="/">Back to home</Link>
      </div>
    );
  }

  const isAuthor = Boolean(user && post.user_id && user.id === post.user_id);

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

      {isAuthor && (
        <div className="postActions">
          <Link to={`/edit/${post.id}`} className="editLink">
            Edit
          </Link>
          <button
            className="deleteButton"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      )}

      <section className="commentsSection">
        <h3 className="commentsHeading">Comments</h3>
        {commentsError && (
          <p className="noComments" role="alert">
            Couldn't load comments.
          </p>
        )}
        {!commentsError && comments.length === 0 && (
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

        {!user && (
          <p className="signInPrompt">
            <Link to="/sign-in" state={{ from: `/post/${id}` }}>
              Sign in
            </Link>{" "}
            to leave a comment.
          </p>
        )}
        {user && (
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
            <button className="commentSubmit" disabled={postingComment}>
              {postingComment ? "Posting..." : "Post"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
};

export default PostDetail;
