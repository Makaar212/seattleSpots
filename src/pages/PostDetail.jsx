import { useParams } from "react-router";

const PostDetail = () => {
  const { id } = useParams();

  return <div className="postDetail"></div>;
};

export default PostDetail;
