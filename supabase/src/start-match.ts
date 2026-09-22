// Host starts the match: build the authoritative game, write state + views.
import { createGame } from "../../src/game/gameCore";
import { cors, json, admin, caller, saveStateAndViews } from "./util";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const user = await caller(req);
  if (!user) return json({ error: "sign in first" }, 401);

  const { matchId, fillBots } = await req.json().catch(() => ({}));
  const db = admin();
  const { data: match } = await db.from("matches").select("*").eq("id", matchId).maybeSingle();
  if (!match) return json({ error: "no such match" }, 404);
  if (match.host !== user.id) return json({ error: "only the host can start" }, 403);
  if (match.status !== "lobby") return json({ error: "already started" }, 409);

  const { data: roster } = await db.from("match_players").select("*").eq("match_id", matchId).order("joined_at");
  let seats = (roster || []).map((r: any) => ({ userId: r.user_id, name: r.display_name, avatar: r.avatar, isBot: false }));
  // optionally fill up to 2 seats so a solo host can play vs bots
  if (fillBots) {
    const names = ["Rook", "Pip", "Wren"];
    while (seats.length < 2) seats.push({ userId: null, name: names[seats.length - 1] || "Bot", avatar: "🤖", isBot: true });
  }
  if (seats.length < 2) return json({ error: "need at least 2 players (or enable bots)" }, 400);

  // record seat numbers on the roster
  for (let i = 0; i < roster!.length; i++) {
    await db.from("match_players").update({ seat: i }).eq("match_id", matchId).eq("user_id", roster![i].user_id);
  }

  const state = createGame(match.mode, seats);
  // write the views BEFORE flipping status, so clients that follow the
  // "active" event to the game page find their view already there
  await saveStateAndViews(db, matchId, state);
  await db.from("matches").update({ status: "active" }).eq("id", matchId);
  return json({ ok: true });
});
