"use client";
import type { Bird } from "@/game/cards";
import type { Theme } from "@/lib/theme";

function motifFor(b: Bird) {
  const n = b.name.toLowerCase();
  if (/hawk|falcon|kestrel|osprey|owl|vulture|harrier|shrike|butcherbird|bittern/.test(n)) return "raptor";
  if (/heron|egret|crane|plover|sandpiper|rail|pipit|bustard/.test(n)) return "wader";
  if (/merganser|grebe|dove|quail|grouse|pelican/.test(n)) return "duck";
  if (/tern|kingfisher|lark|warbler|jay/.test(n)) return "flyer";
  return "songbird";
}
const EYE = "#20201C", BEAK = "#E8A44D", WING = "rgba(0,0,0,.14)", BELLY = "rgba(255,255,255,.42)";

export default function BirdArt({ bird, size = 64, t }: { bird: Bird; size?: number; t: Theme }) {
  const c = (t as any)[bird.habitat];
  const motif = motifFor(bird);
  const common = { width: size, height: size, viewBox: "0 0 48 48", xmlns: "http://www.w3.org/2000/svg" };
  if (motif === "raptor") return (<svg {...common}><path d="M8 27 L1 22 L3 28 L1 34 L9 30 Z" fill={c}/><ellipse cx="22" cy="28" rx="14" ry="12" fill={c}/><ellipse cx="20" cy="31" rx="9" ry="7.5" fill={BELLY}/><path d="M17 24 Q24 30 31 26 Q24 35 15 32 Z" fill={WING}/><circle cx="34" cy="18" r="9" fill={c}/><path d="M42 16 L47 18 L43 20 Q40.5 21.5 42 18 Z" fill={BEAK}/><circle cx="36" cy="16.5" r="1.7" fill={EYE}/><line x1="19" y1="39" x2="19" y2="45" stroke={EYE} strokeWidth="1.6" strokeLinecap="round"/><line x1="25" y1="39" x2="25" y2="45" stroke={EYE} strokeWidth="1.6" strokeLinecap="round"/></svg>);
  if (motif === "wader") return (<svg {...common}><line x1="20" y1="27" x2="18" y2="45" stroke={EYE} strokeWidth="1.5" strokeLinecap="round"/><line x1="27" y1="27" x2="29" y2="45" stroke={EYE} strokeWidth="1.5" strokeLinecap="round"/><ellipse cx="23" cy="24" rx="12" ry="7" fill={c}/><ellipse cx="21" cy="26" rx="7" ry="4" fill={BELLY}/><path d="M31 22 Q34 12 36 8" stroke={c} strokeWidth="4.5" fill="none" strokeLinecap="round"/><circle cx="36" cy="8" r="4.5" fill={c}/><path d="M40 7.5 L48 9 L40 10.5 Z" fill={BEAK}/><circle cx="37.5" cy="7.5" r="1.4" fill={EYE}/></svg>);
  if (motif === "duck") return (<svg {...common}><path d="M9 27 L3 25 L7 31 Z" fill={c}/><ellipse cx="23" cy="29" rx="15" ry="9" fill={c}/><ellipse cx="20" cy="31" rx="9" ry="6" fill={BELLY}/><path d="M16 26 Q23 31 30 27 Q23 34 15 32 Z" fill={WING}/><circle cx="36" cy="22" r="6.5" fill={c}/><ellipse cx="44" cy="23" rx="4.5" ry="2.2" fill={BEAK}/><circle cx="37.5" cy="21" r="1.5" fill={EYE}/><path d="M4 39 H44" stroke={c} strokeWidth="1.6" opacity=".35" strokeLinecap="round"/></svg>);
  if (motif === "flyer") return (<svg {...common}><path d="M22 23 Q7 12 2 23 Q11 23 21 29 Z" fill={c}/><path d="M26 23 Q41 12 46 23 Q37 23 27 29 Z" fill={c}/><path d="M22 24 Q9 16 4 23 Q12 22 21 27 Z" fill={WING}/><ellipse cx="24" cy="27" rx="5.5" ry="9" fill={c}/><circle cx="24" cy="16" r="5" fill={c}/><path d="M28 15 L33 16 L28 17.5 Z" fill={BEAK}/><circle cx="25.5" cy="15" r="1.4" fill={EYE}/></svg>);
  return (<svg {...common}><path d="M9 25 L2 21 L5 29 Z" fill={c}/><ellipse cx="22" cy="28" rx="13" ry="11" fill={c}/><ellipse cx="20" cy="31" rx="8" ry="7" fill={BELLY}/><path d="M17 24 Q23 30 29 26 Q23 34 15 32 Z" fill={WING}/><circle cx="33" cy="18" r="8" fill={c}/><path d="M40 17.5 L46 19.5 L40 21.5 Z" fill={BEAK}/><circle cx="35" cy="16.8" r="1.6" fill={EYE}/><line x1="20" y1="38.5" x2="20" y2="44" stroke={EYE} strokeWidth="1.5" strokeLinecap="round"/><line x1="25" y1="38.5" x2="25" y2="44" stroke={EYE} strokeWidth="1.5" strokeLinecap="round"/></svg>);
}
