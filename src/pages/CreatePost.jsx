import { useState } from "react";
import { useNavigate } from "react-router";
import { supabase } from "../client";
import { useNotice } from "../notice/NoticeContext";

const CreatePost = () => {
  const navigate = useNavigate();
  const { showNotice } = useNotice();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    // user_id and upvotes (0) are filled in by the database
    const { error } = await supabase.from("posts").insert({
      title,
      description,
      imageurl: imageUrl,
    });

    if (error) {
      setError("Something went wrong saving your post. Try again.");
      setSaving(false);
      return;
    }

    showNotice("Post created!");
    navigate("/");
  };

  return (
    <div>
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
          ></input>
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
          ></input>
          {error && <p className="createError">{error}</p>}
          <button className="submitPost" disabled={saving}>
            {saving ? "Saving..." : "Create Post"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
