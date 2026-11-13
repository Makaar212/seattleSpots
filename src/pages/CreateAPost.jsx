const CreateAPost = () => {
  return (
    <div>
      <div className="createPostContainer">
        <form className="createPostForm">
          <input className="createTitle" type="text"></input>
          <input className="content" type="text"></input>
          <input className="createImageUrl" type="text"></input>
          <button>Create Post</button>
        </form>
      </div>
    </div>
  );
};

export default CreateAPost;
