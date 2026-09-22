"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Feather, Copy, Check, Users, Play } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useTheme, useUser } from "@/lib/hooks";
import ThemeSwitch from "@/components/ThemeSwitch";
import { startMatch } from "@/lib/api";

export default function Lobby() {
  const { theme: t, key, setKey } = useTheme();
  const { user, loading } = useUser();
  const router = useRouter();
  const code = String(useParams().code || "").toUpperCase();

  const [match, setMatch] = useState<any>(null);
  const [roster, setRoster] = useState<any[]>([]);
  const [fillBots, setFillBots] = useState(false);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let channel: any;
    (async () => {
      const { data: m } = await supabase.from("matches").select("*").eq("room_code", code).maybeSingle();
      if (!m) { setErr("That game code doesn't exist or you're not in it."); return; }
      setMatch(m);
      if (m.status === "active") { router.replace(`/game/${code}`); return; }
      const { data: r } = await supabase.from("match_players").select("*").eq("match_id", m.id).order("joined_at");
      setRoster(r || []);

      channel = supabase.channel(`lobby:${m.id}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "match_players", filter: `match_id=eq.${m.id}` },
          async () => { const { data } = await supabase.from("match_players").select("*").eq("match_id", m.id).order("joined_at"); setRoster(data || []); })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "matches", filter: `id=eq.${m.id}` },
          (payload: any) => { if (payload.new.status === "active") router.replace(`/game/${code}`); })
        .subscribe();
    })();
    return () => { if (channel) supabase.removeChannel(channel); };
  }, [user, code, router]);

  const isHost = match && user && match.host === user.id;
  const humans = roster.length;

  async function start() {
    setErr(""); setBusy(true);
    try { await startMatch(match.id, fillBots); }
    catch (e: any) { setErr(e.message); setBusy(false); }
  }
  function copyCode() { navigator.clipboard?.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  if (loading) return <Shell t={t}><p style={{ color: t.sub }}>Loading…</p></Shell>;
  if (!user) return <Shell t={t}><p style={{ color: t.sub }}>Please <Link href="/" style={{ color: t.brand }}>sign in</Link> first.</p></Shell>;

  return (
    <Shell t={t} k={key} setK={setKey}>
      {err && <p className="text-sm mb-4" style={{ color: t.forest }}>{err}</p>}
      <div className="rounded-3xl p-6 mb-5 text-center" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
        <p className="mono text-[11px] mb-1" style={{ color: t.sub }}>ROOM CODE — share it</p>
        <button onClick={copyCode} className="disp text-5xl tracking-[0.15em] flex items-center gap-3 mx-auto" style={{ color: t.brand }}>
          {code} {copied ? <Check size={22} /> : <Copy size={22} style={{ color: t.sub }} />}
        </button>
        <p className="text-sm mt-2" style={{ color: t.sub }}>{match ? (match.mode === "rush" ? "Quick flight" : "Full season") : ""}</p>
      </div>

      <div className="rounded-3xl p-5 mb-5" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
        <div className="flex items-center gap-2 mb-3"><Users size={16} style={{ color: t.brand }} /><span className="disp text-lg">At the table ({humans}/4)</span></div>
        <div className="space-y-2">
          {roster.map((p) => (
            <div key={p.user_id} className="flex items-center gap-3 rounded-xl px-3 py-2" style={{ background: t.surfaceAlt }}>
              <span className="text-xl">{p.avatar}</span>
              <span className="flex-1">{p.display_name}</span>
              {match && p.user_id === match.host && <span className="mono text-[10px] px-2 py-0.5 rounded-full" style={{ background: t.brand, color: t.dark ? t.bg : "#fff" }}>host</span>}
            </div>
          ))}
          {Array.from({ length: Math.max(0, 2 - humans) }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2 opacity-50" style={{ border: `1px dashed ${t.line}` }}>
              <span className="text-xl">▢</span><span style={{ color: t.sub }}>waiting for a player…</span>
            </div>
          ))}
        </div>
      </div>

      {isHost ? (
        <div className="rounded-3xl p-5" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
          {humans < 2 && (
            <label className="flex items-center gap-2 text-sm mb-3 cursor-pointer">
              <input type="checkbox" checked={fillBots} onChange={(e) => setFillBots(e.target.checked)} />
              Fill empty seats with bots so I can start now
            </label>
          )}
          <button onClick={start} disabled={busy || (humans < 2 && !fillBots)} className="w-full rounded-xl py-3 disp text-lg flex items-center justify-center gap-2 disabled:opacity-40" style={{ background: t.brand, color: t.dark ? t.bg : "#fff" }}>
            <Play size={18} /> Start game
          </button>
        </div>
      ) : (
        <p className="text-center text-sm" style={{ color: t.sub }}>Waiting for the host to start…</p>
      )}
    </Shell>
  );
}

function Shell({ t, k, setK, children }: any) {
  return (
    <main className="app-shell" style={{ background: t.bg, color: t.text }}>
      <div className="wrap" style={{ maxWidth: 560 }}>
        <header className="flex items-center justify-between mb-8">
          {/* Installed to the home screen there is no Safari back button, so
              this logo is the only way out of the lobby. Keep it on every page. */}
          <Link href="/" aria-label="Back to Aviary home" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl flex items-center justify-center" style={{ background: t.brand }}><Feather size={18} color={t.dark ? t.bg : "#fff"} /></div>
            <span className="disp text-2xl">Aviary</span>
          </Link>
          {setK && <ThemeSwitch t={t} activeKey={k} onPick={setK} />}
        </header>
        {children}
      </div>
    </main>
  );
}
