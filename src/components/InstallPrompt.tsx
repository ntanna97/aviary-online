"use client";
import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import type { Theme } from "@/lib/theme";

const KEY = "aviary:installDismissed";

/**
 * Offers "Add to home screen". Chromium browsers fire beforeinstallprompt,
 * which we hold on to and replay from a button. iOS Safari has no such
 * event, so there we show the Share → Add to Home Screen hint instead.
 */
export default function InstallPrompt({ t }: { t: Theme }) {
  const [evt, setEvt] = useState<any>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === "1"; } catch {}
    if (standalone || dismissed) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
    setIos(isIos);
    if (isIos) setHidden(false);
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e); setHidden(false); };
    const onInstalled = () => setHidden(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (hidden) return null;
  const dismiss = () => { setHidden(true); try { localStorage.setItem(KEY, "1"); } catch {} };
  async function install() {
    if (!evt) return;
    evt.prompt();
    await evt.userChoice.catch(() => null);
    setEvt(null); setHidden(true);
  }

  return (
    <div className="flex items-center gap-3 rounded-3xl p-4 mb-4" style={{ background: t.surfaceAlt }}>
      {ios ? <Share size={18} style={{ color: t.brand }} /> : <Download size={18} style={{ color: t.brand }} />}
      <div className="flex-1 text-sm">
        {ios
          ? <>Install Aviary: tap <b>Share</b>, then <b>Add to Home Screen</b>.</>
          : <>Install Aviary for full-screen play and offline solo games.</>}
      </div>
      {!ios && <button onClick={install} className="rounded-xl px-3 py-1.5 text-sm disp" style={{ background: t.brand, color: t.dark ? t.bg : "#fff" }}>Install</button>}
      <button onClick={dismiss} aria-label="Dismiss" style={{ color: t.sub }}><X size={16} /></button>
    </div>
  );
}
