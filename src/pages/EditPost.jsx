import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { supabase } from "../client";
import { useNotice } from "../notice/NoticeContext";
import { useAuth } from "../auth/AuthContext";
import TagPicker from "../components/TagPicker";

const EditPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showNotice } = useNotice();
  const { user, loading: authLoading } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [authorId, setAuthorId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Without this, a slower duplicate request could reset the form after the user starts typing
    let ignore = false;

    const fetchPost = async () => {
      const { data, error } = await supabase
        .from("posts")
        .select()
        .eq("id", id)
        .maybeSingle();
      if (ignore) return;

      setLoadError(Boolean(error));
      setNotFound(!error && !data);
      if (data) {
        setAuthorId(data.user_id ?? null);
        setTitle(data.title ?? "");
        setDescription(data.description ?? "");
        setImageUrl(data.imageurl ?? "");
        setTags(data.tags ?? []);
      }
      setLoading(false);
    };

    fetchPost();
    return () => {
      ignore = true;
    };
  }, [id, reloadKey]);

  const retry = () => {
    setLoading(true);
    setLoadError(false);
    setReloadKey((key) => key + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const { data, error } = await supabase
      .from("posts")
      .update({ title, description, imageurl: imageUrl, tags })
      .eq("id", id)
      .select();

    if (error || !data?.length) {
      setError("Something went wrong saving your changes. Try again.");
      setSaving(false);
      return;
    }

    showNotice("Changes saved.");
    navigate(`/post/${id}`);
  };

  if (loading || authLoading) {
    return <p className="feedMessage">Loading post...</p>;
  }

  if (loadError) {
    return (
      <div className="feedMessage" role="alert">
        <p>Couldn't load this post. Check your connection and try again.</p>
        <button className="secondaryButton" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="feedMessage">
        <p>This post doesn't exist or was deleted.</p>
        <Link to="/">Back to home</Link>
      </div>
    );
  }

  if (!user || user.id !== authorId) {
    return (
      <div className="feedMessage">
        <p>You can only edit posts you created.</p>
        <Link to={`/post/${id}`}>Back to the post</Link>
      </div>
    );
  }

  return (
    <div className="formCard">
      <h1 className="formTitle">Edit your post</h1>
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
        />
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
        />
        <TagPicker value={tags} onChange={setTags} />
        {error && <p className="formError">{error}</p>}
        <button className="primaryButton submitButton" disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
};

export default EditPost;
