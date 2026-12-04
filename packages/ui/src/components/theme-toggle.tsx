"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "./button";

export function ThemeToggle() {
  const [dark, setDark] = React.useState(false);

  React.useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDark(isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("sms-theme", next ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
    setDark(next);
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="min-h-[44px] w-full justify-start px-3"
    >
      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
        {dark ? (
          <Sun className="h-5 w-5" strokeWidth={1.75} />
        ) : (
          <Moon className="h-5 w-5" strokeWidth={1.75} />
        )}
      </span>
      <span>{dark ? "Light mode" : "Dark mode"}</span>
    </Button>
  );
}
