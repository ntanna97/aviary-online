# Deploying the edge functions WITHOUT the CLI (dashboard method)

The files in `functions/<name>/index.ts` are **generated** by
`npm run bundle:functions` from `src/game/*.ts` and `supabase/src/*.ts`.
Edit those sources, re-bundle, then paste the regenerated files as below.
(With the CLI you can also just `supabase functions deploy <name>`.)

Your Mac can't run the Supabase CLI (macOS too old), so use these four
**self-contained** files (`functions/<name>/index.ts`) instead. Each one already has all the shared game
code inlined — there are no local imports to wire up. Paste one file per
function and you're done.

These files were syntax-checked and functionally tested before delivery: the
inlined game logic passes the same redaction + turn-enforcement suite as the
original source, so opponents' hands and secret bonuses stay hidden.

## Do this once per function (4 total)

In the Supabase dashboard:

1. Left sidebar → **Edge Functions** → **Create a function** (or "Deploy a new
   function" → "Via Editor").
2. Name it **exactly** one of these (names must match — the app calls them by
   these names):
   - `create-match`
   - `join-match`
   - `start-match`
   - `game-action`
3. The editor opens with a starter `index.ts`. Select all (Cmd+A), delete it.
4. Open the matching file (e.g. `functions/create-match/index.ts`), copy the
   **entire** contents, paste into the editor.
5. Click **Deploy** (or **Save and deploy**).
6. Repeat for the other three.

That's it. No terminal, no CLI, no login command.

## Notes

- The function **name** in the dashboard must match the filename here (minus
  `.ts`). The app invokes `create-match`, `join-match`, `start-match`,
  `game-action` by those exact strings.
- Each function automatically has access to `SUPABASE_URL` and
  `SUPABASE_SERVICE_ROLE_KEY` — Supabase injects them. You don't set anything.
- If the dashboard asks about "verify JWT" / auth settings, the default is
  fine; the functions check the caller's token themselves.
- After deploying all four, go back to your app (localhost or Vercel) and play.
  If a function errors, open **Edge Functions → [name] → Logs** to see why.

## Which file is which

| Dashboard function name | Paste this file      |
|-------------------------|----------------------|
| `create-match`          | `functions/create-match/index.ts` |
| `join-match`            | `functions/join-match/index.ts`   |
| `start-match`           | `functions/start-match/index.ts`  |
| `game-action`           | `functions/game-action/index.ts`  |
