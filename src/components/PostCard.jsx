import { Link } from "react-router";
import timeAgo from "../utils/timeAgo";

const PostCard = ({ post }) => {
  return (
    <Link to={`/post/${post.id}`} className="postCard">
      <h3 className="postCardTitle">{post.title}</h3>
      <div className="postCardMetaRow">
        <p className="postCardTime">Posted {timeAgo(post.created_at)}</p>
        <p className="postCardMeta">{post.upvotes ?? 0} upvotes</p>
      </div>
    </Link>
  );
};

export default PostCard;
