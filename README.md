# LUMEN DRIFT

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).

![LUMEN DRIFT](screenshots/1-play.jpg)

## The game

You fly a solar skiff through a drifting ember field. Collect lumen shards,
dodge void mines and ember comets, and break the Void Maw every 5th wave.

- **Steer** — WASD or arrow keys (mouse click also dashes)
- **Dash** — Space or click: a burst with brief invulnerability. Dashing
  *through* the Void Maw is the only way to crack its shell.
- **Chains** — shards arrive in arcs of 6. Collect a whole chain to trigger
  **SURGE x2** for 8 seconds.
- **Graze** — skim a mine without touching it for +15; outrun a comet for +120.
- **Lives** — 3 hulls. A hit costs one and clears your combo and SURGE.

Score sits at the top, hull pips top-left, wave top-right. Game over shows
your final score, wave reached, shards and grazes — and a NEW BEST! when you
beat your saved best.

## Play it

Serve `game/` with any static server and open `index.html` in desktop
Chrome. It plays offline: every file it loads lives under `game/`, no
network requests, no libraries. Sounds are synthesised with WebAudio.

```sh
node serve.ts   # http://localhost:8080
```

## Files

- `game/index.html` + `game/style.css` — page and cabinet chrome
- `game/src/config.js` — all tuning numbers
- `game/src/rng.js` — seeded RNG for reproducible waves and screenshots
- `game/src/audio.js` — synthesised SFX and music arpeggio
- `game/src/input.js` — keyboard + mouse
- `game/src/entities.js` — shards, mines, comets, boss, particles
- `game/src/waves.js` — the wave director
- `game/src/render.js` — canvas drawing and HUD
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots
- `game/src/main.js` — game loop, collisions, scoring
- `main.ts` — the make.fun hand-in program (Node 22)

## License

MIT. All art, sounds, music and names are original, drawn and synthesised
for this entry.
