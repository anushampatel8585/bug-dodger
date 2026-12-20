# Bug Dodger

[![CI](https://github.com/anushampatel8585/bug-dodger/actions/workflows/ci.yml/badge.svg)](https://github.com/anushampatel8585/bug-dodger/actions/workflows/ci.yml)

A tiny arcade game built with vanilla JavaScript and the Canvas API. Catch **commits**, dodge **bugs**, grab **coffee** to slow time. Three bugs and your build fails.

**Play:** https://anushampatel8585.github.io/bug-dodger/

| Item | Effect |
|------|--------|
| Green commit | +10 points |
| Red bug | -1 life |
| Gold coffee | Slows everything for 5 seconds |

Every 100 points raises the level: items fall faster and spawn more often. Your best score is saved in the browser.

**Controls:** `←` `→` or `A` `D`, or drag / tap on touch screens. `Space` or `Enter` to start, `M` to mute.

## Run locally

Requires Node 18+. No dependencies to install.

```
npm start      # serves the game at http://localhost:8080
npm test       # runs the unit tests
```

## Engineering highlights

- **Logic separated from rendering.** `src/game.js` is pure: no DOM, no timers. The whole game advances through `update(state, dt, input)`, so it is easy to test and reason about.
- **Deterministic.** A seedable PRNG (mulberry32) means the same seed and inputs give the same game, which makes bugs reproducible.
- **Unit tested** with Node's built-in test runner: scoring, lives, collisions, power-ups, level scaling, clamping, determinism and storage failure handling.
- **CI/CD.** GitHub Actions runs the tests on every push and pull request, then deploys to GitHub Pages from `main`.
- **Robustness.** Frame time is clamped so a background tab can't cause a huge physics step; storage errors (private mode) never break the game.
- **Zero dependencies**, ES modules, responsive canvas, mouse, keyboard and touch input.

## Project layout

```
src/game.js      game rules and state (pure, tested)
src/storage.js   high-score persistence
src/audio.js     synthesized Web Audio sound effects (no asset files)
src/events.js    pure diff of game state into sound events (tested)
src/main.js      canvas rendering and input
test/            unit tests
scripts/serve.js tiny static dev server
```

## Ideas for extending it

Good practice projects: a global leaderboard behind a small API, new item types, or a TypeScript migration.

## License

MIT
