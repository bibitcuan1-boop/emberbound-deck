// Enemy roster for the drowned shrine. `shape` picks the inline-SVG
// silhouette drawn by render.js; `moves` is the intent cycle the combat
// engine walks (attack / defend / buff / debuff), so intents are honest.
export const ENEMIES = {
  cinderimp: { name:'Cinder Imp', hp:[22,28], shape:'imp', hue:'#ff8c42',
    moves:[{kind:'attack',n:6},{kind:'attack',n:7},{kind:'debuff',status:'weak',n:1}] },
  tidehusk:  { name:'Tide Husk', hp:[30,38], shape:'husk', hue:'#39c2c9',
    moves:[{kind:'defend',n:8},{kind:'attack',n:8},{kind:'attack',n:9}] },
  ashacolyte:{ name:'Ash Acolyte', hp:[26,32], shape:'acolyte', hue:'#c9b8ff',
    moves:[{kind:'buff',status:'str',n:2},{kind:'attack',n:7},{kind:'attack',n:10}] },
  slagbrute: { name:'Slag Brute', hp:[44,54], shape:'brute', hue:'#e4572e',
    moves:[{kind:'attack',n:11},{kind:'defend',n:10},{kind:'attack',n:13}] },
  steamwraith:{ name:'Steam Wraith', hp:[28,34], shape:'wraith', hue:'#9be7ff',
    moves:[{kind:'debuff',status:'vuln',n:1},{kind:'attack',n:8},{kind:'attack',n:6,hits:2}] },
  kilngolem: { name:'Kiln Golem', hp:[58,70], shape:'golem', hue:'#ffb703', elite:true,
    moves:[{kind:'attack',n:14},{kind:'buff',status:'str',n:2},{kind:'attack',n:16},{kind:'defend',n:14}] },
  tidepriest:{ name:'Drowned Priest', hp:[52,62], shape:'priest', hue:'#4cc9f0', elite:true,
    moves:[{kind:'debuff',status:'weak',n:2},{kind:'attack',n:10,hits:2},{kind:'defend',n:12},{kind:'attack',n:15}] },
  calderaqueen:{ name:'The Caldera Queen', hp:[150,150], shape:'queen', hue:'#ff3860', boss:true,
    moves:[{kind:'attack',n:13},{kind:'debuff',status:'vuln',n:2},{kind:'attack',n:9,hits:3},
           {kind:'buff',status:'str',n:3},{kind:'defend',n:20},{kind:'attack',n:22}] },
};
export const NORMAL_POOL = ['cinderimp','tidehusk','ashacolyte','steamwraith','slagbrute'];
export const ELITE_POOL = ['kilngolem','tidepriest'];
// Deterministic encounter picker: floor depth decides count and weight.
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['calderaqueen'];
  if (kind === 'elite') return [ELITE_POOL[Math.floor(rng() * ELITE_POOL.length)]];
  const count = floor <= 1 ? 1 : (rng() < 0.55 ? 2 : 1) + (floor >= 6 && rng() < 0.35 ? 1 : 0);
  const picks = [];
  for (let i = 0; i < count; i++) {
    const pool = floor < 3 ? NORMAL_POOL.slice(0, 3) : NORMAL_POOL;
    picks.push(pool[Math.floor(rng() * pool.length)]);
  }
  return picks;
}
export function intentLabel(move, enemy) {
  if (move.kind === 'attack') {
    let n = move.n + (enemy.str || 0);
    if (enemy.weak > 0) n = Math.floor(n * 0.75);
    return { icon:'⚔', text: move.hits > 1 ? `${n}×${move.hits}` : `${n}`,
             title:`Will attack for ${n}${move.hits > 1 ? ' damage ' + move.hits + ' times' : ' damage'}` };
  }
  if (move.kind === 'defend') return { icon:'🛡', text:`${move.n}`, title:`Will gain ${move.n} Block` };
  if (move.kind === 'buff') return { icon:'⬆', text:'Buff', title:'Will grow stronger' };
  return { icon:'⬇', text:'Hex', title:'Will weaken you' };
}
