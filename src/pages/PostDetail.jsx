import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { supabase } from "../client";
import { useNotice } from "../notice/NoticeContext";
import { useAuth } from "../auth/AuthContext";
import timeAgo from "../utils/timeAgo";
import { ArrowBigUp, ArrowLeft } from "lucide-react";
import TagList from "../components/TagList";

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
  const [voted, setVoted] = useState(false);
  const [voting, setVoting] = useState(false);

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

  // Whether the signed-in user has upvoted this post. Only their own votes are
  // readable (RLS), so this finds at most one row.
  useEffect(() => {
    if (!user) return;
    let ignore = false;

    const fetchVote = async () => {
      const { data, error } = await supabase
        .from("votes")
        .select("post_id")
        .eq("post_id", id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (ignore || error) return;
      setVoted(Boolean(data));
    };

    fetchVote();
    return () => {
      ignore = true;
    };
  }, [id, user, reloadKey]);

  const hasVoted = Boolean(user) && voted;

  const handleVote = async () => {
    if (!user) {
      navigate("/sign-in", { state: { from: `/post/${id}` } });
      return;
    }

    const previousUpvotes = post.upvotes ?? 0;
    const wasVoted = hasVoted;

    // Show the change right away, then replace it with what the database says
    setVoting(true);
    setVoted(!wasVoted);
    setPost((current) => ({
      ...current,
      upvotes: Math.max(previousUpvotes + (wasVoted ? -1 : 1), 0),
    }));

    // toggle_vote returns [{ voted, upvotes }], or [] if the post is gone
    const { data, error } = await supabase.rpc("toggle_vote", {
      target_post_id: Number(id),
    });
    setVoting(false);

    const result = data?.[0];
    if (error || !result) {
      setVoted(wasVoted);
      setPost((current) => ({ ...current, upvotes: previousUpvotes }));
      showNotice(
        wasVoted
          ? "Couldn't remove your upvote. Try again."
          : "Couldn't save your upvote. Try again.",
        "error",
      );
      return;
    }

    setVoted(result.voted);
    setPost((current) => ({ ...current, upvotes: result.upvotes }));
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
        <button className="secondaryButton" onClick={retry}>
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
    <article className="postPage">
      <Link to="/" className="backLink">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to the feed
      </Link>

      <div className="detailMeta">
        <p className="detailTime">Posted {timeAgo(post.created_at)}</p>
        <TagList tags={post.tags} linked />
      </div>
      <h1 className="detailTitle">{post.title}</h1>
      {post.imageurl && (
        <img className="detailImage" src={post.imageurl} alt={post.title} />
      )}
      {post.description && (
        <p className="detailDescription">{post.description}</p>
      )}

      <div className="detailActions">
        <button
          className={`upvoteButton ${hasVoted ? "voted" : ""}`}
          aria-pressed={hasVoted}
          onClick={handleVote}
          disabled={voting}
        >
          <ArrowBigUp size={18} aria-hidden="true" />
          {hasVoted ? "Upvoted" : "Upvote"}
        </button>
        <p className="detailUpvotes">{post.upvotes ?? 0} upvotes</p>

        {isAuthor && (
          <div className="postActions">
            <Link to={`/edit/${post.id}`} className="secondaryButton">
              Edit
            </Link>
            <button
              className="dangerButton"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        )}
      </div>

      <section className="commentsSection">
        <h2 className="commentsHeading">Comments</h2>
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
              className="textInput"
              type="text"
              placeholder="Add a comment…"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button className="primaryButton" disabled={postingComment}>
              {postingComment ? "Posting..." : "Post"}
            </button>
          </form>
        )}
      </section>
    </article>
  );
};

export default PostDetail;
