const PostCard = ({ post }) => {
  return (
    <div className="postCard">
      <h3 className="postCardTitle">{post.title}</h3>
    </div>
  );
};

export default PostCard;
