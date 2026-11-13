const CreatePost = () => {
  return (
    <div>
      <div className="createPostContainer">
        <form className="createPostForm">
          <input
            className="createTitle"
            type="text"
            placeholder="Title"
          ></input>
          <textarea
            className="content"
            type="text"
            placeholder="Content"
          ></textarea>
          <input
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
