const PostCard = ({ post }) => {
  return (
    <div className="postCard">
      <h3 className="postCardTitle">{post.title}</h3>
      <p className="postCardMeta">{post.upvotes ?? 0} upvotes</p>
    </div>
  );
};

export default PostCard;
