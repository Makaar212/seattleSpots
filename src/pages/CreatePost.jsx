import { useState } from "react";
import { useNavigate } from "react-router";
import { supabase } from "../client";
import { useNotice } from "../notice/NoticeContext";
import TagPicker from "../components/TagPicker";

const CreatePost = () => {
  const navigate = useNavigate();
  const { showNotice } = useNotice();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [tags, setTags] = useState([]);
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
      tags,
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
      <div className="formCard">
        <h1 className="formTitle">Share a spot</h1>
        <p className="formIntro">
          Where would you send a friend? Add the one tip that makes the trip.
        </p>
        <form className="formStack" onSubmit={handleSubmit}>
          <label htmlFor="title" className="fieldLabel">
            Title
          </label>
          <input
            id="title"
            className="textInput"
            type="text"
            placeholder="Title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          ></input>
          <label htmlFor="content" className="fieldLabel">
            Content
          </label>
          <textarea
            id="content"
            className="textArea"
            placeholder="Content"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          ></textarea>
          <label htmlFor="imageUrl" className="fieldLabel">
            Image Url
          </label>
          <input
            id="imageUrl"
            className="textInput"
            type="url"
            placeholder="Image Url (Optional)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          ></input>
          <TagPicker value={tags} onChange={setTags} />
          {error && <p className="formError">{error}</p>}
          <button className="primaryButton submitButton" disabled={saving}>
            {saving ? "Saving..." : "Create Post"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
