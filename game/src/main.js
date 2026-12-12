// Emberbound entry point: run state, seeded RNG, screen flow, input.
// Rules live in combat.js, data in cards.js/enemies.js, DOM in render.js.
import { CARDS, REWARD_POOL, RELICS, starterDeck, cardDef } from './cards.js';
import { encounterFor } from './enemies.js';
import { generateMap, nodeById } from './run-map.js';
import { startCombat, playCard, endTurn, needsTarget, shuffle } from './combat.js';
import { render } from './render.js';
import { sfx, toggleMute, isMuted } from './audio.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = shot ? 424242 : (parseInt(params.get('seed'), 10) || Math.floor(Math.random() * 900000 + 100000));

let S;
function newRun() {
  const rng = mulberry32(seed);
  S = {
    seed, rng, screen: 'map', overlay: null, muted: isMuted(),
    hp: 75, maxHp: 75, gold: 60, floor: 0,
    deck: starterDeck(), relics: [], featherUsed: false,
    map: generateMap(rng), currentNode: null, combat: null,
    reward: null, shop: null, treasure: null, pickMode: null, message: '',
    stats: { floors: 0, turns: 1, cardsPlayed: 0 },
  };
}
function freshTitle() {
  newRun();
  S.screen = 'title';
}
function randomCardInst(rarityBias = 0) {
  const roll = S.rng() + rarityBias;
  const want = roll > 0.92 ? 'rare' : roll > 0.62 ? 'uncommon' : 'common';
  const pool = REWARD_POOL.filter(id => CARDS[id].rarity === want);
  return { id: pool[Math.floor(S.rng() * pool.length)], up: false };
}
function randomRelic() {
  const pool = Object.keys(RELICS).filter(id => !S.relics.includes(id));
  return pool.length ? pool[Math.floor(S.rng() * pool.length)] : null;
}
function enterNode(id) {
  const node = nodeById(S.map, id);
  if (!node) return;
  node.visited = true;
  S.currentNode = id;
  S.floor = node.floor;
  S.message = '';
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    startCombat(S, encounterFor(S.rng, node.floor, node.type), node.type);
    S.screen = 'combat';
  } else if (node.type === 'shop') {
    S.shop = {
      cards: [0, 1, 2].map(() => {
        const inst = randomCardInst(0.08);
        const base = { common: 45, uncommon: 75, rare: 130 }[CARDS[inst.id].rarity];
        return { id: inst.id, price: base + Math.floor(S.rng() * 16), sold: false };
      }),
      relic: randomRelic(), relicPrice: 150, relicSold: false,
      removePrice: 75, removed: false,
    };
    S.screen = 'shop';
  } else if (node.type === 'rest') {
    S.screen = 'rest';
  } else if (node.type === 'treasure') {
    const relic = randomRelic();
    S.treasure = relic && S.rng() < 0.8 ? { relic, gold: 0 } : { relic: null, gold: 90 };
    S.screen = 'treasure';
  }
  update();
}
function afterCombat() {
  const kind = S.combat.kind;
  S.stats.floors = Math.max(S.stats.floors, S.floor + 1);
  if (S.relics.includes('kilnheart')) S.hp = Math.min(S.maxHp, S.hp + 4);
  if (kind === 'boss') { S.screen = 'win'; sfx.win(); update(); return; }
  let gold = kind === 'elite' ? 55 + Math.floor(S.rng() * 30) : 18 + Math.floor(S.rng() * 22);
  if (S.relics.includes('coalpurse')) gold = Math.round(gold * 1.25);
  S.gold += gold;
  const relic = kind === 'elite' ? randomRelic() : null;
  if (relic) S.relics.push(relic);
  S.reward = { gold, relic, cards: [randomCardInst(), randomCardInst(), randomCardInst(kind === 'elite' ? 0.15 : 0)] };
  S.screen = 'reward';
  sfx.reward();
  update();
}
function checkCombatEnd() {
  if (!S.combat || !S.combat.over) return false;
  if (S.combat.over === 'lose') { S.screen = 'death'; update(); return true; }
  afterCombat();
  return true;
}
function update() {
  S.muted = isMuted();
  render(S);
  // Floaters and hit-flashes are time-boxed; one repaint clears them.
  if (S.screen === 'combat' && S.combat &&
      S.combat.floaters.some(f => f.until > Date.now())) {
    setTimeout(() => { if (S.screen === 'combat') render(S); }, 1500);
  }
}
function tryPlayCard(i) {
  const C = S.combat;
  const inst = C.hand[i];
  if (!inst) return;
  if (cardDef(inst).cost > C.energy) { C.log.unshift('Not enough Energy for ' + cardDef(inst).name + '.'); update(); return; }
  if (needsTarget(inst)) {
    C.selected = C.selected === i ? null : i;
    update();
    return;
  }
  if (playCard(S, i, null) && !checkCombatEnd()) update();
}
const actions = {
  'new-run': () => { newRun(); update(); },
  'mute': () => { toggleMute(); update(); },
  'deck': () => { S.overlay = 'deck'; update(); },
  'close-deck': () => { S.overlay = null; update(); },
  'node': id => enterNode(id),
  'card': i => tryPlayCard(+i),
  'enemy': i => {
    const C = S.combat;
    if (C.selected == null) return;
    if (playCard(S, C.selected, +i) && !checkCombatEnd()) update();
  },
  'end-turn': () => { endTurn(S); if (!checkCombatEnd()) update(); },
  'reward-card': i => {
    S.deck.push(S.reward.cards[+i]);
    sfx.gold();
    S.screen = 'map'; update();
  },
  'reward-skip': () => { S.screen = 'map'; update(); },
  'shop-card': i => {
    const c = S.shop.cards[+i];
    if (c.sold || S.gold < c.price) { S.message = 'Not enough gold.'; update(); return; }
    S.gold -= c.price; c.sold = true;
    S.deck.push({ id: c.id, up: false });
    S.message = `Bought ${CARDS[c.id].name}. Deck now ${S.deck.length} cards.`;
    sfx.gold(); update();
  },
  'shop-relic': () => {
    if (S.gold < S.shop.relicPrice || S.shop.relicSold) return;
    S.gold -= S.shop.relicPrice; S.shop.relicSold = true;
    S.relics.push(S.shop.relic);
    S.message = `Relic claimed: ${RELICS[S.shop.relic].name}.`;
    sfx.reward(); update();
  },
  'shop-remove': () => { S.pickMode = 'remove'; S.screen = 'pick'; update(); },
  'rest-heal': () => {
    S.hp = Math.min(S.maxHp, S.hp + Math.round(S.maxHp * 0.3));
    S.screen = 'map'; update();
  },
  'rest-upgrade': () => { S.pickMode = 'upgrade'; S.screen = 'pick'; update(); },
  'pick-card': i => {
    const inst = S.deck[+i];
    if (S.pickMode === 'upgrade') {
      if (inst.up) { S.message = 'Already upgraded — pick another.'; S.screen = 'rest'; update(); return; }
      inst.up = true;
      S.screen = 'map';
    } else {
      S.deck.splice(+i, 1);
      S.gold -= S.shop.removePrice;
      S.shop.removed = true;
      S.message = `Removed ${CARDS[inst.id].name}. Deck now ${S.deck.length} cards.`;
      S.screen = 'shop';
    }
    sfx.reward(); update();
  },
  'pick-cancel': () => { S.screen = S.pickMode === 'upgrade' ? 'rest' : 'shop'; update(); },
  'treasure-take': () => {
    if (S.treasure.relic) S.relics.push(S.treasure.relic);
    else S.gold += S.treasure.gold;
    sfx.gold();
    S.screen = 'map'; update();
  },
  'leave': () => { S.screen = 'map'; update(); },
};
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el.dataset.arg);
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') {
    if (S.overlay) { S.overlay = null; update(); }
    else if (S.screen === 'combat' && S.combat.selected != null) { S.combat.selected = null; update(); }
    return;
  }
  if (S.screen !== 'combat' || S.overlay) return;
  if (ev.key >= '1' && ev.key <= '9') tryPlayCard(+ev.key - 1);
  else if (ev.key === 'e' || ev.key === 'E' || ev.key === 'Enter') actions['end-turn']();
});

// ---- Screenshot staging (?shot=...): deterministic, rich mid-run states.
function stageShot(kind) {
  newRun();
  S.hp = 64; S.gold = 87; S.relics = ['embercharm', 'tidepearl'];
  S.deck.push({ id: 'twinflare', up: true }, { id: 'pyre', up: false },
    { id: 'tidewall', up: false }, { id: 'coalheart', up: false });
  if (kind === 'map') {
    // Walk a plausible path to floor 4 so visited/current/reachable all show.
    let node = S.map[0][1];
    for (let f = 0; f < 3; f++) {
      node.visited = true;
      node = nodeById(S.map, node.next[Math.min(1, node.next.length - 1)]);
    }
    node.visited = true;
    S.currentNode = node.id;
    S.floor = node.floor;
    S.screen = 'map';
  } else if (kind === 'reward') {
    S.floor = 3; S.gold = 142;
    S.reward = { gold: 64, relic: 'kilnheart',
      cards: [{ id: 'eruption', up: false }, { id: 'obsidian', up: false }, { id: 'undertow', up: true }] };
    S.relics.push('kilnheart');
    S.screen = 'reward';
  } else if (kind === 'boss') {
    S.floor = 8; S.hp = 52; S.gold = 213;
    S.relics = ['embercharm', 'tidepearl', 'kilnheart', 'obsidice'];
    startCombat(S, ['calderaqueen'], 'boss');
    const C = S.combat;
    C.enemies[0].hp = 96; C.enemies[0].burn = 5; C.enemies[0].vuln = 2; C.enemies[0].block = 0;
    C.block = 12; C.str = 2; C.turn = 6; C.energy = 3;
    C.hand = [{ id: 'caldera', up: true }, { id: 'tidewall', up: false },
      { id: 'pyre', up: false }, { id: 'sift', up: false }, { id: 'immolate', up: false }];
    C.discard = S.deck.slice(0, 6); C.exhaust = [{ id: 'stoke', up: false }];
    C.log = ['The Caldera Queen burns for 5.', 'You play Twin Flare+.', '— Turn 6 —'];
    S.screen = 'combat';
  } else { // combat cover
    S.floor = 2;
    startCombat(S, ['cinderimp', 'steamwraith', 'tidehusk'], 'fight');
    const C = S.combat;
    C.enemies[0].hp = 14; C.enemies[0].burn = 3;
    C.enemies[1].weak = 1;
    C.enemies[2].block = 8; C.enemies[2].hp = 30;
    C.block = 9; C.str = 1; C.turn = 3; C.energy = 2;
    C.hand = [{ id: 'twinflare', up: true }, { id: 'kindle', up: false },
      { id: 'tidewall', up: false }, { id: 'slagthrow', up: false }, { id: 'stoke', up: false }];
    C.discard = S.deck.slice(0, 4);
    C.log = ['Steam Wraith hexes you: 1 Weak.', 'You play Ash Guard.', '— Turn 3 —'];
    S.screen = 'combat';
  }
  update();
}
if (shot) stageShot(shot);
else { freshTitle(); update(); }
