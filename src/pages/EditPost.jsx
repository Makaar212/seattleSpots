import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { supabase } from "../client";

const EditPost = () => {
  const { id } = useParams();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  useEffect(() => {
    const fetchPost = async () => {
      const { data } = await supabase
        .from("posts")
        .select()
        .eq("id", id)
        .maybeSingle();
      if (data) {
        setTitle(data.title ?? "");
        setDescription(data.description ?? "");
        setImageUrl(data.imageurl ?? "");
      }
    };

    fetchPost();
  }, [id]);

  return (
    <div className="createPostContainer">
      <form>
        <label htmlFor="title">Title</label>
        <input
          id="title"
          type="text"
          placeholder="Title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label htmlFor="content">Content</label>
        <textarea
          id="content"
          placeholder="Content"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        ></textarea>
        <label htmlFor="imageUrl">Image Url</label>
        <input
          id="imageUrl"
          type="url"
          placeholder="Image Url (Optional)"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
        />
        <button>Save Changes</button>
      </form>
    </div>
  );
};

export default EditPost;
