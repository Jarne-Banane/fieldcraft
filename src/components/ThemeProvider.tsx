"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface ThemeContextValue {
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Deliberately default to Warm Architectural Drafting-Paper Light Mode
    // so every axonometric CAD render blends seamlessly into the page.
    // Users can still opt into Studio Dark mode via the header toggle.
    let stored: string | null = null;
    try {stored = window.localStorage.getItem("fieldcraft-theme-v2");}catch {}
    const initial = stored === "dark";
    setIsDark(initial);
    document.documentElement.classList.toggle("dark", initial);
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {window.localStorage.setItem("fieldcraft-theme-v2", next ? "dark" : "light");}catch {}
      return next;
    });
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
