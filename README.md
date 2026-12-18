# AuroraAgent — Autonomous AI DJ

A robot DJ that mixes real music live in your browser. Pick a genre, and the agent pulls a crate of real tracks, orders them by harmonic compatibility (Camelot wheel), beatmatches the next track, and performs the transition on an XDJ-style console. It sweeps the crossfader, swaps the bass, flicks FX, and fires CO2 jets for the crowd.

**Live demo:** https://auroragent.netlify.app

> Fully autonomous: there are no DJ controls. You watch the set like a spectator.

## Features

- **Real tracks:** a per-genre crate from the [Audius](https://audius.co) public API, plus [Jamendo](https://www.jamendo.com) when a client id is set.
- **Harmonic mixing:** tracks are scored by Camelot key distance and BPM. The next track is picked from the best matches.
- **Beatmatching:** the incoming deck is tempo-matched via `playbackRate` (±8% pitch range) and started on the next bar. After the mix, its pitch glides back to 0%.
- **BPM detection:** tracks without BPM metadata are analyzed in the browser with `realtime-bpm-analyzer`.
- **Full Web Audio chain:** per-deck 3-band EQ and filter, crossfader, and flanger/echo/HPF FX bus, plus VU meters.
- **Live stage:** robot DJ with 2-bone IK arms that reach the actual knobs. Stage lighting, LED wall, CO2 jets and a reactive crowd, all driven by the beat clock.
- **Responsive:** the console scales to fit phones and tablets.

## Genres

Christmas · Cumbias · Techno · Dance · Chill · House

## Quick start

Requires Node.js 22+.

```bash
git clone https://github.com/esalexander20/auroragent.git
cd auroragent
npm install
cp .env.example .env   # optional: add a Jamendo client id
npm run dev
```

Open http://localhost:3000 and pick a station.

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `AUDIUS_APP_NAME` | no | App name sent to the Audius API (default `auroragent`). No key needed. |
| `JAMENDO_CLIENT_ID` | no | Enables Jamendo tracks for Christmas, Cumbias and Chill. Get one at [devportal.jamendo.com](https://devportal.jamendo.com). |

Keys stay on the server and are never sent to the browser.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run check` | Self-check for the mixing logic (Camelot, scoring, tempo, id validation) |

## How it works

```
Browser                                   Server (Next.js routes)
───────                                   ───────────────────────
pick genre ──► GET /api/tracks?genre=… ──► search Audius (+ Jamendo)
                                            filter, normalize BPM/key
◄──────────── tracks with BPM + Camelot key
load deck ──► GET /api/stream?source&id ─► Audius: 302 to the CORS-enabled stream
                                            Jamendo: proxied bytes
decode → Web Audio decks → EQ/FX → crossfader → speakers
director: after ~2.5 min (or 30 s left) → pick next harmonic match → beatmatch → transition
```

- `/api/stream` accepts only a source name and a validated id. It never accepts a URL, so it cannot be used as an open proxy.
- An empty crate returns `503` without caching, so a temporary upstream outage doesn't stick.

## Project structure

```
app/
  page.tsx              client page: injects the stage markup and boots the engine
  layout.tsx            fonts and base layout
  globals.css           stage, console and crowd styles (Tailwind v4)
  api/tracks/route.ts   per-genre crate
  api/stream/route.ts   audio stream resolver
lib/
  engine.js             audio decks, robot rig, director, stage visuals
  mix.ts                harmonic scoring, tempo matching, next-track pick (pure)
  mix.check.ts          assert-based self-check
  sources.ts            Audius + Jamendo clients (server-only)
  genres.ts             genre metadata and search queries
  markup.ts             stage/console HTML
docs/readme.md          original design notes
ai_dj_pov_hardware_console.html   original single-file prototype
```

## Deploy

Works on Netlify or Vercel without extra config. Set the environment variables above in your host's dashboard.

## Known limits / roadmap

- Beat alignment is tempo-only. Phase isn't guaranteed (planned: beat tracking with essentia.js).
- Tempo changes shift pitch. There's no pitch-preserving time-stretch yet.
- Waveform displays are stylized, not real peaks.
- Planned: an LLM-planned setlist, a track analysis cache, and a self-hosted crate.

## Credits

Music is streamed from the Audius and Jamendo public APIs. All tracks belong to their artists and are subject to each platform's terms.

## License

[MIT](LICENSE)
