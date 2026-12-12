// Emberbound card pool. Every card is plain data; combat.js interprets the
// effect fields, so balance tweaks never touch engine code.
// Fields: cost, type, rarity, glyph (art), text, and any of:
//   dmg, hits, aoe, block, draw, energy, burn, weak, vuln, str, heal,
//   exhaustSelf, retainBlock (power), burnAll, goldOnKill is handled by relics.
export const CARDS = {
  strike:    { name:'Cinder Strike', cost:1, type:'attack', rarity:'starter', glyph:'🗡', dmg:6, text:'Deal 6 damage.' },
  guard:     { name:'Ash Guard', cost:1, type:'skill', rarity:'starter', glyph:'🛡', block:5, text:'Gain 5 Block.' },
  kindle:    { name:'Kindle', cost:1, type:'attack', rarity:'starter', glyph:'🔥', dmg:4, burn:2, text:'Deal 4 damage. Apply 2 Burn.' },
  emberdart: { name:'Ember Dart', cost:0, type:'attack', rarity:'common', glyph:'✦', dmg:3, text:'Deal 3 damage.' },
  tidewall:  { name:'Tidewall', cost:1, type:'skill', rarity:'common', glyph:'🌊', block:8, text:'Gain 8 Block.' },
  stoke:     { name:'Stoke the Coals', cost:0, type:'skill', rarity:'common', glyph:'♨', energy:1, exhaustSelf:true, text:'Gain 1 Energy. Exhaust.' },
  sift:      { name:'Sift the Ash', cost:1, type:'skill', rarity:'common', glyph:'⌛', draw:2, text:'Draw 2 cards.' },
  twinflare: { name:'Twin Flare', cost:1, type:'attack', rarity:'common', glyph:'✧', dmg:4, hits:2, text:'Deal 4 damage twice.' },
  steamveil: { name:'Steam Veil', cost:1, type:'skill', rarity:'common', glyph:'☁', block:4, weak:1, text:'Gain 4 Block. Apply 1 Weak to ALL enemies.', aoe:true },
  slagthrow: { name:'Slag Throw', cost:1, type:'attack', rarity:'common', glyph:'◉', dmg:5, vuln:1, text:'Deal 5 damage. Apply 1 Vulnerable.' },
  coalheart: { name:'Coal Heart', cost:1, type:'power', rarity:'uncommon', glyph:'♥', str:1, text:'Gain 1 Strength.' },
  backdraft: { name:'Backdraft', cost:2, type:'attack', rarity:'uncommon', glyph:'💨', dmg:7, aoe:true, text:'Deal 7 damage to ALL enemies.' },
  pyre:      { name:'Funeral Pyre', cost:1, type:'skill', rarity:'uncommon', glyph:'🕯', burn:4, text:'Apply 4 Burn.' },
  obsidian:  { name:'Obsidian Skin', cost:2, type:'skill', rarity:'uncommon', glyph:'◆', block:14, text:'Gain 14 Block.' },
  undertow:  { name:'Undertow', cost:1, type:'attack', rarity:'uncommon', glyph:'≈', dmg:8, draw:1, text:'Deal 8 damage. Draw 1 card.' },
  bellows:   { name:'Bellows Breath', cost:1, type:'skill', rarity:'uncommon', glyph:'🌬', energy:2, exhaustSelf:true, text:'Gain 2 Energy. Exhaust.' },
  ashfall:   { name:'Ashfall', cost:1, type:'skill', rarity:'uncommon', glyph:'❄', weak:2, vuln:1, aoe:true, text:'Apply 2 Weak and 1 Vulnerable to ALL enemies.' },
  magmafist: { name:'Magma Fist', cost:2, type:'attack', rarity:'uncommon', glyph:'👊', dmg:14, text:'Deal 14 damage.' },
  secondwind:{ name:'Second Wind', cost:1, type:'skill', rarity:'uncommon', glyph:'🍃', heal:6, exhaustSelf:true, text:'Heal 6 HP. Exhaust.' },
  furnace:   { name:'Living Furnace', cost:2, type:'power', rarity:'rare', glyph:'♜', retainBlock:true, text:'Your Block no longer expires at turn start.' },
  eruption:  { name:'Eruption', cost:3, type:'attack', rarity:'rare', glyph:'🌋', dmg:12, aoe:true, burn:3, text:'Deal 12 damage and apply 3 Burn to ALL enemies.' },
  phoenix:   { name:'Phoenix Tithe', cost:2, type:'attack', rarity:'rare', glyph:'🦅', dmg:10, heal:5, text:'Deal 10 damage. Heal 5 HP.' },
  caldera:   { name:'Caldera Slam', cost:2, type:'attack', rarity:'rare', glyph:'⬢', dmg:9, hits:2, vuln:2, text:'Deal 9 damage twice. Apply 2 Vulnerable.' },
  tidecaller:{ name:'Tidecaller Chant', cost:1, type:'power', rarity:'rare', glyph:'🐚', str:2, draw:1, text:'Gain 2 Strength. Draw 1 card.' },
  immolate:  { name:'Immolate', cost:1, type:'attack', rarity:'rare', glyph:'☀', dmg:18, exhaustSelf:true, text:'Deal 18 damage. Exhaust.' },
};
export const REWARD_POOL = Object.keys(CARDS).filter(id => CARDS[id].rarity !== 'starter');
export function starterDeck() {
  return ['strike','strike','strike','strike','guard','guard','guard','guard','kindle','kindle']
    .map(id => ({ id, up:false }));
}
// Upgraded version: numbers scale, cost sometimes drops. Returns a fresh
// definition so the base pool is never mutated.
export function cardDef(inst) {
  const base = CARDS[inst.id];
  if (!inst.up) return base;
  const d = { ...base, name: base.name + '+' };
  if (d.dmg) d.dmg += 3;
  if (d.block) d.block += 3;
  if (d.burn) d.burn += 1;
  if (d.heal) d.heal += 3;
  if (d.draw) d.draw += 1;
  if (d.str) d.str += 1;
  if (d.cost >= 2 && !d.dmg && !d.block) d.cost -= 1;
  d.text = describe(d);
  return d;
}
export function describe(d) {
  const parts = [];
  if (d.dmg) parts.push(`Deal ${d.dmg} damage${d.hits > 1 ? ' ' + d.hits + ' times' : ''}${d.aoe ? ' to ALL enemies' : ''}.`);
  if (d.block) parts.push(`Gain ${d.block} Block.`);
  if (d.burn) parts.push(`Apply ${d.burn} Burn${d.aoe && d.dmg ? ' to ALL' : ''}.`);
  if (d.weak) parts.push(`Apply ${d.weak} Weak${d.aoe ? ' to ALL enemies' : ''}.`);
  if (d.vuln) parts.push(`Apply ${d.vuln} Vulnerable${d.aoe ? ' to ALL enemies' : ''}.`);
  if (d.str) parts.push(`Gain ${d.str} Strength.`);
  if (d.draw) parts.push(`Draw ${d.draw} card${d.draw > 1 ? 's' : ''}.`);
  if (d.energy) parts.push(`Gain ${d.energy} Energy.`);
  if (d.heal) parts.push(`Heal ${d.heal} HP.`);
  if (d.retainBlock) parts.push('Your Block no longer expires at turn start.');
  if (d.exhaustSelf) parts.push('Exhaust.');
  return parts.join(' ');
}
export const RELICS = {
  embercharm:{ name:'Ember Charm', glyph:'🔶', text:'Start each combat with 1 Strength.' },
  tidepearl: { name:'Tide Pearl', glyph:'🔵', text:'Draw 1 extra card on turn 1.' },
  ashboots:  { name:'Ash Boots', glyph:'🥾', text:'Gain 6 Block at the start of each combat.' },
  coalpurse: { name:'Coal Purse', glyph:'👛', text:'Gain 25% more gold from fights.' },
  kilnheart: { name:'Kiln Heart', glyph:'❤', text:'Heal 4 HP after each fight.' },
  obsidice:  { name:'Obsidian Die', glyph:'🎲', text:'Gain 1 Energy on turn 1.' },
  stormshell:{ name:'Storm Shell', glyph:'🐚', text:'Enemies start combat with 1 Weak.' },
  phoenixfeather:{ name:'Phoenix Feather', glyph:'🪶', text:'Once per run, survive death at 15 HP.' },
};
