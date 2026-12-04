import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { getTheme, setTheme } from "../theme/theme";

const ThemeToggle = () => {
  const [theme, setThemeState] = useState(getTheme);
  const next = theme === "dark" ? "light" : "dark";

  const toggle = () => {
    setTheme(next);
    setThemeState(next);
  };

  return (
    <button
      type="button"
      className="iconButton"
      onClick={toggle}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
    >
      {theme === "dark" ? (
        <Sun size={18} aria-hidden="true" />
      ) : (
        <Moon size={18} aria-hidden="true" />
      )}
    </button>
  );
};

export default ThemeToggle;
