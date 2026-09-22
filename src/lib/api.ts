"use client";
import { supabase } from "./supabaseClient";

// Thin wrapper that calls an edge function with the caller's JWT attached.
async function fn(name: string, body: any) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    // surface the function's JSON error message if present
    let msg = error.message;
    try { const ctx: any = (error as any).context; const j = ctx && (await ctx.json?.()); if (j?.error) msg = j.error; } catch {}
    throw new Error(msg);
  }
  return data;
}

export const createMatch = (mode: string, displayName: string, avatar: string) => fn("create-match", { mode, displayName, avatar });
export const joinMatch   = (code: string, displayName: string, avatar: string) => fn("join-match", { code, displayName, avatar });
export const startMatch  = (matchId: string, fillBots: boolean) => fn("start-match", { matchId, fillBots });
export const gameAction  = (matchId: string, action: any) => fn("game-action", { matchId, action });
