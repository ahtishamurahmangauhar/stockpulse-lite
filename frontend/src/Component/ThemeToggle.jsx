import { useEffect, useState } from "react";
import { Moon, Sun } from "./icons.jsx";

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => localStorage.getItem("stockpulse-theme") || "light");
  const dark = theme === "dark";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("stockpulse-theme", theme);
  }, [theme]);

  return (
    <button
      type="button"
      className="icon-button"
      aria-label="Dark theme"
      aria-pressed={dark}
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
