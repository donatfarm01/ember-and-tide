# ember-and-tide

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/donatfarm01/ember-and-tide/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/donatfarm01/ember-and-tide/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Ember & Tide** — a three-lane card duel against the Warden, built for
make.fun's [“Make the best card game” bounty](https://make.fun/bounty/best-card-game-20261218-0000).

The Warden telegraphs one **intent** card face-up in each lane. You answer
from your hand: counter the suit for **+2** (◆ Ember beats ▲ Thorn beats
● Tide beats ◆ Ember, ★ Star is wild), pair two of a suit for
**Resonance +3**, and chain abilities — Burn, Pierce, Guard, Mend, Draw,
Surge. Win a lane and the excess power hits the Warden; lose one and it
hits you. First to drop the other from 30 ♥ to 0 takes the table.

## Play

Static files, no build step, no network: serve `game/` with any static
server, or run `node serve.ts` and open http://localhost:8080.
Mouse: click a card, then a lane. Keyboard: 1–7 pick, Q/W/E lanes,
Enter ends the turn.

## Layout

- `game/` — the playable game (`index.html`, `styles.css`, `src/` modules:
  `cards.js` catalogue, `rules.js` lane combat, `opponent.js` the Warden,
  `view.js` rendering, `audio.js` synthesized sound, `main.js` the duel)
- `screenshots/` — battle, title, victory and defeat renders
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed. Original cards, names and art.
