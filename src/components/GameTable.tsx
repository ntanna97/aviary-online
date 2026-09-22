"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Crown, Egg, Hourglass, Layers, ScrollText, Target, Trophy } from "lucide-react";
import BirdArt from "./BirdArt";
import BirdPlate from "./BirdPlate";
import {
  BIRD_MAP, BONUS_MAP, FOOD, FOOD_EMOJI, GOAL_MAP, HABITATS, HABITAT_META, MODES, SLOT_MAX,
  canDeploy, eggCostFor, totalFood, type Food, type Habitat,
} from "@/game/cards";
import type { Theme } from "@/lib/theme";

/** An action as the client sends it; the server (or solo engine) fills in actorSeat. */
export type ClientAction =
  | { type: "pickBonus"; bonusId: string }
  | { type: "row"; habitat: Habitat }
  | { type: "play"; cardId: string }
  | { type: "swap"; receive: Food };

type Props = {
  view: any;
  t: Theme;
  onAction: (a: ClientAction) => Promise<void> | void;
  busy?: boolean;
  error?: string;
  footer?: React.ReactNode;
};

export default function GameTable({ view, t, onAction, busy, error, footer }: Props) {
  const me = view.players[view.you];
  const cfg = MODES[view.mode as keyof typeof MODES];
  const myTurn = view.phase === "play" && view.current === view.you;
  const onBrand = t.dark ? t.bg : "#fff";

  const [watching, setWatching] = useState<number>(view.you);
  const [picked, setPicked] = useState<string | null>(null);
  const [showLog, setShowLog] = useState(false);

  // a played card leaves the hand; drop the selection with it
  useEffect(() => { if (picked && !me.hand?.includes(picked)) setPicked(null); }, [me.hand, picked]);

  // nudge when the turn comes back to you (title + a short buzz on phones)
  const wasMyTurn = useRef(myTurn);
  useEffect(() => {
    if (myTurn && !wasMyTurn.current) { try { navigator.vibrate?.(120); } catch {} }
    wasMyTurn.current = myTurn;
    const base = "Aviary";
    document.title = myTurn ? `● Your turn — ${base}` : base;
    return () => { document.title = base; };
  }, [myTurn]);

  const act = (a: ClientAction) => { if (!busy) onAction(a); };

  if (view.phase === "gameover") return <GameOver view={view} t={t} footer={footer} />;

  const shown = view.players[watching] ?? me;
  const goal = GOAL_MAP[view.goalIds[view.round - 1]];
  const goalVals = view.players.map((p: any) => goal.measure(p));
  const goalTop = Math.max(...goalVals);
  const cur = view.players[view.current];

  const pickedBird = picked ? BIRD_MAP[picked] : null;
  const pickedChk = pickedBird ? canDeploy(me, pickedBird) : null;

  return (
    <div className="pb-28">
      {/* ---- status ---- */}
      <div className="rounded-3xl p-4 mb-3" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="mono text-[11px]" style={{ color: t.sub }}>ROUND {view.round} / {cfg.rounds} · {cfg.name.toUpperCase()}</span>
          <span className="mono text-[11px] flex items-center gap-1" style={{ color: t.sub }}><Layers size={12} /> {view.deckCount}</span>
        </div>
        {view.phase === "bonus" ? (
          <div className="disp text-xl">Choose your secret bonus</div>
        ) : myTurn ? (
          <div className="disp text-xl" style={{ color: t.brand }}>Your turn · {view.turnsLeft[view.you]} left this round</div>
        ) : (
          <div className="disp text-xl flex items-center gap-2"><Hourglass size={18} style={{ color: t.sub }} /> {cur.avatar} {cur.name}{cur.isBot ? " is thinking…" : "’s turn"}</div>
        )}
        <div className="text-sm mt-2 flex items-start gap-1.5" style={{ color: t.sub }}>
          <Target size={14} className="mt-0.5 shrink-0" />
          <span>Goal: <b style={{ color: t.text }}>{goal.label}</b> (+{2 + view.round}) — you {goalVals[view.you]}, best {goalTop}</span>
        </div>
      </div>

      {/* ---- players ---- */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 -mx-1 px-1" role="tablist" aria-label="Players">
        {view.players.map((p: any) => {
          const active = view.phase === "play" && p.seat === view.current;
          return (
            <button key={p.seat} role="tab" aria-selected={watching === p.seat} onClick={() => setWatching(p.seat)}
              className="shrink-0 rounded-2xl px-3 py-2 text-left min-w-[120px]"
              style={{ background: watching === p.seat ? t.surfaceAlt : t.surface, border: `1px solid ${active ? t.brand : t.line}` }}>
              <div className="flex items-center gap-1.5 text-sm">
                <span className="text-lg">{p.avatar}</span>
                <span className="truncate max-w-[90px]">{p.seat === view.you ? "You" : p.name}</span>
                {active && <span className="w-2 h-2 rounded-full" style={{ background: t.brand }} aria-label="current turn" />}
              </div>
              <div className="mono text-[11px] mt-0.5" style={{ color: t.sub }}>
                {p.liveScore} pts · 🃏{p.handCount} · ⏳{view.turnsLeft[p.seat]}
                {view.phase === "bonus" && (p.bonusChosen ? " · ✓" : " · …")}
              </div>
            </button>
          );
        })}
      </div>

      {error && <p className="text-sm mb-3" style={{ color: t.forest }} role="alert">{error}</p>}

      {/* ---- bonus pick ---- */}
      {view.phase === "bonus" && (
        <div className="rounded-3xl p-4 mb-3" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
          {me.bonusChoices?.length ? (
            <>
              <p className="text-sm mb-3" style={{ color: t.sub }}>Kept secret until the end. Pick the one your hand can chase.</p>
              <div className="grid sm:grid-cols-2 gap-2">
                {me.bonusChoices.map((id: string) => (
                  <button key={id} disabled={busy} onClick={() => act({ type: "pickBonus", bonusId: id })}
                    className="rounded-2xl p-4 text-left disabled:opacity-50" style={{ background: t.surfaceAlt, border: `1px solid ${t.line}` }}>
                    <div className="disp text-lg">{BONUS_MAP[id].name}</div>
                    <div className="text-sm" style={{ color: t.sub }}>{BONUS_MAP[id].desc}</div>
                  </button>
                ))}
              </div>
            </>
          ) : <p style={{ color: t.sub }}>Bonus locked in. Waiting for the others…</p>}
        </div>
      )}

      {/* ---- board ---- */}
      <div className="rounded-3xl p-3 mb-3" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
        <div className="flex items-center justify-between px-1 mb-2">
          <span className="disp text-lg">{shown.seat === view.you ? "Your aviary" : `${shown.avatar} ${shown.name}’s aviary`}</span>
          {shown.seat !== view.you && <button className="text-sm underline" style={{ color: t.brand }} onClick={() => setWatching(view.you)}>back to yours</button>}
        </div>
        <div className="space-y-2">
          {HABITATS.map((h) => (
            <HabitatRow key={h} h={h} p={shown} t={t}
              canWork={shown.seat === view.you && myTurn && !busy}
              onWork={() => act({ type: "row", habitat: h })}
              target={pickedBird?.habitat === h && shown.seat === view.you} />
          ))}
        </div>
      </div>

      {/* ---- food + market ---- */}
      <div className="rounded-3xl p-4 mb-3" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
        <div className="flex items-center justify-between mb-2">
          <span className="disp text-lg">Your food</span>
          <span className="mono text-[11px]" style={{ color: t.sub }}>FEEDER {view.feeder.map((f: Food) => FOOD_EMOJI[f]).join(" ") || "—"}</span>
        </div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {FOOD.map((f) => (
            <span key={f} className="mono text-sm rounded-xl px-2.5 py-1" style={{ background: t.surfaceAlt, opacity: me.food[f] ? 1 : 0.45 }}>{FOOD_EMOJI[f]} {me.food[f]}</span>
          ))}
        </div>
        <Market t={t} me={me} view={view} myTurn={myTurn} busy={busy} onSwap={(f) => act({ type: "swap", receive: f })} />
      </div>

      {/* ---- bonus reminder ---- */}
      {me.bonusId && (
        <div className="rounded-3xl px-4 py-3 mb-3 text-sm flex items-center gap-2" style={{ background: t.surfaceAlt }}>
          <Trophy size={15} style={{ color: t.brand }} />
          <span className="flex-1"><b>{BONUS_MAP[me.bonusId].name}</b> <span style={{ color: t.sub }}>— {BONUS_MAP[me.bonusId].desc}</span></span>
          <span className="mono">+{BONUS_MAP[me.bonusId].measure(me)}</span>
        </div>
      )}

      {/* ---- hand ---- */}
      <div className="mb-3">
        <div className="flex items-center justify-between px-1 mb-2">
          <span className="disp text-lg">Your hand ({me.hand?.length ?? 0})</span>
          {myTurn && <span className="text-xs" style={{ color: t.sub }}>Tap a bird to play it</span>}
        </div>
        {me.hand?.length ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {me.hand.map((id: string) => {
              const b = BIRD_MAP[id];
              return <BirdPlate key={id} bird={b} t={t} size="sm" selected={picked === id}
                affordable={canDeploy(me, b).ok}
                onClick={view.phase === "play" ? () => setPicked(picked === id ? null : id) : undefined} />;
            })}
          </div>
        ) : <p className="text-sm px-1" style={{ color: t.sub }}>No cards. Work the Wetland to draw.</p>}
      </div>

      {/* ---- log ---- */}
      <div className="rounded-3xl p-4 mb-3" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
        <button onClick={() => setShowLog(!showLog)} className="flex items-center gap-2 w-full text-left">
          <ScrollText size={15} style={{ color: t.brand }} /><span className="disp text-lg flex-1">Field notes</span>
          <span className="text-xs" style={{ color: t.sub }}>{showLog ? "less" : "more"}</span>
        </button>
        <ul className="mt-2 space-y-1 text-sm" aria-live="polite">
          {view.log.slice(0, showLog ? 40 : 3).map((l: string, i: number) => (
            <li key={i} style={{ color: i === 0 ? t.text : t.sub }}>{l}</li>
          ))}
        </ul>
      </div>

      {/* ---- goals ---- */}
      <div className="rounded-3xl p-4" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
        <div className="disp text-lg mb-2">Round goals</div>
        <ol className="text-sm space-y-1">
          {view.goalIds.map((g: string, i: number) => (
            <li key={g} className="flex gap-2" style={{ color: i + 1 === view.round ? t.text : t.sub, opacity: i + 1 < view.round ? 0.55 : 1 }}>
              <span className="mono">R{i + 1}</span><span className="flex-1">{GOAL_MAP[g].label}</span><span className="mono">+{3 + i}</span>
            </li>
          ))}
        </ol>
      </div>

      {footer}

      {/* ---- play bar ---- */}
      {pickedBird && view.phase === "play" && (
        <div className="fixed inset-x-0 bottom-0 z-20 px-3 pt-3 safe-bottom" style={{ background: `linear-gradient(to top, ${t.bg} 70%, transparent)` }}>
          <div className="mx-auto max-w-[560px] rounded-2xl p-3 flex items-center gap-3" style={{ background: t.surface, border: `1px solid ${t.line}`, boxShadow: `0 8px 24px ${t.shadow}` }}>
            <BirdArt bird={pickedBird} size={40} t={t} />
            <div className="flex-1 min-w-0">
              <div className="disp truncate">{pickedBird.name}</div>
              <div className="text-xs" style={{ color: pickedChk?.ok ? t.sub : t.forest }}>
                {pickedChk?.ok
                  ? `→ ${HABITAT_META[pickedBird.habitat].label}${pickedChk.eggCost ? ` · costs ${pickedChk.eggCost} egg${pickedChk.eggCost > 1 ? "s" : ""}` : ""}`
                  : `Can't play: ${pickedChk?.why}`}
              </div>
            </div>
            <button onClick={() => setPicked(null)} className="text-sm px-2" style={{ color: t.sub }}>Cancel</button>
            <button disabled={!myTurn || !pickedChk?.ok || busy} onClick={() => act({ type: "play", cardId: pickedBird.id })}
              className="rounded-xl px-4 py-2 disp disabled:opacity-40" style={{ background: t.brand, color: onBrand }}>
              {myTurn ? "Play" : "Not your turn"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function HabitatRow({ h, p, t, canWork, onWork, target }: { h: Habitat; p: any; t: Theme; canWork: boolean; onWork: () => void; target?: boolean }) {
  const c = (t as any)[h];
  const slots = p.board[h];
  const engines = slots.filter((sl: any) => BIRD_MAP[sl.cardId].power.when === "activate").length;
  const base = h === "forest" ? "+1 food" : h === "grassland" ? "+1 egg" : "+1 card";
  return (
    <div className="rounded-2xl p-2" style={{ background: `${c}12`, outline: target ? `2px dashed ${c}` : "none" }}>
      <div className="flex items-center gap-2 mb-2 px-1">
        <span className="mono text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: c, color: "#fff" }}>{HABITAT_META[h].label}</span>
        <span className="text-xs flex-1" style={{ color: t.sub }}>{HABITAT_META[h].verb}: {base}{engines ? ` · ⚡${engines}` : ""}</span>
        {canWork && (
          <button onClick={onWork} className="rounded-lg px-3 py-1 text-xs disp" style={{ background: c, color: "#fff" }}>Work</button>
        )}
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: SLOT_MAX }).map((_, i) => {
          const sl = slots[i];
          if (!sl) {
            const cost = eggCostFor(i);
            return (
              <div key={i} className="aspect-[3/4] rounded-xl flex items-center justify-center text-[10px] mono" style={{ border: `1px dashed ${c}55`, color: t.sub }}>
                {i === slots.length ? (cost ? `${cost}🥚` : "free") : ""}
              </div>
            );
          }
          const b = BIRD_MAP[sl.cardId];
          return (
            <div key={i} className="aspect-[3/4] rounded-xl flex flex-col items-center justify-between p-1 overflow-hidden" title={b.name}
              style={{ background: t.card, color: t.cardInk, boxShadow: `0 1px 4px ${t.shadow}` }}>
              <BirdArt bird={b} size={34} t={t} />
              <div className="text-[9px] leading-tight text-center line-clamp-2 w-full">{b.power.when === "activate" ? "⚡" : ""}{b.name}</div>
              <div className="mono text-[9px] flex gap-1">
                <span>{b.vp}v</span>
                <span className="flex items-center"><Egg size={8} />{sl.eggs}/{b.eggCap}</span>
                {sl.tucked ? <span>🃏{sl.tucked}</span> : null}
                {sl.cached ? <span>🌰{sl.cached}</span> : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Market({ t, me, view, myTurn, busy, onSwap }: { t: Theme; me: any; view: any; myTurn: boolean; busy?: boolean; onSwap: (f: Food) => void }) {
  const [open, setOpen] = useState(false);
  const can = myTurn && !view.swapUsed && totalFood(me.food) >= 2 && !busy;
  const why = !myTurn ? "on your turn" : view.swapUsed ? "used this turn" : totalFood(me.food) < 2 ? "needs 2 food" : "";
  return (
    <div>
      <button onClick={() => setOpen(!open)} disabled={!can} className="flex items-center gap-2 text-sm rounded-xl px-3 py-1.5 disabled:opacity-50" style={{ background: t.surfaceAlt }}>
        <ArrowLeftRight size={14} /> Market: 2 food → 1 of your choice {why && <span style={{ color: t.sub }}>({why})</span>}
      </button>
      {open && can && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {FOOD.map((f) => (
            <button key={f} onClick={() => { setOpen(false); onSwap(f); }} className="rounded-xl px-3 py-1.5 text-sm" style={{ border: `1px solid ${t.line}` }}>
              get {FOOD_EMOJI[f]}
            </button>
          ))}
        </div>
      )}
      <p className="text-xs mt-2" style={{ color: t.sub }}>Trading doesn’t end your turn. Pays with whatever you hold most of first.</p>
    </div>
  );
}

function GameOver({ view, t, footer }: { view: any; t: Theme; footer?: React.ReactNode }) {
  const rows = useMemo(() => [...view.players].sort((a: any, b: any) => b.score.total - a.score.total), [view.players]);
  const winners = rows.filter((p: any) => p.score.winner);
  const iWon = winners.some((p: any) => p.seat === view.you);
  const cols: [string, string][] = [["birdVP", "Birds"], ["eggVP", "Eggs"], ["goalVP", "Goals"], ["tuckVP", "Tucked"], ["cacheVP", "Cached"], ["bonusVP", "Bonus"]];
  return (
    <div className="pb-10">
      <div className="rounded-3xl p-6 mb-4 text-center" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
        <Crown size={28} className="mx-auto mb-2" style={{ color: t.brand }} />
        <div className="disp text-3xl mb-1">{iWon ? (winners.length > 1 ? "A shared win!" : "You win!") : `${winners.map((w: any) => w.name).join(" & ")} win${winners.length > 1 ? "" : "s"}`}</div>
        <p style={{ color: t.sub }}>Season complete — bonuses revealed.</p>
      </div>
      <div className="space-y-2 mb-4">
        {rows.map((p: any, i: number) => (
          <div key={p.seat} className="rounded-2xl p-4" style={{ background: t.surface, border: `1px solid ${p.score.winner ? t.brand : t.line}` }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="mono text-sm w-5" style={{ color: t.sub }}>{i + 1}</span>
              <span className="text-xl">{p.avatar}</span>
              <span className="flex-1 disp text-lg">{p.seat === view.you ? "You" : p.name}</span>
              <span className="disp text-2xl" style={{ color: p.score.winner ? t.brand : t.text }}>{p.score.total}</span>
            </div>
            <div className="grid grid-cols-6 gap-1 text-center">
              {cols.map(([k, label]) => (
                <div key={k}><div className="mono text-[10px]" style={{ color: t.sub }}>{label}</div><div className="mono text-sm">{p.score[k]}</div></div>
              ))}
            </div>
            {p.bonusId && <div className="text-xs mt-2" style={{ color: t.sub }}>Bonus: {BONUS_MAP[p.bonusId].name} — {BONUS_MAP[p.bonusId].desc}</div>}
          </div>
        ))}
      </div>
      {footer}
    </div>
  );
}
