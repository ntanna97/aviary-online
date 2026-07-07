// ==========================================================================
// Aviary Online — edge function: start-match
// SELF-CONTAINED build for the Supabase dashboard (no local imports).
// Paste this whole file into the function's index.ts in the dashboard.
// ==========================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ---------- shared: cards.ts ----------
// ======================================================================
// cards.ts — shared definitions + pure helpers (no framework imports).
// Used verbatim by the edge functions (game authority) and copied to the
// client for rendering. One source of truth for the whole game.
// ======================================================================

export const HABITATS = ["forest", "grassland", "wetland"] as const;
export type Habitat = (typeof HABITATS)[number];

export const HABITAT_META: Record<Habitat, { label: string; verb: string }> = {
  forest: { label: "Forest", verb: "Forage" },
  grassland: { label: "Grassland", verb: "Lay eggs" },
  wetland: { label: "Wetland", verb: "Draw" },
};

export const FOOD = ["seed", "fish", "rodent", "fruit", "bug"] as const;
export type Food = (typeof FOOD)[number];
export const FOOD_EMOJI: Record<Food, string> = { seed: "🌾", fish: "🐟", rodent: "🐁", fruit: "🍒", bug: "🐛" };

export const SLOT_MAX = 5;
export const eggCostFor = (birdsAlready: number) => (birdsAlready === 0 ? 0 : birdsAlready <= 2 ? 1 : 2);

export const MODES = {
  rush: { key: "rush", name: "Quick flight", rounds: 2, turns: { 1: 6, 2: 5 } as Record<number, number>, startFood: 5, startHand: 6, blurb: "Two rounds, about ten minutes." },
  standard: { key: "standard", name: "Full season", rounds: 4, turns: { 1: 8, 2: 7, 3: 6, 4: 5 } as Record<number, number>, startFood: 3, startHand: 5, blurb: "Four rounds. Room to build a deep engine." },
} as const;
export type ModeKey = keyof typeof MODES;

export type Power =
  | { when: "none" }
  | { when: "activate" | "play"; type: "food" | "draw" | "egg" | "tuck" | "cache" | "hunt"; amount: number };

export interface Bird {
  id: string; name: string; habitat: Habitat;
  cost: { type: Food | "any"; amount: number };
  vp: number; eggCap: number; power: Power; flavor: string;
}

export const BIRDS: Bird[] = [
  { id: "f1", name: "Copper-Crowned Owl", habitat: "forest", cost: { type: "rodent", amount: 1 }, vp: 4, eggCap: 2, power: { when: "activate", type: "draw", amount: 1 }, flavor: "Hunts by the sound of one dry leaf." },
  { id: "f2", name: "Ashen Hawk", habitat: "forest", cost: { type: "any", amount: 2 }, vp: 5, eggCap: 1, power: { when: "activate", type: "food", amount: 1 }, flavor: "Circles high, never in a hurry." },
  { id: "f3", name: "Speckled Woodpecker", habitat: "forest", cost: { type: "bug", amount: 1 }, vp: 2, eggCap: 2, power: { when: "activate", type: "food", amount: 1 }, flavor: "A personal drum solo, all spring." },
  { id: "f4", name: "Rustwing Falcon", habitat: "forest", cost: { type: "rodent", amount: 2 }, vp: 6, eggCap: 2, power: { when: "activate", type: "egg", amount: 1 }, flavor: "The fastest thing in its own weather." },
  { id: "f5", name: "Hollow Thrush", habitat: "forest", cost: { type: "any", amount: 1 }, vp: 1, eggCap: 3, power: { when: "none" }, flavor: "Sings inside dead logs for the echo." },
  { id: "f6", name: "Midnight Kestrel", habitat: "forest", cost: { type: "bug", amount: 2 }, vp: 4, eggCap: 2, power: { when: "activate", type: "food", amount: 1 }, flavor: "Hovers like it's thinking it over." },
  { id: "f7", name: "Cinder Grouse", habitat: "forest", cost: { type: "seed", amount: 1 }, vp: 3, eggCap: 2, power: { when: "none" }, flavor: "Drums its wings to state the obvious." },
  { id: "f8", name: "Pinebark Creeper", habitat: "forest", cost: { type: "any", amount: 1 }, vp: 2, eggCap: 1, power: { when: "play", type: "draw", amount: 1 }, flavor: "Up one trunk, down the next." },
  { id: "f9", name: "Thistle Warbler", habitat: "forest", cost: { type: "fruit", amount: 1 }, vp: 3, eggCap: 3, power: { when: "none" }, flavor: "Small, quick, mildly offended." },
  { id: "f10", name: "Longshadow Vulture", habitat: "forest", cost: { type: "any", amount: 3 }, vp: 8, eggCap: 1, power: { when: "play", type: "food", amount: 2 }, flavor: "Arrives late, cleans up your mess." },
  { id: "f11", name: "Oakvault Jay", habitat: "forest", cost: { type: "seed", amount: 1 }, vp: 3, eggCap: 2, power: { when: "activate", type: "cache", amount: 1 }, flavor: "Buries acorns it will absolutely forget." },
  { id: "f12", name: "Bramble Butcherbird", habitat: "forest", cost: { type: "rodent", amount: 1 }, vp: 4, eggCap: 1, power: { when: "activate", type: "hunt", amount: 1 }, flavor: "Keeps its trophies on the thorns." },
  { id: "g1", name: "Goldenrod Sparrow", habitat: "grassland", cost: { type: "seed", amount: 1 }, vp: 2, eggCap: 2, power: { when: "none" }, flavor: "Cheerful, unimpressed by fame." },
  { id: "g2", name: "Meadow Lark", habitat: "grassland", cost: { type: "seed", amount: 1 }, vp: 2, eggCap: 3, power: { when: "activate", type: "egg", amount: 1 }, flavor: "Sings its territory into being." },
  { id: "g3", name: "Prairie Harrier", habitat: "grassland", cost: { type: "rodent", amount: 1 }, vp: 4, eggCap: 2, power: { when: "activate", type: "food", amount: 1 }, flavor: "Flies low, tilting like a kite." },
  { id: "g4", name: "Sunflower Finch", habitat: "grassland", cost: { type: "any", amount: 1 }, vp: 1, eggCap: 4, power: { when: "none" }, flavor: "Travels in a small argument." },
  { id: "g5", name: "Windrow Quail", habitat: "grassland", cost: { type: "seed", amount: 2 }, vp: 5, eggCap: 2, power: { when: "play", type: "food", amount: 1 }, flavor: "Explodes upward on principle." },
  { id: "g6", name: "Amber Pipit", habitat: "grassland", cost: { type: "fruit", amount: 1 }, vp: 2, eggCap: 3, power: { when: "activate", type: "draw", amount: 1 }, flavor: "Walks instead of hops, from dignity." },
  { id: "g7", name: "Tallgrass Bunting", habitat: "grassland", cost: { type: "any", amount: 2 }, vp: 4, eggCap: 3, power: { when: "activate", type: "egg", amount: 1 }, flavor: "Perches on the tallest stem it can bend." },
  { id: "g8", name: "Clover Dove", habitat: "grassland", cost: { type: "seed", amount: 1 }, vp: 2, eggCap: 2, power: { when: "activate", type: "egg", amount: 1 }, flavor: "Mourns nothing; that's just its name." },
  { id: "g9", name: "Russet Shrike", habitat: "grassland", cost: { type: "rodent", amount: 1 }, vp: 5, eggCap: 1, power: { when: "none" }, flavor: "Keeps a pantry on nearby thorns." },
  { id: "g10", name: "Wheatfield Crane", habitat: "grassland", cost: { type: "any", amount: 3 }, vp: 7, eggCap: 2, power: { when: "play", type: "draw", amount: 2 }, flavor: "Dances alone and means every step." },
  { id: "g11", name: "Granary Weaver", habitat: "grassland", cost: { type: "seed", amount: 1 }, vp: 2, eggCap: 2, power: { when: "activate", type: "tuck", amount: 1 }, flavor: "Braids the harvest into its walls." },
  { id: "g12", name: "Harvest Bustard", habitat: "grassland", cost: { type: "seed", amount: 2 }, vp: 5, eggCap: 2, power: { when: "activate", type: "cache", amount: 1 }, flavor: "Paces the rows like a landlord." },
  { id: "w1", name: "Marsh Kingfisher", habitat: "wetland", cost: { type: "fish", amount: 1 }, vp: 3, eggCap: 2, power: { when: "activate", type: "food", amount: 1 }, flavor: "Dives like a stone with a plan." },
  { id: "w2", name: "Reed Heron", habitat: "wetland", cost: { type: "fish", amount: 2 }, vp: 6, eggCap: 2, power: { when: "none" }, flavor: "So still the water forgets it." },
  { id: "w3", name: "Silt Sandpiper", habitat: "wetland", cost: { type: "bug", amount: 1 }, vp: 2, eggCap: 3, power: { when: "activate", type: "draw", amount: 1 }, flavor: "Runs from waves like it's personal." },
  { id: "w4", name: "Cattail Rail", habitat: "wetland", cost: { type: "any", amount: 1 }, vp: 1, eggCap: 3, power: { when: "none" }, flavor: "Thinner than its own alibi." },
  { id: "w5", name: "Brackish Tern", habitat: "wetland", cost: { type: "fish", amount: 1 }, vp: 3, eggCap: 2, power: { when: "activate", type: "egg", amount: 1 }, flavor: "Screams at the nest, fairly." },
  { id: "w6", name: "Duskwing Osprey", habitat: "wetland", cost: { type: "fish", amount: 2 }, vp: 7, eggCap: 1, power: { when: "play", type: "food", amount: 2 }, flavor: "Feet-first, and rarely misses." },
  { id: "w7", name: "Lagoon Egret", habitat: "wetland", cost: { type: "any", amount: 2 }, vp: 4, eggCap: 2, power: { when: "activate", type: "draw", amount: 1 }, flavor: "Wears its finest to go fishing." },
  { id: "w8", name: "Mudflat Plover", habitat: "wetland", cost: { type: "bug", amount: 1 }, vp: 2, eggCap: 4, power: { when: "none" }, flavor: "Fakes a broken wing for the chicks." },
  { id: "w9", name: "Backwater Grebe", habitat: "wetland", cost: { type: "any", amount: 1 }, vp: 2, eggCap: 3, power: { when: "activate", type: "draw", amount: 1 }, flavor: "Builds a nest that floats on purpose." },
  { id: "w10", name: "Tidewater Merganser", habitat: "wetland", cost: { type: "any", amount: 3 }, vp: 8, eggCap: 1, power: { when: "play", type: "draw", amount: 2 }, flavor: "Leads ducklings in a stubborn line." },
  { id: "w11", name: "Pondside Pelican", habitat: "wetland", cost: { type: "fish", amount: 1 }, vp: 3, eggCap: 1, power: { when: "activate", type: "tuck", amount: 1 }, flavor: "Files every catch under later." },
  { id: "w12", name: "Heronshadow Bittern", habitat: "wetland", cost: { type: "fish", amount: 1 }, vp: 4, eggCap: 2, power: { when: "activate", type: "hunt", amount: 1 }, flavor: "Poses as reeds. The reeds are armed." },
];
export const BIRD_MAP: Record<string, Bird> = Object.fromEntries(BIRDS.map((b) => [b.id, b]));

export interface Bonus { id: string; name: string; desc: string; measure: (p: any) => number; }
export const BONUSES: Bonus[] = [
  { id: "b1", name: "Forest Warden", desc: "2 pts per bird in your Forest", measure: (p) => p.board.forest.length * 2 },
  { id: "b2", name: "Prairie Steward", desc: "2 pts per bird in your Grassland", measure: (p) => p.board.grassland.length * 2 },
  { id: "b3", name: "Marsh Keeper", desc: "2 pts per bird in your Wetland", measure: (p) => p.board.wetland.length * 2 },
  { id: "b4", name: "Egg Baron", desc: "1 pt per 2 eggs on your birds", measure: (p) => Math.floor(totalEggs(p) / 2) },
  { id: "b5", name: "Trophy Watcher", desc: "3 pts per bird worth 6+ vp", measure: (p) => allSlots(p).filter((sl: any) => BIRD_MAP[sl.cardId].vp >= 6).length * 3 },
  { id: "b6", name: "Devoted Aviculturist", desc: "3 pts per bird at full egg capacity", measure: (p) => allSlots(p).filter((sl: any) => sl.eggs >= BIRD_MAP[sl.cardId].eggCap && BIRD_MAP[sl.cardId].eggCap > 0).length * 3 },
  { id: "b7", name: "Balanced Flock", desc: "6 pts if 2+ birds in every habitat, 12 if 3+", measure: (p) => (HABITATS.every((h) => p.board[h].length >= 3) ? 12 : HABITATS.every((h) => p.board[h].length >= 2) ? 6 : 0) },
  { id: "b8", name: "Small Wonders", desc: "2 pts per bird worth 2 vp or less", measure: (p) => allSlots(p).filter((sl: any) => BIRD_MAP[sl.cardId].vp <= 2).length * 2 },
];
export const BONUS_MAP: Record<string, Bonus> = Object.fromEntries(BONUSES.map((b) => [b.id, b]));

export interface Goal { id: string; label: string; measure: (p: any) => number; }
export const GOALS: Goal[] = [
  { id: "forest", label: "Most birds in Forest", measure: (p) => p.board.forest.length },
  { id: "grass", label: "Most birds in Grassland", measure: (p) => p.board.grassland.length },
  { id: "wet", label: "Most birds in Wetland", measure: (p) => p.board.wetland.length },
  { id: "eggs", label: "Most eggs laid", measure: (p) => totalEggs(p) },
  { id: "flock", label: "Largest flock overall", measure: (p) => totalBirds(p) },
  { id: "larder", label: "Most food stored", measure: (p) => totalFood(p.food) },
];
export const GOAL_MAP: Record<string, Goal> = Object.fromEntries(GOALS.map((g) => [g.id, g]));

// ---- pure helpers ----------------------------------------------------
export const emptyFood = () => ({ seed: 0, fish: 0, rodent: 0, fruit: 0, bug: 0 } as Record<Food, number>);
export const totalFood = (f: any) => FOOD.reduce((s, k) => s + f[k], 0);
export const allSlots = (p: any) => HABITATS.flatMap((h) => p.board[h]);
export const totalEggs = (p: any) => allSlots(p).reduce((s: number, sl: any) => s + sl.eggs, 0);
export const totalBirds = (p: any) => allSlots(p).length;
export const tuckVP = (p: any) => allSlots(p).reduce((s: number, sl: any) => s + (sl.tucked || 0), 0);
export const cacheVP = (p: any) => allSlots(p).reduce((s: number, sl: any) => s + (sl.cached || 0), 0);
export const hasEggRoom = (p: any) => allSlots(p).some((sl: any) => sl.eggs < BIRD_MAP[sl.cardId].eggCap);
export const birdVPof = (p: any) => allSlots(p).reduce((s: number, sl: any) => s + BIRD_MAP[sl.cardId].vp, 0);
export const liveScore = (p: any) => birdVPof(p) + totalEggs(p) + p.goalVP + tuckVP(p) + cacheVP(p);
export const costLabel = (cost: any) => (cost.type === "any" ? `${cost.amount} any` : `${cost.amount} ${FOOD_EMOJI[cost.type as Food]}`);

export function canAffordFood(food: any, cost: any) { return cost.type === "any" ? totalFood(food) >= cost.amount : food[cost.type] >= cost.amount; }
export function canDeploy(p: any, b: Bird): { ok: boolean; why?: string; eggCost?: number } {
  const count = p.board[b.habitat].length;
  if (count >= SLOT_MAX) return { ok: false, why: "habitat full" };
  if (!canAffordFood(p.food, b.cost)) return { ok: false, why: "not enough food" };
  if (totalEggs(p) < eggCostFor(count)) return { ok: false, why: "needs an egg" };
  return { ok: true, eggCost: eggCostFor(count) };
}
export function powerText(power: Power): string | null {
  if (power.when === "none") return null;
  const head = power.when === "activate" ? "Each action here" : "When played";
  const eff =
    power.type === "food" ? `forage ${power.amount}` :
    power.type === "draw" ? `draw ${power.amount}` :
    power.type === "egg" ? `lay ${power.amount} egg${power.amount > 1 ? "s" : ""}` :
    power.type === "tuck" ? "tuck a card (1 vp each)" :
    power.type === "cache" ? "cache a food (1 vp each)" :
    "hunt: tuck small prey";
  return `${head}: ${eff}`;
}

// ---------- shared: gameCore.ts ----------
// ======================================================================
// gameCore.ts — the authoritative game engine. Runs ONLY on the server
// (edge functions). Clients never see this state directly; they receive a
// redacted per-seat view from redact(). That is what makes hidden
// information actually hidden: opponents' hands and bonus cards never leave
// the server.
// ======================================================================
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

// ---------- shared: util.ts ----------
// Shared helpers for all edge functions.

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export const json = (payload: unknown, status = 200) =>
  new Response(JSON.stringify(payload), { status, headers: { ...cors, "Content-Type": "application/json" } });

export function admin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );
}

/** Resolve the caller from their JWT, or null. */
export async function caller(req: Request) {
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return null;
  const { data } = await admin().auth.getUser(jwt);
  return data?.user ?? null;
}

export function roomCode() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no confusable chars
  let c = "";
  for (let i = 0; i < 5; i++) c += alphabet[Math.floor(Math.random() * alphabet.length)];
  return c;
}

/**
 * Persist the authoritative state and recompute every player's redacted
 * view. Bot seats have no user_id, so they get no view row. This is the
 * only place views are written — the redaction boundary lives here.
 */
export async function saveStateAndViews(db: any, matchId: string, state: any) {
  const { data: sv } = await db.from("match_state").select("version").eq("match_id", matchId).maybeSingle();
  const version = (sv?.version ?? 0) + 1;
  await db.from("match_state").upsert({ match_id: matchId, state, version, updated_at: new Date().toISOString() });

  const rows = state.players
    .filter((p: any) => p.userId)
    .map((p: any) => ({
      match_id: matchId,
      user_id: p.userId,
      seat: p.seat,
      view: redact(state, p.seat),
      version,
      updated_at: new Date().toISOString(),
    }));
  if (rows.length) await db.from("player_views").upsert(rows);

  if (state.phase === "gameover") await db.from("matches").update({ status: "done" }).eq("id", matchId);
  return version;
}

// ---------- function: start-match ----------
// Host starts the match: build the authoritative game, write state + views.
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
  await db.from("matches").update({ status: "active" }).eq("id", matchId);
  await saveStateAndViews(db, matchId, state);
  return json({ ok: true });
});
