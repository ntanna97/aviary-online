// ======================================================================
// gameCore.ts — the authoritative game engine. Runs ONLY on the server
// (edge functions). Clients never see this state directly; they receive a
// redacted per-seat view from redact(). That is what makes hidden
// information actually hidden: opponents' hands and bonus cards never leave
// the server.
// ======================================================================
import {
  BIRDS, BIRD_MAP, BONUSES, BONUS_MAP, GOALS, GOAL_MAP, HABITATS, HABITAT_META,
  FOOD, FOOD_EMOJI, MODES, SLOT_MAX, eggCostFor, emptyFood, totalFood, allSlots,
  totalEggs, totalBirds, tuckVP, cacheVP, hasEggRoom, birdVPof, canAffordFood,
  canDeploy, type ModeKey, type Bird,
} from "./cards.ts";

export interface Seat { userId: string | null; name: string; avatar: string; isBot: boolean; }
export type Action =
  | { type: "pickBonus"; actorSeat: number; bonusId: string }
  | { type: "row"; actorSeat: number; habitat: string }
  | { type: "play"; actorSeat: number; cardId: string }
  | { type: "swap"; actorSeat: number; receive: string };

const clone = <T>(s: T): T => JSON.parse(JSON.stringify(s));
const shuffle = <T>(arr: T[]): T[] => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rollDice = (n = 5) => Array.from({ length: n }, () => FOOD[Math.floor(Math.random() * FOOD.length)]);
function payCost(food: any, cost: any) { const f = { ...food }; if (cost.type === "any") { let need = cost.amount; for (const t of FOOD) { const use = Math.min(need, f[t]); f[t] -= use; need -= use; if (need === 0) break; } } else f[cost.type] -= cost.amount; return f; }
function removeEggs(p: any, n: number) { for (let k = 0; k < n; k++) { let best: any = null, most = -1; allSlots(p).forEach((sl: any) => { if (sl.eggs > most) { most = sl.eggs; best = sl; } }); if (best && best.eggs > 0) best.eggs--; } }

function botPickBonus(choices: string[], hand: string[]): string {
  const inHab = (h: string) => hand.filter((id) => BIRD_MAP[id].habitat === h).length;
  const score = (bid: string): number => {
    switch (bid) {
      case "b1": return 2 + inHab("forest") * 1.5;
      case "b2": return 2 + inHab("grassland") * 1.5;
      case "b3": return 2 + inHab("wetland") * 1.5;
      case "b4": return 4;
      case "b5": return 1 + hand.filter((id) => BIRD_MAP[id].vp >= 6).length * 2.5;
      case "b6": return 3.5;
      case "b7": return 4.5;
      case "b8": return 1 + hand.filter((id) => BIRD_MAP[id].vp <= 2).length * 1.8;
      default: return 2;
    }
  };
  return choices.reduce((best, c) => (score(c) > score(best) ? c : best), choices[0]);
}

export function createGame(mode: ModeKey, seats: Seat[]) {
  const cfg = MODES[mode];
  const order = shuffle(BIRDS.map((b) => b.id));
  const players = seats.map((seat, i) => ({
    seat: i, userId: seat.userId, name: seat.name || "Player", avatar: seat.avatar, isBot: seat.isBot,
    food: emptyFood(), hand: [] as string[],
    board: { forest: [] as any[], grassland: [] as any[], wetland: [] as any[] },
    goalVP: 0, bonusId: null as string | null, bonusChoices: [] as string[], score: null as any,
  }));
  let cur = 0;
  players.forEach((p) => { p.hand = order.slice(cur, cur + cfg.startHand); cur += cfg.startHand; });
  const deck = order.slice(cur);
  players.forEach((p) => { for (let k = 0; k < cfg.startFood; k++) p.food[FOOD[Math.floor(Math.random() * FOOD.length)]]++; });
  const bonusDeck = shuffle(BONUSES.map((b) => b.id));
  players.forEach((p, i) => { p.bonusChoices = bonusDeck.slice(i * 2, i * 2 + 2); if (p.isBot) { p.bonusId = botPickBonus(p.bonusChoices, p.hand); p.bonusChoices = []; } });
  const goalIds = shuffle(GOALS.map((g) => g.id)).slice(0, cfg.rounds);
  const anyHumanUnpicked = players.some((p) => !p.isBot && !p.bonusId);
  return {
    mode, players, deck, feeder: rollDice(5),
    round: 1, current: 0, turnsLeft: players.map(() => cfg.turns[1]),
    goalIds, swapUsed: false,
    phase: anyHumanUnpicked ? "bonus" : "play",
    log: [`New game — ${cfg.name}. Secret bonuses dealt. Round 1 goal: ${GOAL_MAP[goalIds[0]].label}.`],
  };
}

function forage(s: any, p: any, amount: number) { const g = emptyFood(); for (let k = 0; k < amount; k++) { if (s.feeder.length === 0) s.feeder = rollDice(5); const idx = Math.floor(Math.random() * s.feeder.length); const f = s.feeder[idx]; g[f]++; p.food[f]++; s.feeder.splice(idx, 1); } return g; }
function drawCards(s: any, p: any, amount: number) { let got = 0; for (let k = 0; k < amount; k++) { if (s.deck.length === 0) break; p.hand.push(s.deck.shift()); got++; } return got; }
function layEggs(p: any, amount: number) { let placed = 0, wasted = 0; for (let k = 0; k < amount; k++) { let target: any = null, fewest = Infinity; allSlots(p).forEach((sl: any) => { const cap = BIRD_MAP[sl.cardId].eggCap; if (sl.eggs < cap && sl.eggs < fewest) { fewest = sl.eggs; target = sl; } }); if (!target) { wasted = amount - placed; break; } target.eggs++; placed++; } return { placed, wasted }; }
const addFood = (acc: any, g: any) => FOOD.forEach((f) => (acc[f] += g[f]));

function doRow(s: any, habitat: string) {
  const p = s.players[s.current];
  const fg = emptyFood(); let cards = 0, eggs = 0, wasted = 0, tucked = 0, cached = 0; const hunts: string[] = [];
  if (habitat === "forest") addFood(fg, forage(s, p, 1));
  else if (habitat === "grassland") { const r = layEggs(p, 1); eggs += r.placed; wasted += r.wasted; }
  else cards += drawCards(s, p, 1);
  p.board[habitat].forEach((sl: any) => {
    const b = BIRD_MAP[sl.cardId];
    if (b.power.when !== "activate") return;
    if (b.power.type === "food") addFood(fg, forage(s, p, b.power.amount));
    else if (b.power.type === "draw") cards += drawCards(s, p, b.power.amount);
    else if (b.power.type === "egg") { const r = layEggs(p, b.power.amount); eggs += r.placed; wasted += r.wasted; }
    else if (b.power.type === "tuck") { if (s.deck.length > 0) { s.deck.shift(); sl.tucked = (sl.tucked || 0) + 1; tucked++; } }
    else if (b.power.type === "cache") { sl.cached = (sl.cached || 0) + b.power.amount; cached += b.power.amount; }
    else if (b.power.type === "hunt") { if (s.deck.length > 0) { const prey = s.deck.shift(); if (BIRD_MAP[prey].vp <= 3) { sl.tucked = (sl.tucked || 0) + 1; hunts.push(`caught ${BIRD_MAP[prey].name}`); } else hunts.push(`${BIRD_MAP[prey].name} escaped`); } }
  });
  const parts: string[] = [];
  const fsum = FOOD.filter((f) => fg[f]).map((f) => `${fg[f]}${FOOD_EMOJI[f]}`).join(" ");
  if (fsum) parts.push(`+${fsum}`);
  if (cards) parts.push(`+${cards} card${cards > 1 ? "s" : ""}`);
  if (eggs) parts.push(`+${eggs} egg${eggs > 1 ? "s" : ""}`);
  if (tucked) parts.push(`tucked ${tucked}`);
  if (cached) parts.push(`cached ${cached}`);
  if (hunts.length) parts.push(hunts.join("; "));
  if (wasted) parts.push(`${wasted} egg${wasted > 1 ? "s" : ""} lost — no room`);
  s.log.unshift(`${p.name} works the ${HABITAT_META[habitat as keyof typeof HABITAT_META].label}: ${parts.join(", ") || "nothing gained"}.`);
}

function doPlay(s: any, cardId: string) {
  const p = s.players[s.current];
  const b: Bird = BIRD_MAP[cardId];
  const chk = canDeploy(p, b);
  if (!chk.ok) return false;
  p.food = payCost(p.food, b.cost);
  if (chk.eggCost! > 0) removeEggs(p, chk.eggCost!);
  p.board[b.habitat].push({ cardId, eggs: 0, tucked: 0, cached: 0 });
  p.hand = p.hand.filter((id: string) => id !== cardId);
  let extra = chk.eggCost! > 0 ? ` (spent ${chk.eggCost} egg${chk.eggCost! > 1 ? "s" : ""})` : "";
  if (b.power.when === "play") {
    if (b.power.type === "food") { const g = forage(s, p, b.power.amount); extra += ` and forages ${FOOD.filter((f) => g[f]).map((f) => `${g[f]}${FOOD_EMOJI[f]}`).join(" ")}`; }
    else if (b.power.type === "draw") { extra += ` and draws ${drawCards(s, p, b.power.amount)}`; }
    else if (b.power.type === "egg") { const r = layEggs(p, b.power.amount); extra += ` and lays ${r.placed} egg${r.placed !== 1 ? "s" : ""}`; }
  }
  s.log.unshift(`${p.name} plays ${b.name} into the ${HABITAT_META[b.habitat].label}${extra}.`);
  return true;
}

function doSwap(s: any, receive: string) {
  const p = s.players[s.current];
  if (s.swapUsed || totalFood(p.food) < 2 || !FOOD.includes(receive as any)) return false;
  p.food = payCost(p.food, { type: "any", amount: 2 });
  p.food[receive]++;
  s.swapUsed = true;
  s.log.unshift(`${p.name} trades at the market: 2 food → 1 ${FOOD_EMOJI[receive as keyof typeof FOOD_EMOJI]}.`);
  return true;
}

function scoreGoal(s: any, goalId: string, round: number) {
  const goal = GOAL_MAP[goalId];
  const vals = s.players.map(goal.measure);
  const max = Math.max(...vals);
  const bonus = 2 + round;
  if (max <= 0) { s.log.unshift(`Round ${round} goal (${goal.label}): no one qualified.`); return; }
  const winners: string[] = [];
  s.players.forEach((p: any, i: number) => { if (vals[i] === max) { p.goalVP += bonus; winners.push(p.name); } });
  s.log.unshift(`Round ${round} goal — ${goal.label}: ${winners.join(" & ")} +${bonus} pt${bonus > 1 ? "s" : ""}.`);
}
function finalize(s: any) {
  s.players.forEach((p: any) => {
    const bv = birdVPof(p), ev = totalEggs(p), tv = tuckVP(p), cv = cacheVP(p);
    const bonusVP = p.bonusId ? BONUS_MAP[p.bonusId].measure(p) : 0;
    p.score = { birdVP: bv, eggVP: ev, goalVP: p.goalVP, tuckVP: tv, cacheVP: cv, bonusVP, total: bv + ev + p.goalVP + tv + cv + bonusVP };
  });
  const top = Math.max(...s.players.map((p: any) => p.score.total));
  s.players.forEach((p: any) => (p.score.winner = p.score.total === top));
  s.phase = "gameover";
  s.log.unshift("Season complete — bonuses revealed, final tallies below.");
}
function endTurn(s: any) {
  s.swapUsed = false;
  s.turnsLeft[s.current] = Math.max(0, s.turnsLeft[s.current] - 1);
  if (s.turnsLeft.every((t: number) => t === 0)) {
    scoreGoal(s, s.goalIds[s.round - 1], s.round);
    if (s.round < MODES[s.mode as ModeKey].rounds) {
      s.round += 1;
      s.turnsLeft = s.players.map(() => MODES[s.mode as ModeKey].turns[s.round]);
      s.current = 0;
      s.log.unshift(`— Round ${s.round} opens. Goal: ${GOAL_MAP[s.goalIds[s.round - 1]].label}. —`);
    } else finalize(s);
  } else {
    let n = (s.current + 1) % s.players.length;
    while (s.turnsLeft[n] === 0) n = (n + 1) % s.players.length;
    s.current = n;
  }
}

/**
 * Apply a validated action. Returns { state, ok }. Enforces seat/turn rules
 * server-side so a client cannot act out of turn or as another player.
 */
export function applyAction(state: any, action: Action): { state: any; ok: boolean; error?: string } {
  const s = clone(state);
  if (action.type === "pickBonus") {
    if (s.phase !== "bonus") return { state, ok: false, error: "not the bonus phase" };
    const p = s.players[action.actorSeat];
    if (!p || p.bonusId || !p.bonusChoices.includes(action.bonusId)) return { state, ok: false, error: "invalid bonus pick" };
    p.bonusId = action.bonusId; p.bonusChoices = [];
    if (s.players.every((pl: any) => pl.bonusId)) { s.phase = "play"; s.log.unshift("All bonuses chosen. Round 1 begins."); }
    return { state: s, ok: true };
  }
  if (s.phase !== "play") return { state, ok: false, error: "game is not in play" };
  if (action.actorSeat !== s.current) return { state, ok: false, error: "not your turn" };

  if (action.type === "swap") { if (!doSwap(s, action.receive)) return { state, ok: false, error: "cannot trade" }; return { state: s, ok: true }; }
  if (action.type === "play") { if (!doPlay(s, action.cardId)) return { state, ok: false, error: "cannot play that bird" }; endTurn(s); return { state: s, ok: true }; }
  if (action.type === "row") {
    if (!HABITATS.includes(action.habitat as any)) return { state, ok: false, error: "no such habitat" };
    doRow(s, action.habitat); endTurn(s); return { state: s, ok: true };
  }
  return { state, ok: false, error: "unknown action" };
}

// ---- BOT (server runs bots so you can play online solo / fill seats) ---
function powerValue(power: any, s: any) {
  const last = s.round >= MODES[s.mode as ModeKey].rounds;
  const w = power.type === "food" ? 1.0 : power.type === "draw" ? 0.85 : power.type === "egg" ? (last ? 1.4 : 1.0) : power.type === "tuck" ? 0.95 : power.type === "cache" ? 0.95 : 0.75;
  return (power.amount || 1) * w;
}
function botScoreBird(b: Bird, s: any, p: any) {
  const uses = (MODES[s.mode as ModeKey].rounds - s.round) * 2 + 1;
  const last = s.round >= MODES[s.mode as ModeKey].rounds;
  let v = b.vp + b.eggCap * 0.4;
  if (b.power.when === "activate") v += powerValue(b.power, s) * Math.max(1, uses) * 0.5;
  else if (b.power.when === "play") v += powerValue(b.power, s) * 0.9;
  v -= eggCostFor(p.board[b.habitat].length) * (last ? 1.0 : 0.55);
  return v;
}
function botScoreRow(s: any, p: any, habitat: string) {
  const last = s.round >= MODES[s.mode as ModeKey].rounds;
  let v = habitat === "wetland" ? 0.9 : 1.0;
  p.board[habitat].forEach((sl: any) => { const b = BIRD_MAP[sl.cardId]; if (b.power.when === "activate") v += powerValue(b.power, s); });
  if (habitat === "forest" && totalFood(p.food) < 2) v += 2.2;
  if (habitat === "wetland" && p.hand.length <= 1) v += 1.6;
  if (habitat === "grassland") { if (!hasEggRoom(p)) v -= 3; else if (last) v += 1.6; else if (totalEggs(p) === 0 && totalBirds(p) >= 1) v += 1.2; }
  return v;
}
export function chooseBotAction(s: any): Action {
  const p = s.players[s.current]; let best: any = null;
  p.hand.map((id: string) => BIRD_MAP[id]).filter((b: Bird) => canDeploy(p, b).ok).forEach((b: Bird) => { const v = botScoreBird(b, s, p); if (!best || v > best.v) best = { v, action: { type: "play", actorSeat: s.current, cardId: b.id } }; });
  HABITATS.forEach((h) => { const v = botScoreRow(s, p, h); if (!best || v > best.v) best = { v, action: { type: "row", actorSeat: s.current, habitat: h } }; });
  return best.action;
}
/** After a human move, auto-run any bot turns until it's a human's turn or the game ends. */
export function runBots(state: any): any {
  let s = state; let guard = 0;
  while (s.phase === "play" && s.players[s.current].isBot && guard++ < 200) {
    const r = applyAction(s, chooseBotAction(s));
    if (!r.ok) break;
    s = r.state;
  }
  return s;
}

// ======================================================================
// redact() — the privacy boundary. Given the full state and the seat of the
// requesting player, return a view that includes THAT player's hand and
// bonus, but only counts/booleans for everyone else. Secrets are revealed
// for all at gameover.
// ======================================================================
export function redact(state: any, viewerSeat: number) {
  const over = state.phase === "gameover";
  return {
    mode: state.mode,
    phase: state.phase,
    round: state.round,
    current: state.current,
    turnsLeft: state.turnsLeft,
    goalIds: state.goalIds,
    feeder: state.feeder,
    swapUsed: state.swapUsed,
    deckCount: state.deck.length,
    log: state.log.slice(0, 40),
    you: viewerSeat,
    players: state.players.map((p: any) => {
      const isMe = p.seat === viewerSeat;
      return {
        seat: p.seat,
        name: p.name,
        avatar: p.avatar,
        isBot: p.isBot,
        food: p.food,                       // food is public (sits on your mat)
        board: p.board,                     // played birds + eggs are public
        goalVP: p.goalVP,
        liveScore: birdVPof(p) + totalEggs(p) + p.goalVP + tuckVP(p) + cacheVP(p),
        handCount: p.hand.length,
        hand: isMe ? p.hand : undefined,               // SECRET unless it's you
        bonusChoices: isMe && !p.bonusId ? p.bonusChoices : undefined,
        bonusId: isMe || over ? p.bonusId : undefined, // SECRET until reveal
        bonusChosen: !!p.bonusId,
        score: over ? p.score : undefined,
      };
    }),
  };
}
