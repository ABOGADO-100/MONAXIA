# MONAXIA leaderboard backend

This folder contains the Supabase database schema and Edge Function for the network ranking.

## Setup

1. Create a Supabase project.
2. Run `leaderboard.sql` in the SQL editor.
3. Deploy the Edge Function at `functions/leaderboard/index.ts`.
4. Set the frontend endpoint in `js/leaderboard.config.js` to the deployed function URL.
5. Set `enabled:true`.

The service-role key is used only by the Edge Function and must never be placed in the GitHub Pages frontend.

The current ranking is Endless Mode only and is sorted by highest reached wave. The browser submits a nickname, wave, mode, build, and client version. The server validates the basic payload before inserting it.

For a stronger anti-cheat system, add a server-issued run token and server-side run progression verification before public release.
