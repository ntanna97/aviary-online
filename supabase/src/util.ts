// Shared helpers for all edge functions.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { redact } from "../../src/game/gameCore";

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: { ...cors, "Content-Type": "application/json" } });

export function admin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
}

/** Resolve the caller from their JWT, or null. */
export async function caller(req: Request) {
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await admin().auth.getUser(jwt);
  return data?.user ?? null;
}

export function roomCode() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no confusable chars
  let c = "";
  for (let i = 0; i < 5; i++) c += alphabet[Math.floor(Math.random() * alphabet.length)];
  return c;
}

/**
 * Persist the authoritative state and recompute every player's redacted
 * view. Bot seats have no user_id, so they get no view row. This is the
 * only place views are written — the redaction boundary lives here.
 */
export async function saveStateAndViews(db: any, matchId: string, state: any) {
  const { data: sv } = await db.from("match_state").select("version").eq("match_id", matchId).maybeSingle();
  const version = (sv?.version ?? 0) + 1;
  await db.from("match_state").upsert({ match_id: matchId, state, version, updated_at: new Date().toISOString() });

  const rows = state.players
    .filter((p: any) => p.userId)
    .map((p: any) => ({
      match_id: matchId,
      user_id: p.userId,
      seat: p.seat,
      view: redact(state, p.seat),
      version,
      updated_at: new Date().toISOString(),
    }));
  if (rows.length) await db.from("player_views").upsert(rows);

  if (state.phase === "gameover") await db.from("matches").update({ status: "done" }).eq("id", matchId);
  return version;
}
