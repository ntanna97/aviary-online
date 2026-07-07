"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { THEMES, type ThemeKey } from "./theme";

export function useTheme() {
  const [key, setKey] = useState<ThemeKey>("light");
  useEffect(() => { const s = (localStorage.getItem("aviary:theme") as ThemeKey) || "light"; setKey(s); }, []);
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
