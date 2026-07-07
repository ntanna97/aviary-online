"use client";
import BirdArt from "./BirdArt";
import { powerText, costLabel, FOOD_EMOJI, type Bird } from "@/game/cards";
import type { Theme } from "@/lib/theme";

export default function BirdPlate({ bird, t, size = "md", selected, affordable = true, onClick }:
  { bird: Bird; t: Theme; size?: "sm"|"md"|"lg"; selected?: boolean; affordable?: boolean; onClick?: () => void }) {
  const pt = powerText(bird.power);
  const eng = bird.power.when === "activate";
  const artSize = size === "lg" ? 96 : size === "sm" ? 46 : 66;
  return (
    <button onClick={onClick} disabled={!onClick} className="plate text-left rounded-2xl overflow-hidden w-full"
      style={{ background: t.card, color: t.cardInk, opacity: affordable ? 1 : 0.5, cursor: onClick ? "pointer" : "default",
        outline: selected ? `2px solid ${t.brand}` : `1px solid ${t.line}`, boxShadow: selected ? `0 10px 22px ${t.shadow}` : `0 2px 8px ${t.shadow}` }}>
      <div className="flex items-center justify-center py-3" style={{ background: `${(t as any)[bird.habitat]}14` }}>
        <BirdArt bird={bird} size={artSize} t={t} />
      </div>
      <div className="p-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="mono text-[10px] px-1.5 py-0.5 rounded-full" style={{ background: (t as any)[bird.habitat], color: "#fff" }}>{bird.habitat}</span>
          <span className="mono text-xs font-semibold">{bird.vp} vp</span>
        </div>
        <div className="disp text-[15px] leading-tight mb-1.5">{eng ? "⚡ " : ""}{bird.name}</div>
        <div className="mono text-[11px] mb-1" style={{ color: t.sub }}>{costLabel(bird.cost)} · 🥚 {bird.eggCap}</div>
        {pt && <div className="text-[11px] leading-snug mb-1" style={{ color: eng ? (t as any)[bird.habitat] : t.sub, fontStyle: "italic" }}>{pt}</div>}
        <div className="text-[11px] leading-snug" style={{ color: t.sub, fontStyle: "italic" }}>{bird.flavor}</div>
      </div>
    </button>
  );
}
