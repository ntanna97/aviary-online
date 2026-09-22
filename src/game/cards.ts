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
