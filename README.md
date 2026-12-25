# Emberfall Vale — make.fun open world game entry

[![bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/LingZ998/makefun-open-world-game/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/LingZ998/makefun-open-world-game/reward.svg)

[Bounty page](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open world game in plain static files: explore a painted valley
on foot or on Cinder the horse, follow the lantern road between five shrines,
gather twelve star shards, talk with the villagers, fight slimes, wolves and
golems through a full day/night cycle, then face the Guardian of Emberfall.

- Play: serve `game/` with any static server (`node serve.ts`, then
  http://localhost:8080) — offline, keyboard and mouse, no build step.
- Controls: WASD/arrows move, mouse aim, click/J swing, Shift sprint,
  Space dash, E talk/light shrine, F ride, M map, P pause.
- Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes the
  dossier the judge reads.

MIT licensed; see LICENSE.
