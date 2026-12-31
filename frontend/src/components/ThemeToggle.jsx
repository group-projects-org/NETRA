import { Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContextValue";

export default function ThemeToggle({ iconOnly = false }) {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "light" ? "dark" : "light";
  const Icon = theme === "light" ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
      className={iconOnly ? "icon-button icon-button--outline" : "button button--outline button--sm shrink-0"}
    >
      <Icon size={18} />

      {!iconOnly && (
        <span className="hidden sm:inline">
          {theme === "light" ? "Dark mode" : "Light mode"}
        </span>
      )}
    </button>
  );
}
