import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { supabase } from "../client";

const EditPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    await supabase
      .from("posts")
      .update({ title, description, imageurl: imageUrl })
      .eq("id", id);

    navigate(`/post/${id}`);
  };

  return (
    <div className="createPostContainer">
      <form className="createPostForm" onSubmit={handleSubmit}>
        <label htmlFor="title" className="createLabel">
          Title
        </label>
        <input
          id="title"
          className="createTitle"
          type="text"
          placeholder="Title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label htmlFor="content" className="createLabel">
          Content
        </label>
        <textarea
          id="content"
          className="createContent"
          placeholder="Content"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        ></textarea>
        <label htmlFor="imageUrl" className="createLabel">
          Image Url
        </label>
        <input
          id="imageUrl"
          className="createImageUrl"
          type="url"
          placeholder="Image Url (Optional)"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
        />
        <button className="submitPost">Save Changes</button>
      </form>
    </div>
  );
};

export default EditPost;
