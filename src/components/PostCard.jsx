import { Link } from "react-router";
import { ArrowBigUp, MessageSquare } from "lucide-react";
import timeAgo from "../utils/timeAgo";
import TagList from "./TagList";

// Supabase returns the comment count as comments: [{ count }] when the feed
// selects "*, comments(count)".
const commentCount = (post) => post.comments?.[0]?.count ?? 0;

const PostCard = ({ post }) => {
  const comments = commentCount(post);

  return (
    <li className="postRow">
      <p className="voteRail">
        <ArrowBigUp size={18} aria-hidden="true" />
        <span className="voteRailCount">{post.upvotes ?? 0}</span>
        <span className="visuallyHidden"> upvotes</span>
      </p>

      <div className="postRowBody">
        <p className="postRowMeta">
          <span>Posted {timeAgo(post.created_at)}</span>
          <span className="postRowComments">
            <MessageSquare size={14} aria-hidden="true" />
            {comments} {comments === 1 ? "comment" : "comments"}
          </span>
        </p>
        <h2 className="postRowTitle">
          {/* The link stretches over the whole row, so anywhere opens the post */}
          <Link to={`/post/${post.id}`} className="postRowLink">
            {post.title}
          </Link>
        </h2>
        {post.description && (
          <p className="postRowBlurb">{post.description}</p>
        )}
        <TagList tags={post.tags} />
      </div>

      {post.imageurl && (
        <img
          className="postRowThumb"
          src={post.imageurl}
          alt=""
          loading="lazy"
        />
      )}
    </li>
  );
};

export default PostCard;
