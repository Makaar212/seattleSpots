import timeAgo from "../utils/timeAgo";

const PostCard = ({ post }) => {
  return (
    <div className="postCard">
      <p className="postCardTime">Posted {timeAgo(post.created_at)}</p>
      <h3 className="postCardTitle">{post.title}</h3>
      <p className="postCardMeta">{post.upvotes ?? 0} upvotes</p>
    </div>
  );
};

export default PostCard;
