const CreatePost = () => {
  return (
    <div>
      <div className="createPostContainer">
        <form className="createPostForm">
          <label htmlFor="title" className="createLabel">
            Title
          </label>
          <input
            id="title"
            className="createTitle"
            type="text"
            placeholder="Title"
            required
          ></input>
          <label htmlFor="content" className="createLabel">
            Content
          </label>
          <textarea
            id="content"
            className="createContent"
            placeholder="Content"
          ></textarea>
          <label htmlFor="imageUrl" className="createLabel">
            Image Url
          </label>
          <input
            id="imageUrl"
            className="createImageUrl"
            type="text"
            placeholder="Image Url (Optional)"
          ></input>
          <button className="submitPost">Create Post</button>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;
