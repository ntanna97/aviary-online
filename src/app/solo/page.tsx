"use client";
import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import Shell from "@/components/Shell";
import GameTable, { type ClientAction } from "@/components/GameTable";
import { useTheme, useProfile } from "@/lib/hooks";
import { MODES, type ModeKey } from "@/game/cards";
import { createGame, applyAction, chooseBotAction, redact, type Action } from "@/game/gameCore";

// Solo games run the same engine as the server, right here on the device,
// so they work with no connection at all. Hidden info is moot vs bots.
const SAVE = "aviary:solo";
const BOT_NAMES = ["Rook", "Pip", "Wren"];
const BOT_DELAY = 650;

export default function Solo() {
  const { theme: t, key, setKey } = useTheme();
  const { name, avatar } = useProfile();
  const [state, setState] = useState<any>(null);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState("");
  const [mode, setMode] = useState<ModeKey>("rush");
  const [bots, setBots] = useState(1);

  useEffect(() => {
    try { const s = localStorage.getItem(SAVE); if (s) setState(JSON.parse(s)); } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try { state ? localStorage.setItem(SAVE, JSON.stringify(state)) : localStorage.removeItem(SAVE); } catch {}
  }, [state, loaded]);

  // step bots one move at a time so you can follow along
  const timer = useRef<any>(null);
  useEffect(() => {
    if (!state || state.phase !== "play" || !state.players[state.current].isBot) return;
    timer.current = setTimeout(() => {
      const r = applyAction(state, chooseBotAction(state));
      if (r.ok) setState(r.state);
    }, BOT_DELAY);
    return () => clearTimeout(timer.current);
  }, [state]);

  function start() {
    const seats = [
      { userId: "local", name: (name.trim() || "Birder").slice(0, 24), avatar, isBot: false },
      ...Array.from({ length: bots }, (_, i) => ({ userId: null, name: BOT_NAMES[i], avatar: "🤖", isBot: true })),
    ];
    setErr("");
    setState(createGame(mode, seats));
  }

  function onAction(a: ClientAction) {
    const r = applyAction(state, { ...a, actorSeat: 0 } as Action);
    if (!r.ok) { setErr(r.error || "illegal move"); return; }
    setErr("");
    setState(r.state);
  }

  const onBrand = t.dark ? t.bg : "#fff";
  const card = { background: t.surface, border: `1px solid ${t.line}` };
  const again = (
    <button onClick={() => setState(null)} className="w-full rounded-xl py-3 disp text-lg mt-4 flex items-center justify-center gap-2" style={{ background: t.brand, color: onBrand }}>
      <RotateCcw size={16} /> New solo game
    </button>
  );

  if (!loaded) return <Shell t={t}><p style={{ color: t.sub }}>Loading…</p></Shell>;

  if (!state) return (
    <Shell t={t} k={key} setK={setKey}>
      <h1 className="disp text-3xl mb-1">Solo vs bots</h1>
      <p className="mb-5" style={{ color: t.sub }}>Runs entirely on this device. Your game is saved as you play, even offline.</p>
      <div className="rounded-3xl p-5 mb-4" style={card}>
        <div className="mono text-[11px] mb-2" style={{ color: t.sub }}>LENGTH</div>
        <div className="grid sm:grid-cols-2 gap-2 mb-5">
          {(Object.keys(MODES) as ModeKey[]).map((m) => (
            <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className="text-left rounded-2xl p-4"
              style={{ background: t.surfaceAlt, outline: mode === m ? `2px solid ${t.brand}` : "none" }}>
              <div className="disp text-lg">{MODES[m].name}</div>
              <div className="text-sm" style={{ color: t.sub }}>{MODES[m].blurb}</div>
            </button>
          ))}
        </div>
        <div className="mono text-[11px] mb-2" style={{ color: t.sub }}>OPPONENTS</div>
        <div className="flex gap-2 mb-5">
          {[1, 2, 3].map((n) => (
            <button key={n} onClick={() => setBots(n)} aria-pressed={bots === n} className="flex-1 rounded-xl py-2.5"
              style={{ background: t.surfaceAlt, outline: bots === n ? `2px solid ${t.brand}` : "none" }}>
              {"🤖".repeat(n)}
            </button>
          ))}
        </div>
        <button onClick={start} className="w-full rounded-xl py-3 disp text-lg" style={{ background: t.brand, color: onBrand }}>Deal me in</button>
      </div>
    </Shell>
  );

  const view = redact(state, 0);
  return (
    <Shell t={t} k={key} setK={setKey} width={960}
      right={state.phase !== "gameover" && (
        <button onClick={() => { if (confirm("Abandon this game?")) setState(null); }} className="text-xs underline" style={{ color: t.sub }}>Quit</button>
      )}>
      <GameTable view={view} t={t} onAction={onAction} error={err}
        busy={state.phase === "play" && state.players[state.current].isBot}
        footer={state.phase === "gameover" ? again : null} />
    </Shell>
  );
}
