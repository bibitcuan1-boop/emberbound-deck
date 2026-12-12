# 🌋 Emberbound

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/bibitcuan1-boop/emberbound-deck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/bibitcuan1-boop/emberbound-deck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder: you are the coal-keeper climbing a drowned volcano
shrine, nine floors of branching rooms between you and the Caldera Queen.
Build your deck from ember, tide and ash cards, read every enemy's intent
before it strikes, stack Burn, hide behind Block, and spend your gold wisely
at the ash-merchant's stall.

## Run it

```sh
node serve.ts        # then open http://127.0.0.1:8080/
```

Static files only — no build step, no network requests, no external assets.
Any static server pointed at `game/` works too. Add `?seed=123` to replay or
share an exact shrine layout.

## Controls

- **Mouse**: click a glowing room to enter it; click a card to play it
  (attacks then ask you to click an enemy); click the deck to view it.
- **Keys 1–9**: select/play the card in that hand slot.
- **E** or **Enter**: end turn. **Esc**: cancel targeting / close the deck.

## What's inside

- Branching 9-floor map — fights, elites, rest sites, shop, treasure, boss
- 25 cards across starter/common/uncommon/rare, all upgradeable at rest sites
- Energy, draw/hand/discard/exhaust piles, deck-view overlay
- Enemy intents shown every turn; Burn, Weak, Vulnerable, Strength, Block
- Card rewards (pick 1 of 3), elite relics, shop with card removal, 8 relics
  with real passive effects, a phased boss fight, win/death stat screens
- Seeded RNG, synthesized WebAudio blips, hand-drawn inline-SVG enemies

Source layout: `game/src/cards.js` (card pool), `enemies.js` (roster and
intents), `run-map.js` (branching map), `combat.js` (turn engine),
`render.js` (DOM), `audio.js` (sound), `main.js` (run state and input).

---
Entered on make.fun with referral https://make.fun/?ref=1kbmej5w
