"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useTheme, useUser } from "@/lib/hooks";
import { gameAction } from "@/lib/api";
import Shell from "@/components/Shell";
import GameTable, { type ClientAction } from "@/components/GameTable";

export default function Game() {
  const { theme: t, key, setKey } = useTheme();
  const { user, loading } = useUser();
  const code = String(useParams().code || "").toUpperCase();

  const [matchId, setMatchId] = useState<string | null>(null);
  const [view, setView] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const version = useRef(0);

  // only ever move forward: realtime and refetches can arrive out of order
  const accept = useCallback((row: any) => {
    if (row && row.version >= version.current) { version.current = row.version; setView(row.view); }
  }, []);

  const refetch = useCallback(async (id: string, uid: string) => {
    const { data } = await supabase.from("player_views").select("view, version").eq("match_id", id).eq("user_id", uid).maybeSingle();
    accept(data);
  }, [accept]);

  useEffect(() => {
    if (!user) return;
    let channel: any;
    let cancelled = false;
    (async () => {
      const { data: m } = await supabase.from("matches").select("id, status").eq("room_code", code).maybeSingle();
      if (cancelled) return;
      if (!m) { setErr("That game doesn't exist, or you're not seated at it."); return; }
      setMatchId(m.id);
      if (m.status === "lobby") { location.replace(`/lobby/${code}`); return; }
      // RLS limits this stream to our own view row
      channel = supabase.channel(`view:${m.id}:${user.id}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "player_views", filter: `match_id=eq.${m.id}` },
          (payload: any) => { if (payload.new?.user_id === user.id) accept(payload.new); })
        .subscribe((status: string) => { if (status === "SUBSCRIBED") refetch(m.id, user.id); });
      await refetch(m.id, user.id);
    })();
    return () => { cancelled = true; if (channel) supabase.removeChannel(channel); };
  }, [user, code, accept, refetch]);

  // phones drop websockets in the background; catch up when we come back
  useEffect(() => {
    if (!matchId || !user) return;
    const onWake = () => { if (document.visibilityState === "visible") refetch(matchId, user.id); };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("online", onWake);
    return () => { document.removeEventListener("visibilitychange", onWake); window.removeEventListener("online", onWake); };
  }, [matchId, user, refetch]);

  async function onAction(a: ClientAction) {
    if (!matchId) return;
    setErr(""); setBusy(true);
    try { await gameAction(matchId, a); await refetch(matchId, user.id); }
    catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  }

  if (loading) return <Shell t={t}><p style={{ color: t.sub }}>Loading…</p></Shell>;
  if (!user) return <Shell t={t}><p style={{ color: t.sub }}>This device isn’t signed in to that game. <a href={`/?join=${code}`} style={{ color: t.brand }}>Go to join</a>.</p></Shell>;

  return (
    <Shell t={t} k={key} setK={setKey} width={960} right={<span className="mono text-xs" style={{ color: t.sub }}>{code}</span>}>
      {!view ? (
        err ? <p style={{ color: t.forest }}>{err}</p> : <p style={{ color: t.sub }}>Dealing the cards…</p>
      ) : (
        <GameTable view={view} t={t} onAction={onAction} busy={busy} error={err}
          footer={view.phase === "gameover" ? <a href="/" className="block text-center rounded-xl py-3 disp text-lg mt-4" style={{ background: t.brand, color: t.dark ? t.bg : "#fff" }}>Back home</a> : null} />
      )}
    </Shell>
  );
}
