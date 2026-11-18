import { useState } from "react";
import { supabase } from "../client";

const CreatePost = () => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    await supabase.from("posts").insert({
      title,
      description,
      imageurl: imageUrl,
      upvotes: 0,
    });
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
          <button className="submitPost">Create Post</button>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
