import { useParams } from "react-router";

const EditPost = () => {
  const { id } = useParams();

  return <div className="createPostContainer"></div>;
};

export default EditPost;
