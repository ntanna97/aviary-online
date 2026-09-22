"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { THEMES, type ThemeKey } from "./theme";

export function useTheme() {
  const [key, setKey] = useState<ThemeKey>("light");
  useEffect(() => { const s = (localStorage.getItem("aviary:theme") as ThemeKey) || "light"; setKey(s); }, []);
  // Push the theme onto the document itself. Installed to the home screen
  // there is no browser chrome to hide the gaps: the status-bar strip and the
  // overscroll bounce both show the <html> background, not <main>'s.
  useEffect(() => {
    const t = THEMES[key];
    document.documentElement.style.backgroundColor = t.bg;
    document.documentElement.style.colorScheme = t.dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.bg);
  }, [key]);
  const set = (k: ThemeKey) => { setKey(k); localStorage.setItem("aviary:theme", k); };
  return { theme: THEMES[key], key, setKey: set };
}

export function useUser() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setLoading(false); });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, loading };
}
