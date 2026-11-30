# MONAXIA Network Leaderboard API

The game is hosted as a static site, so score storage must be provided by a small HTTPS API.

## Endpoints

### GET /leaderboard?limit=100&playerId=<stable-player-id>

Response:

```json
{
  "scores": [
    {"name":"PLAYER","wave":42},
    {"name":"MONAXIA","wave":35}
  ]
}
```

The client also accepts a bare JSON array.

### POST /leaderboard

Request:

```json
{
  "name":"PLAYER",
  "wave":42,
  "mode":"endless",
  "build":"standard",
  "version":"1"
}
```

Response can be any successful JSON response.

## Security requirements

The browser must never contain a server write secret. The API should:

1. validate and sanitize the nickname;
2. validate that wave is a non-negative integer;
3. cap nickname length at 16 characters;
4. rate-limit submissions;
5. sort by wave descending;
6. use server-side timestamps;
7. reject malformed requests;
8. return only public leaderboard fields.

For a production leaderboard, do not trust the browser as an authoritative anti-cheat source. A later revision can add a server-issued run token and periodic score verification.

## Current client configuration

Edit `js/leaderboard.config.js`:

```js
window.MONAXIA_LEADERBOARD_CONFIG={
  enabled:true,
  endpoint:"https://YOUR-API.example/leaderboard",
  limit:100
};
```

No secret key belongs in this file.

## Suggested deployment

Supabase is a good fit for the static GitHub Pages frontend because the database/API can live separately from the game. The SQL schema and server-side validation can be added once the Supabase project is connected.

### Player identity
The browser generates a stable local playerId and sends it with leaderboard requests. Ranking deduplication is performed by playerId, so changing the nickname does not create a second ranking entry on the same browser. Legacy rows without playerId fall back to normalized name deduplication. This is an identity convenience, not an anti-cheat mechanism; score verification should be added before public release.
