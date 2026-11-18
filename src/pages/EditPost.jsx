import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { supabase } from "../client";

const EditPost = () => {
  const { id } = useParams();
  const [post, setPost] = useState(null);

  useEffect(() => {
    const fetchPost = async () => {
      const { data } = await supabase
        .from("posts")
        .select()
        .eq("id", id)
        .maybeSingle();
      setPost(data);
    };

    fetchPost();
  }, [id]);

  return <div className="createPostContainer"></div>;
};

export default EditPost;
