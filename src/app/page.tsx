"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bird, LogIn, Plus, WifiOff } from "lucide-react";
import Shell from "@/components/Shell";
import InstallPrompt from "@/components/InstallPrompt";
import { useTheme, useProfile, useOnline, ensureSignedIn } from "@/lib/hooks";
import { createMatch, joinMatch } from "@/lib/api";
import { AVATARS } from "@/lib/theme";
import { MODES, type ModeKey } from "@/game/cards";

export default function Home() {
  const { theme: t, key, setKey } = useTheme();
  const { name, avatar, setName, setAvatar } = useProfile();
  const online = useOnline();
  const router = useRouter();

  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  // invite links land here as /?join=CODE
  useEffect(() => {
    const j = new URLSearchParams(location.search).get("join");
    if (j) setCode(j.toUpperCase().slice(0, 5));
  }, []);

  async function run(label: string, fn: () => Promise<void>) {
    setErr(""); setBusy(label);
    try { await ensureSignedIn(); await fn(); }
    catch (e: any) {
      const m = String(e?.message || e);
      setErr(/anonymous/i.test(m) ? "Guest sign-in is disabled. Enable Anonymous sign-ins in Supabase → Authentication → Providers." : m);
      setBusy(null);
    }
  }
  const who = () => (name.trim() || "Birder").slice(0, 24);
  const create = (mode: ModeKey) => run(mode, async () => {
    const { match } = await createMatch(mode, who(), avatar);
    router.push(`/lobby/${match.room_code}`);
  });
  const join = () => run("join", async () => {
    const c = code.trim().toUpperCase();
    if (c.length !== 5) throw new Error("Room codes are 5 characters.");
    await joinMatch(c, who(), avatar);
    router.push(`/lobby/${c}`);
  });

  const onBrand = t.dark ? t.bg : "#fff";
  const card = { background: t.surface, border: `1px solid ${t.line}` };

  return (
    <Shell t={t} k={key} setK={setKey}>
      <section className="mb-7">
        <h1 className="disp text-4xl leading-tight mb-2">Build a flock.<br />Outfly your friends.</h1>
        <p style={{ color: t.sub }}>A calm bird engine-builder for 2–4 players, one phone each.</p>
      </section>

      <InstallPrompt t={t} />

      <div className="rounded-3xl p-5 mb-4" style={card}>
        <label className="mono text-[11px] block mb-2" style={{ color: t.sub }} htmlFor="name">YOUR NAME</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Birder"
          className="w-full rounded-xl px-3 py-2.5 mb-3 text-base" style={{ background: t.surfaceAlt, color: t.text, border: `1px solid ${t.line}` }} />
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Avatar">
          {AVATARS.map((a) => (
            <button key={a} onClick={() => setAvatar(a)} role="radio" aria-checked={avatar === a}
              className="w-10 h-10 rounded-xl text-xl" style={{ background: avatar === a ? t.surfaceAlt : "transparent", outline: avatar === a ? `2px solid ${t.brand}` : "none" }}>{a}</button>
          ))}
        </div>
      </div>

      {err && <p className="text-sm mb-4" style={{ color: t.forest }}>{err}</p>}

      <div className="rounded-3xl p-5 mb-4" style={card}>
        <div className="flex items-center gap-2 mb-3"><LogIn size={16} style={{ color: t.brand }} /><span className="disp text-lg">Join a game</span></div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); join(); }}>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5))}
            placeholder="CODE" aria-label="Room code" autoCapitalize="characters" autoComplete="off" spellCheck={false}
            className="mono flex-1 min-w-0 rounded-xl px-3 py-2.5 text-lg tracking-[0.3em] uppercase" style={{ background: t.surfaceAlt, color: t.text, border: `1px solid ${t.line}` }} />
          <button type="submit" disabled={!online || !!busy || code.length !== 5} className="rounded-xl px-5 disp disabled:opacity-40" style={{ background: t.brand, color: onBrand }}>
            {busy === "join" ? "Joining…" : "Join"}
          </button>
        </form>
      </div>

      <div className="rounded-3xl p-5 mb-4" style={card}>
        <div className="flex items-center gap-2 mb-3"><Plus size={16} style={{ color: t.brand }} /><span className="disp text-lg">Host a new game</span></div>
        <div className="grid sm:grid-cols-2 gap-2">
          {(Object.keys(MODES) as ModeKey[]).map((m) => (
            <button key={m} onClick={() => create(m)} disabled={!online || !!busy} className="text-left rounded-2xl p-4 disabled:opacity-40" style={{ background: t.surfaceAlt }}>
              <div className="disp text-lg">{busy === m ? "Setting the table…" : MODES[m].name}</div>
              <div className="text-sm" style={{ color: t.sub }}>{MODES[m].blurb}</div>
            </button>
          ))}
        </div>
        {!online && <p className="text-xs mt-3 flex items-center gap-1.5" style={{ color: t.sub }}><WifiOff size={12} /> Online play needs a connection.</p>}
      </div>

      <a href="/solo" className="flex items-center gap-3 rounded-3xl p-5 mb-8" style={card}>
        <Bird size={20} style={{ color: t.brand }} />
        <span className="flex-1">
          <span className="disp text-lg block">Solo vs bots</span>
          <span className="text-sm" style={{ color: t.sub }}>Plays entirely on this device, even offline.</span>
        </span>
        <span aria-hidden style={{ color: t.sub }}>→</span>
      </a>
    </Shell>
  );
}
