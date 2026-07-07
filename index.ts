// Create a new match in lobby status and seat the host.
import { cors, json, admin, caller, roomCode } from "../_shared/util.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const user = await caller(req);
  if (!user) return json({ error: "sign in first" }, 401);

  const { mode, displayName, avatar } = await req.json().catch(() => ({}));
  if (mode !== "rush" && mode !== "standard") return json({ error: "bad mode" }, 400);

  const db = admin();
  // generate a unique room code (retry a few times on the tiny chance of a clash)
  let code = roomCode();
  for (let i = 0; i < 5; i++) {
    const { data } = await db.from("matches").select("id").eq("room_code", code).maybeSingle();
    if (!data) break;
    code = roomCode();
  }

  const { data: match, error } = await db.from("matches")
    .insert({ room_code: code, mode, host: user.id, status: "lobby" })
    .select("*").single();
  if (error) return json({ error: error.message }, 500);

  await db.from("match_players").insert({
    match_id: match.id, user_id: user.id,
    display_name: (displayName || "Host").slice(0, 24), avatar: avatar || "🐦", ready: true,
  });

  return json({ match });
});
