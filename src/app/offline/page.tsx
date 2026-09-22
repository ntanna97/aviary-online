"use client";
import { WifiOff } from "lucide-react";
import Shell from "@/components/Shell";
import { useTheme } from "@/lib/hooks";

// Served by the service worker when a page isn't cached and there's no network.
export default function Offline() {
  const { theme: t, key, setKey } = useTheme();
  return (
    <Shell t={t} k={key} setK={setKey}>
      <div className="rounded-3xl p-6 text-center" style={{ background: t.surface, border: `1px solid ${t.line}` }}>
        <WifiOff size={28} className="mx-auto mb-3" style={{ color: t.sub }} />
        <h1 className="disp text-2xl mb-2">No connection</h1>
        <p className="mb-5" style={{ color: t.sub }}>Online games need the internet. You can still play a solo game against bots.</p>
        <a href="/solo" className="inline-block rounded-xl px-5 py-2.5 disp" style={{ background: t.brand, color: t.dark ? t.bg : "#fff" }}>Play solo</a>
      </div>
    </Shell>
  );
}
