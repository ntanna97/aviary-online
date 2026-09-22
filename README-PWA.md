# Installing Aviary to the iPhone home screen

This pass makes Aviary an installable PWA. **No service worker** — install and
standalone behaviour only, so there is nothing to cache-bust while you verify it.

## Where each file goes

This repo is a flat upload, so the source files sit next to each other rather
than in the folder layout the app actually uses. The imports (`@/lib/…`,
`@/components/…`, `@/game/…`) say where each one belongs:

| File in this repo      | Destination in the app |
|------------------------|------------------------|
| `manifest.ts`  **new** | `src/app/manifest.ts`  |
| `layout.tsx`           | `src/app/layout.tsx`   |
| `globals.css`          | `src/app/globals.css`  |
| `page.tsx`             | `src/app/lobby/[code]/page.tsx` |
| `hooks.ts`             | `src/lib/hooks.ts`     |
| `public/icons/*.png` **new** | `public/icons/` (already correct — `public/` is project root) |

Next serves `src/app/manifest.ts` at `/manifest.webmanifest`; nothing needs to
be registered and no link tag has to be written by hand.

## What it sets

**Manifest** (`manifest.ts`) — `id`/`start_url`/`scope` all `/`, `display:
"standalone"`, and `background_color`/`theme_color` `#FBFAF7`, the `bg` of the
default light "Aviary" theme in `lib/theme.ts`. Icons: 192, 512, and a 512
`maskable`.

**Apple bits** (`layout.tsx`) — the manifest does not cover these; iOS only
reads meta/link tags:

- `<link rel="apple-touch-icon" sizes="180x180">` → `/icons/apple-touch-icon.png`.
  That PNG is deliberately **opaque RGB with square corners** — iOS rounds it
  itself and renders any transparency as black.
- `apple-mobile-web-app-capable: yes` (launches without Safari chrome)
- `apple-mobile-web-app-title: Aviary` (the label under the icon)
- `apple-mobile-web-app-status-bar-style: default` — dark status-bar text,
  which is what the light theme needs. If you ever switch to
  `black-translucent`, the page paints *under* the notch; the safe-area padding
  below already handles that case.
- `viewport-fit=cover` so the page may use the full screen.

Pinch-zoom is intentionally left enabled (no `maximum-scale=1`); disabling it
is an accessibility regression and is not needed for the install flow.

**Standalone layout** (`globals.css`, `page.tsx`, `hooks.ts`)

- `.app-shell { min-height: 100vh; min-height: 100dvh; }` replaces the inline
  `minHeight: "100vh"` in the lobby. `100vh` on iOS measures the viewport with
  the toolbar collapsed, so full-height screens overflow by the toolbar height.
  The `100vh` line stays as the fallback for browsers without `dvh`.
- `.wrap` adds `env(safe-area-inset-*)` to its existing padding, so headers
  clear the notch and content clears the home indicator. The insets are `0`
  off-iPhone, so nothing changes elsewhere.
- `.safe-top` / `.safe-bottom` / `.safe-x` / `.dock` are opt-in helpers for
  anything outside `.wrap`. A bottom bar should be `.dock` (or carry
  `.safe-bottom`) or it will sit under the home indicator. Each reads a
  `--pad-*` custom property for its own padding, e.g.
  `<nav className="dock" style={{ ["--pad-bottom" as any]: "14px" }}>`.
- `useTheme()` now mirrors the active theme onto `<html>` — `background-color`,
  `color-scheme`, and the `theme-color` meta. Installed, there is no browser
  chrome hiding the gaps: the status-bar strip and the rubber-band overscroll
  area both show the `<html>` background, not `<main>`'s, so the dark themes
  flashed white without this.

## Navigation without a back button — what to check

Nothing in the uploaded code calls `history.back()`, `router.back()`, or opens
a `target="_blank"` link, so nothing breaks outright when Safari's chrome
disappears. Three things still need a look on the pages that are not in this
upload (`/`, `/game/[code]`, the join flow):

1. **`/game/[code]` is entered with `router.replace()`** (`page.tsx` lines 30 and 38),
   which *overwrites* the lobby history entry instead of pushing a new one.
   Installed, there is no back button and now no history entry either — if the
   game screen has no "leave game" or home affordance of its own, the player is
   stranded there until they force-quit. This is the one real gap. Either give
   the game screen the same `Shell` header (its logo links home) or switch to
   `router.push()`.
2. **Every screen needs the header's home link.** In the lobby it is the only
   way out, so it is now a `next/link` with an `aria-label` — a client
   transition rather than a full document reload. Copy that pattern.
3. **Sign-in.** If the home page signs in with a Supabase magic link, tapping
   that link in Mail opens **Safari**, not the installed app — the session
   lands in Safari's storage and the installed copy stays signed out. Verify
   this end to end from the home screen icon. An OTP code typed into the app,
   or an in-app redirect, avoids the split.

## Verifying on the phone

1. Deploy the branch; open the preview URL in **Safari** (Chrome on iOS cannot
   install).
2. Share → **Add to Home Screen**. The sheet should show the bird icon and the
   name "Aviary".
3. Launch from the icon: no address bar, no toolbar, status bar text readable,
   the header clear of the notch and nothing clipped at the bottom.
4. Rotate, and check the landscape notch side — `.wrap` picks up the left/right
   insets.
5. Switch themes; the status-bar strip and overscroll bounce should follow the
   theme rather than stay white.

Icons are regenerated by `make_icons.py` if the palette ever changes.
