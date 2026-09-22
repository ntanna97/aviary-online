# Running Aviary locally

```bash
cp .env.example .env.local     # fill in your Supabase URL + anon key
scripts/dev.sh                 # → http://localhost:3000
```

That's it. First run installs dependencies (~30s); after that it starts in a
couple of seconds.

```bash
scripts/dev.sh --port 3001     # different port
scripts/dev.sh build           # production build only
scripts/dev.sh start           # build, then serve the production output
node scripts/smoke.js          # drive it in a phone-sized browser (see below)
```

## Why there is a script at all

Every source file in this repo sits at the **top level** — that is what the
GitHub "Add files via upload" flow produces. Next.js cannot run that layout:
`page.tsx` imports `@/lib/supabaseClient`, which has to resolve to
`src/lib/supabaseClient.ts`. On top of that the repo's `package.json` is the
one belonging to the **Next.js framework itself** (`"name": "next"`), which
came along with the upload — it has no `next build` script and none of the
app's dependencies, so `npm install && npm run dev` in this directory does
nothing useful.

`scripts/dev.sh` bridges that gap without changing how you upload files. It
copies the flat sources into the folder layout the imports describe, under
`.dev/`, writes a real `package.json` there, and runs Next against it. `.dev/`
is gitignored and disposable — delete it any time.

| Top-level file | Lands at |
|---|---|
| `layout.tsx`, `manifest.ts`, `globals.css` | `.dev/src/app/` |
| `page.tsx` | `.dev/src/app/lobby/[code]/page.tsx` |
| `theme.ts`, `hooks.ts`, `api.ts`, `supabaseClient.ts` | `.dev/src/lib/` |
| `ThemeSwitch.tsx`, `BirdArt.tsx`, `BirdPlate.tsx` | `.dev/src/components/` |
| `cards.ts` | `.dev/src/game/` |
| `public/` and the four config files | `.dev/` root |

**Re-run the script after editing a top-level file** — it re-syncs in about a
second. (Editing the copies under `.dev/` works for a quick experiment, but
they are overwritten on the next run.)

### What is deliberately left out

`gameCore.ts`, `util.ts`, `index.ts`, `create-match.ts`, `join-match.ts`,
`start-match.ts` and `game-action.ts` are **Deno edge functions**. They use
`Deno.env`, `https://` imports and `./cards.ts` specifiers, none of which
webpack can resolve. They run inside Supabase — see `README-DASHBOARD.md` for
how they get deployed.

### The home page

`/` is not in this repo, only the lobby is. The script generates a labelled
placeholder so `/` and the manifest's `start_url` resolve while you are
testing. Drop your real home page in at the top level as **`home-page.tsx`**
and the script uses that instead.

## Two things that will bite you

**Pin TypeScript to 5.x.** Next 14 cannot read a `tsconfig.json` through
TypeScript 7, and it fails *silently* — the `@/*` path aliases are dropped and
every `@/lib/...` import dies with "Module not found", with nothing pointing at
the real cause. A bare `npm i typescript` resolves to 7.x today. `dev.sh` pins
`5.6.3`; leave it pinned.

**`next@14.2.5` has a published security advisory**
(<https://nextjs.org/blog/security-update-2025-12-11>) — npm warns on every
install. Upgrading is out of scope here but worth scheduling.

## Checking the installed-app behaviour

`scripts/smoke.js` drives a running instance in an iPhone-sized Chromium and
asserts the things that only break once the app is on a home screen: the
manifest and Apple meta tags, that every icon resolves, that the lobby has an
in-app way home (installed, there is no Safari back button), that the
full-height shell tracks the real viewport instead of `100vh`, and that
switching themes repaints `<html>` and not just `<main>`.

```bash
npm i -D playwright && npx playwright install chromium
scripts/dev.sh &
node scripts/smoke.js
```

It writes screenshots to `scripts/shots/` (gitignored) and exits non-zero on
the first failure, so it works as a pre-deploy gate.

It cannot check everything: `env(safe-area-inset-*)` is zero in a desktop
browser no matter how the viewport is sized, so the notch and home-indicator
padding only proves itself on a real iPhone. `README-PWA.md` has that
checklist.
