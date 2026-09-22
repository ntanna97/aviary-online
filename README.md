# Aviary Online

A calm bird engine-builder for 2–4 players, one phone each — or solo against
bots, fully offline. Installable as a PWA.

## Stack

- **Next.js 14 (app router) + Tailwind** — the client, in `src/`
- **Supabase** — anonymous auth, Postgres + RLS, Realtime, and four edge
  functions that are the only game authority (`supabase/`)

## Layout

```
src/
  app/                  pages: / (home), /lobby/[code], /game/[code], /solo, /offline
  components/           GameTable (the whole play surface), BirdPlate, BirdArt, Shell, …
  game/cards.ts         cards, bonuses, goals, pure helpers  ┐ single source of truth,
  game/gameCore.ts      engine, bots, redact()              ┘ shared by server + solo mode
  lib/                  Supabase client, edge-function API, hooks, themes
public/
  sw.js                 service worker (offline shell + solo play)
  icons/                PWA icons (regenerate: npm run icons)
supabase/
  schema.sql            tables + RLS (run once in the SQL editor)
  src/*.ts              edge function handlers + shared util
  functions/*/index.ts  GENERATED self-contained bundles (npm run bundle:functions)
```

## Setup

1. Create a Supabase project. In the SQL editor, run `supabase/schema.sql`.
2. **Authentication → Sign In / Providers → enable "Anonymous sign-ins".**
   Players join as guests; nobody needs an email.
3. Deploy the four edge functions — see [`supabase/README.md`](supabase/README.md).
4. Copy `.env.example` to `.env.local` and fill in the project URL + anon key.
5. `npm install && npm run dev`

Deploying to Vercel: import the repo and set the same two `NEXT_PUBLIC_*`
env vars.

## How the privacy model works

The full game state lives in `match_state`, which no client can read. After
every move an edge function writes one **redacted** snapshot per player to
`player_views` (your hand and bonus, only counts for everyone else), and RLS
lets you read only your own row — so a phone never receives another player's
secrets. See the comments in `supabase/schema.sql` and `redact()`.

## PWA

- Installable (manifest + icons; iOS gets an "Add to Home Screen" hint).
- The service worker precaches `/`, `/solo`, `/offline` **and the JS/CSS they
  reference**, so solo play works offline even if `/solo` was never opened.
- Online games need a connection; the game page re-syncs when the app comes
  back to the foreground or the network returns.
- The worker only registers in production builds (`npm run build && npm start`).
  Bump `VERSION` in `public/sw.js` to force clients onto a fresh cache.

## Editing the game

Change `src/game/*.ts` or `supabase/src/*.ts`, then run
`npm run bundle:functions` and redeploy the functions. `npm run check:functions`
fails if a bundle is stale.
