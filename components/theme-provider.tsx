"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "octewe-theme";

const ThemeContext = createContext<{
  theme: Theme;
  setTheme: (theme: Theme) => void;
} | null>(null);

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, updateTheme] = useState<Theme>("light");

  useEffect(() => {
    function syncTheme() {
      let saved: string | null = null;

      try {
        saved = localStorage.getItem(STORAGE_KEY);
      } catch {}

      const preference: Theme =
        saved === "dark" || saved === "system"
          ? saved
          : "light";

      updateTheme(preference);

      const resolved =
        preference === "system"
          ? window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
          : preference;

      document.documentElement.dataset.theme = resolved;
    }

    const media = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    syncTheme();

    media.addEventListener("change", syncTheme);
    window.addEventListener("storage", syncTheme);

    return () => {
      media.removeEventListener("change", syncTheme);
      window.removeEventListener("storage", syncTheme);
    };
  }, []);

  function setTheme(preference: Theme) {
    updateTheme(preference);

    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {}

    const resolved =
      preference === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : preference;

    document.documentElement.dataset.theme = resolved;
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme requires ThemeProvider");
  }

  return context;
}
