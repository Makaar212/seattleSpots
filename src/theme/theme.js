// The current theme lives on <html data-theme="..."> (set before first paint by
// the script in index.html). Saving to localStorage makes the choice stick;
// without a saved choice the site follows the system setting.

export const getTheme = () =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

export const setTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Private windows can block storage; the theme still applies for this visit.
  }
};
