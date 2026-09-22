// Join an existing lobby by room code.
import { cors, json, admin, caller } from "./util";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const user = await caller(req);
  if (!user) return json({ error: "sign in first" }, 401);

  const { code, displayName, avatar } = await req.json().catch(() => ({}));
  const db = admin();
  const { data: match } = await db.from("matches").select("*").eq("room_code", (code || "").toUpperCase()).maybeSingle();
  if (!match) return json({ error: "no game with that code" }, 404);
  if (match.status !== "lobby") return json({ error: "that game already started" }, 409);

  const { count } = await db.from("match_players").select("*", { count: "exact", head: true }).eq("match_id", match.id);
  const already = await db.from("match_players").select("user_id").eq("match_id", match.id).eq("user_id", user.id).maybeSingle();
  if (!already.data) {
    if ((count ?? 0) >= 4) return json({ error: "that game is full (4)" }, 409);
    await db.from("match_players").insert({
      match_id: match.id, user_id: user.id,
      display_name: (displayName || "Player").slice(0, 24), avatar: avatar || "🐦", ready: false,
    });
  }
  return json({ match });
});
