import { Link } from "react-router";
import { tagsFor } from "../tags";

// A post's tags. With `linked`, each tag links to the feed filtered by it.
const TagList = ({ tags, linked = false }) => {
  const known = tagsFor(tags);
  if (known.length === 0) return null;

  return (
    <ul className="tagList" aria-label="Tags">
      {known.map(({ slug, label, Icon }) => (
        <li key={slug}>
          {linked ? (
            <Link to={`/?tag=${slug}`} className="tagChip">
              <Icon size={13} aria-hidden="true" />
              {label}
            </Link>
          ) : (
            <span className="tagChip">
              <Icon size={13} aria-hidden="true" />
              {label}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
};

export default TagList;
