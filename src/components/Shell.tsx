"use client";
import { Feather, WifiOff } from "lucide-react";
import ThemeSwitch from "./ThemeSwitch";
import { useOnline } from "@/lib/hooks";
import type { Theme, ThemeKey } from "@/lib/theme";

/** Page chrome: logo, theme switch, offline notice. */
export default function Shell({ t, k, setK, width = 560, right, children }:
  { t: Theme; k?: ThemeKey; setK?: (k: ThemeKey) => void; width?: number; right?: React.ReactNode; children: React.ReactNode }) {
  const online = useOnline();
  return (
    <main style={{ background: t.bg, color: t.text, minHeight: "100dvh" }}>
      <div className="wrap safe" style={{ maxWidth: width }}>
        <header className="flex items-center justify-between gap-3 mb-6">
          <a href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl flex items-center justify-center" style={{ background: t.brand }}><Feather size={18} color={t.dark ? t.bg : "#fff"} /></div>
            <span className="disp text-2xl">Aviary</span>
          </a>
          <div className="flex items-center gap-3">
            {right}
            {setK && k && <ThemeSwitch t={t} activeKey={k} onPick={setK} />}
          </div>
        </header>
        {!online && (
          <div className="flex items-center gap-2 rounded-2xl px-4 py-2.5 mb-5 text-sm" style={{ background: t.surfaceAlt, color: t.sub }}>
            <WifiOff size={15} className="shrink-0" />
            <span>You’re offline. Online games reconnect when you’re back; <a href="/solo" className="underline" style={{ color: t.brand }}>solo play</a> works now.</span>
          </div>
        )}
        {children}
      </div>
    </main>
  );
}
