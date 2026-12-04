import { MAX_TAGS, TAGS } from "../tags";

// Toggle chips for choosing up to MAX_TAGS tags. Each chip is a real checkbox,
// so it works with a keyboard and screen readers.
const TagPicker = ({ value, onChange }) => {
  const atLimit = value.length >= MAX_TAGS;

  const toggle = (slug) => {
    if (value.includes(slug)) {
      onChange(value.filter((s) => s !== slug));
    } else if (!atLimit) {
      onChange([...value, slug]);
    }
  };

  return (
    <fieldset className="tagPicker">
      <legend className="fieldLabel">
        Tags <span className="fieldHint">(pick up to {MAX_TAGS})</span>
      </legend>
      <div className="tagPickerOptions">
        {TAGS.map(({ slug, label, Icon }) => {
          const checked = value.includes(slug);
          return (
            <label
              key={slug}
              className={`tagOption ${checked ? "checked" : ""}`}
            >
              <input
                type="checkbox"
                className="visuallyHidden"
                checked={checked}
                disabled={!checked && atLimit}
                onChange={() => toggle(slug)}
              />
              <Icon size={15} aria-hidden="true" />
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

export default TagPicker;
