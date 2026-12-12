// Combat engine: turns, energy, piles, statuses, intents. Pure state
// transitions on the run object; rendering and input live elsewhere.
import { cardDef } from './cards.js';
import { ENEMIES } from './enemies.js';
import { sfx } from './audio.js';

export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
let floaterSeq = 0;
function float(S, target, text, cls) {
  S.combat.floaters.push({ id: ++floaterSeq, target, text, cls, until: Date.now() + 1400 });
}
function log(S, msg) {
  S.combat.log.unshift(msg);
  S.combat.log = S.combat.log.slice(0, 6);
}
export function startCombat(S, enemyIds, kind) {
  const enemies = enemyIds.map((id, i) => {
    const def = ENEMIES[id];
    const hp = def.hp[0] + Math.floor(S.rng() * (def.hp[1] - def.hp[0] + 1)) + (kind === 'fight' ? S.floor : 0);
    return { uid: i, defId: id, name: def.name, shape: def.shape, hue: def.hue,
      hp, maxHp: hp, block: 0, burn: 0, weak: 0, vuln: 0, str: 0,
      moveIdx: Math.floor(S.rng() * def.moves.length), boss: !!def.boss, elite: !!def.elite,
      flashUntil: 0 };
  });
  S.combat = {
    kind, enemies, turn: 1, energy: 3, block: 0, str: 0, weak: 0, vuln: 0,
    retainBlock: false, drawPile: shuffle(S.rng, [...S.deck]), hand: [],
    discard: [], exhaust: [], log: [], floaters: [], over: null, selected: null,
  };
  const C = S.combat;
  if (S.relics.includes('embercharm')) C.str += 1;
  if (S.relics.includes('ashboots')) C.block += 6;
  if (S.relics.includes('obsidice')) C.energy += 1;
  if (S.relics.includes('stormshell')) enemies.forEach(e => e.weak += 1);
  drawCards(S, 5 + (S.relics.includes('tidepearl') ? 1 : 0));
  log(S, kind === 'boss' ? 'The Caldera Queen rises from the steam!' : 'Enemies approach through the ash.');
}
export function drawCards(S, n) {
  const C = S.combat;
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = shuffle(S.rng, C.discard);
      C.discard = [];
      log(S, 'Discard pile shuffled into the deck.');
    }
    C.hand.push(C.drawPile.pop());
  }
}
function damageEnemy(S, e, raw) {
  const C = S.combat;
  let dmg = raw + C.str;
  if (C.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const dealt = dmg - blocked;
  e.hp -= dealt;
  e.flashUntil = Date.now() + 350;
  float(S, 'enemy' + e.uid, blocked && !dealt ? 'Blocked' : `-${dealt}`, 'dmg');
  sfx.hit();
  if (e.hp <= 0) { e.hp = 0; log(S, `${e.name} crumbles to ash.`); }
  return dealt;
}
export function damagePlayer(S, raw, sourceName) {
  const C = S.combat;
  let dmg = raw;
  if (C.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(C.block, dmg);
  C.block -= blocked;
  const dealt = dmg - blocked;
  S.hp -= dealt;
  float(S, 'player', blocked && !dealt ? 'Blocked' : `-${dealt}`, 'hurt');
  if (dealt > 0) sfx.hurt(); else sfx.block();
  log(S, `${sourceName} hits you for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (S.hp <= 0) {
    if (S.relics.includes('phoenixfeather') && !S.featherUsed) {
      S.featherUsed = true; S.hp = 15;
      log(S, 'The Phoenix Feather burns — you rise at 15 HP!');
      float(S, 'player', 'REBORN', 'heal');
    } else { S.hp = 0; C.over = 'lose'; sfx.death(); }
  }
}
export function needsTarget(inst) {
  const d = cardDef(inst);
  return !d.aoe && (d.dmg || d.burn || d.weak || d.vuln) && d.type !== 'power'
    && !(d.weak && d.block && !d.dmg);
}
// Play hand[handIdx] at enemies[targetIdx] (target may be null for
// untargeted cards). Returns true if the card was played.
export function playCard(S, handIdx, targetIdx) {
  const C = S.combat;
  const inst = C.hand[handIdx];
  if (!inst || C.over) return false;
  const d = cardDef(inst);
  if (d.cost > C.energy) { log(S, 'Not enough Energy.'); return false; }
  const alive = C.enemies.filter(e => e.hp > 0);
  const targets = d.aoe ? alive
    : (needsTarget(inst) ? [C.enemies[targetIdx]].filter(e => e && e.hp > 0) : []);
  if (needsTarget(inst) && !targets.length) return false;
  C.energy -= d.cost;
  C.hand.splice(handIdx, 1);
  C.selected = null;
  sfx.play();
  if (d.block) { C.block += d.block; float(S, 'player', `+${d.block} Block`, 'block'); }
  if (d.str) { C.str += d.str; float(S, 'player', `+${d.str} Strength`, 'buff'); }
  if (d.retainBlock) { C.retainBlock = true; log(S, 'Your Block will no longer expire.'); }
  if (d.energy) C.energy += d.energy;
  if (d.heal) { S.hp = Math.min(S.maxHp, S.hp + d.heal); float(S, 'player', `+${d.heal} HP`, 'heal'); }
  for (const e of targets) {
    if (d.dmg) for (let h = 0; h < (d.hits || 1); h++) if (e.hp > 0) damageEnemy(S, e, d.dmg);
    if (e.hp > 0) {
      if (d.burn) { e.burn += d.burn; float(S, 'enemy' + e.uid, `🔥${d.burn}`, 'burn'); }
      if (d.weak) e.weak += d.weak;
      if (d.vuln) e.vuln += d.vuln;
    }
  }
  if (d.draw) drawCards(S, d.draw);
  (d.exhaustSelf || d.type === 'power' ? C.exhaust : C.discard).push(inst);
  log(S, `You play ${d.name}.`);
  S.stats.cardsPlayed++;
  if (!C.enemies.some(e => e.hp > 0)) { C.over = 'win'; }
  return true;
}
export function endTurn(S) {
  const C = S.combat;
  if (C.over) return;
  C.discard.push(...C.hand);
  C.hand = [];
  C.selected = null;
  // Enemy phase: burn ticks first, then each living enemy acts on intent.
  for (const e of C.enemies) {
    if (e.hp <= 0 || C.over) continue;
    if (e.burn > 0) {
      e.hp -= e.burn;
      float(S, 'enemy' + e.uid, `🔥-${e.burn}`, 'burn');
      log(S, `${e.name} burns for ${e.burn}.`);
      e.burn = Math.max(0, e.burn - 1);
      if (e.hp <= 0) { e.hp = 0; log(S, `${e.name} crumbles to ash.`); continue; }
    }
    e.block = 0;
    const move = ENEMIES[e.defId].moves[e.moveIdx % ENEMIES[e.defId].moves.length];
    e.moveIdx++;
    if (move.kind === 'attack') {
      let n = move.n + e.str;
      if (e.weak > 0) n = Math.floor(n * 0.75);
      for (let h = 0; h < (move.hits || 1); h++) if (!C.over) damagePlayer(S, n, e.name);
    } else if (move.kind === 'defend') {
      e.block += move.n; float(S, 'enemy' + e.uid, `+${move.n} Block`, 'block');
      log(S, `${e.name} braces behind ${move.n} Block.`);
    } else if (move.kind === 'buff') {
      e.str += move.n; float(S, 'enemy' + e.uid, `+${move.n} Strength`, 'buff');
      log(S, `${e.name} grows stronger.`);
    } else {
      if (move.status === 'weak') C.weak += move.n; else C.vuln += move.n;
      float(S, 'player', move.status === 'weak' ? 'Weakened' : 'Vulnerable', 'debuff');
      log(S, `${e.name} hexes you: ${move.n} ${move.status === 'weak' ? 'Weak' : 'Vulnerable'}.`);
    }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
  }
  if (C.over) return;
  if (!C.enemies.some(e => e.hp > 0)) { C.over = 'win'; return; }
  // New player turn.
  C.turn++;
  S.stats.turns++;
  if (!C.retainBlock) C.block = 0;
  if (C.weak > 0) C.weak--;
  if (C.vuln > 0) C.vuln--;
  C.energy = 3;
  drawCards(S, 5);
  log(S, `— Turn ${C.turn} —`);
}
