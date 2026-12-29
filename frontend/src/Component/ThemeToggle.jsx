import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("stockpulse-theme") || "light";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("stockpulse-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle dark/light theme"
      className="theme-card flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium shadow-sm hover:opacity-90 transition cursor-pointer"
    >
      {theme === "light" ? (
        <>
          <Moon className="h-4 w-4 text-slate-700" />
          <span>Dark</span>
        </>
      ) : (
        <>
          <Sun className="h-4 w-4 text-amber-400" />
          <span>Light</span>
        </>
      )}
    </button>
  );
}