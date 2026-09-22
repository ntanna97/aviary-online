// Validate and apply one action from the caller, run any bot turns, and
// refresh every player's redacted view. The server is the only authority.
import { applyAction, runBots, type Action } from "../../src/game/gameCore";
import { cors, json, admin, caller, saveStateAndViews } from "./util";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const user = await caller(req);
  if (!user) return json({ error: "sign in first" }, 401);

  const body = await req.json().catch(() => ({}));
  const { matchId, action } = body as { matchId: string; action: Partial<Action> };
  const db = admin();

  // which seat is this caller?
  const { data: me } = await db.from("match_players").select("seat").eq("match_id", matchId).eq("user_id", user.id).maybeSingle();
  if (!me || me.seat == null) return json({ error: "you're not in this game" }, 403);

  const { data: row } = await db.from("match_state").select("state").eq("match_id", matchId).maybeSingle();
  if (!row) return json({ error: "match not started" }, 409);

  // force the actor seat to the caller's real seat — a client cannot spoof it
  const act = { ...action, actorSeat: me.seat } as Action;
  const res = applyAction(row.state, act);
  if (!res.ok) return json({ error: res.error || "illegal move" }, 409);

  const next = runBots(res.state);
  await saveStateAndViews(db, matchId, next);
  return json({ ok: true });
});
