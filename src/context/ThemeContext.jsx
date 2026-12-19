import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { flushSync } from "react-dom";

const ThemeContext = createContext({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem("railpulse_theme");
      return saved === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem("railpulse_theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const applyWithTransition = useCallback((next, event) => {
    const canTransition =
      typeof document.startViewTransition === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!canTransition) {
      setThemeState(next);
      return;
    }

    // Circular GPU ripple expanding right from the clicked button!
    const x = event?.clientX ?? window.innerWidth - 80;
    const y = event?.clientY ?? 32;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        setThemeState(next);
        document.documentElement.setAttribute("data-theme", next);
        document.documentElement.style.colorScheme = next;
      });
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 460,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {});
  }, []);

  const setTheme = useCallback(
    (next, event) => {
      const target = next === "dark" ? "dark" : "light";
      if (target === theme) return;
      applyWithTransition(target, event);
    },
    [theme, applyWithTransition]
  );

  const toggleTheme = useCallback(
    (event) => {
      const target = theme === "dark" ? "light" : "dark";
      applyWithTransition(target, event);
    },
    [theme, applyWithTransition]
  );

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  return useContext(ThemeContext);
}
