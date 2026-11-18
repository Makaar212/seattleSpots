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

  return (
    <div className="createPostContainer">
      <form>
        <label htmlFor="title">Title</label>
        <input id="title" type="text" placeholder="Title" required />
        <label htmlFor="content">Content</label>
        <textarea id="content" placeholder="Content"></textarea>
        <label htmlFor="imageUrl">Image Url</label>
        <input id="imageUrl" type="url" placeholder="Image Url (Optional)" />
        <button>Save Changes</button>
      </form>
    </div>
  );
};

export default EditPost;
