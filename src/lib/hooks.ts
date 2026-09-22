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

/** Display name + avatar, remembered on this device. */
export function useProfile() {
  const [name, setNameState] = useState("");
  const [avatar, setAvatarState] = useState("🐦");
  useEffect(() => {
    try {
      setNameState(localStorage.getItem("aviary:name") || "");
      setAvatarState(localStorage.getItem("aviary:avatar") || "🐦");
    } catch {}
  }, []);
  const setName = (v: string) => { setNameState(v); try { localStorage.setItem("aviary:name", v); } catch {} };
  const setAvatar = (v: string) => { setAvatarState(v); try { localStorage.setItem("aviary:avatar", v); } catch {} };
  return { name, avatar, setName, setAvatar };
}

export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    const up = () => setOnline(true), down = () => setOnline(false);
    window.addEventListener("online", up); window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);
  return online;
}

/** Guest sign-in: no email, the session lives on this device. */
export async function ensureSignedIn() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user;
  const { data: d, error } = await supabase.auth.signInAnonymously();
  if (error) throw new Error(error.message);
  return d.user;
}
