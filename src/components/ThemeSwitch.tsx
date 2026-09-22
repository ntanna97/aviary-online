"use client";
import { Palette } from "lucide-react";
import { THEMES, type ThemeKey, type Theme } from "@/lib/theme";

export default function ThemeSwitch({ t, activeKey, onPick }: { t: Theme; activeKey: ThemeKey; onPick: (k: ThemeKey) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <Palette size={14} style={{ color: t.sub }} />
      {(Object.entries(THEMES) as [ThemeKey, Theme][]).map(([k, tt]) => (
        <button key={k} onClick={() => onPick(k)} title={tt.name} aria-label={`${tt.name} theme`}
          className="w-6 h-6 rounded-full" style={{ background: tt.bg, border: activeKey === k ? `2px solid ${t.brand}` : `1px solid ${t.line}`, boxShadow: `inset 0 0 0 3px ${tt.brand}` }} />
      ))}
    </div>
  );
}
