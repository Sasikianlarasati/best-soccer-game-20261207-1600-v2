# Stadium Strikers — Ember Foxes vs Azure Sharks

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Sasikianlarasati/best-soccer-game-20261207-1600-v2/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Sasikianlarasati/best-soccer-game-20261207-1600-v2/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete, original 2D soccer game for the make.fun competition
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600):
a two-minute derby between the Ember Foxes and the Azure Sharks, played in a
desktop browser from static files with no network request.

## Play

Serve `game/` with any static server and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- **WASD / Arrow keys** — run (you control the Foxes player with the gold ring;
  control switches to whoever is nearest the ball)
- **SHIFT** — sprint
- **SPACE** (hold to charge, release to shoot) or **CLICK** — shoot toward the
  mouse, or straight at goal
- **X** — pass to the best-placed teammate
- **P** — pause, **M** — mute, **R** — play again after full time

## The match

- A striped pitch with two goals, two 5-a-side teams (goalkeeper, two
  defenders, a midfielder and a striker each), a ball with real physics, a
  scoreboard and a two-minute clock — and a match that ends: full time shows
  the result and every scorer, then offers a rematch.
- Teammates hold a shifted formation and support the ball carrier; opponents
  chase, mark and tackle; each goalkeeper guards its line and dives at a
  close ball. Goals pause for a celebration, then a fresh kickoff.
- Sounds are synthesized live with WebAudio (kick thump, referee whistle,
  goal cheer) — no audio files, no assets at all. All art is drawn in canvas.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (run it with
  `MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `vendor/makefun-game.ts` — the make.fun library, copied from the kit unchanged
- `game/` — the playable game: `index.html` plus ES modules under `src/`
  (`config`, `world`, `ai`, `render`, `input`, `audio`, `shots`, `main`)
- `screenshots/` — four real renders of the game's own code, taken in Chrome
  with `?shot=start|play|goal|end&seed=7` (see `shots.json`)
- `serve.ts` — a tiny static server for local play-testing

## License

MIT — see `LICENSE`.
