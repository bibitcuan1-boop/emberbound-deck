// Branching shrine map: 9 floors of rooms, edges only to the floor above,
// boss alone at the summit. Generation is seeded so a run is reproducible
// and the screenshot staging can pin an exact layout.
export const NODE_META = {
  fight:    { icon:'⚔', label:'Fight',    color:'#ff8c42' },
  elite:    { icon:'💀', label:'Elite',    color:'#ff3860' },
  rest:     { icon:'🔥', label:'Rest site',color:'#ffb703' },
  shop:     { icon:'🪙', label:'Shop',     color:'#ffd60a' },
  treasure: { icon:'💎', label:'Treasure', color:'#39c2c9' },
  boss:     { icon:'👑', label:'BOSS',     color:'#ff3860' },
};
export function generateMap(rng) {
  const floors = [];
  const FLOORS = 9;
  for (let f = 0; f < FLOORS; f++) {
    const width = f === FLOORS - 1 ? 1 : 3 + Math.floor(rng() * 2); // 3-4, boss alone
    const row = [];
    for (let i = 0; i < width; i++) {
      let type;
      if (f === FLOORS - 1) type = 'boss';
      else if (f === 0) type = 'fight';
      else if (f === FLOORS - 2) type = rng() < 0.6 ? 'rest' : 'shop';
      else {
        const r = rng();
        type = r < 0.52 ? 'fight' : r < 0.64 ? 'elite' : r < 0.76 ? 'rest'
             : r < 0.88 ? 'shop' : 'treasure';
      }
      row.push({ id:`${f}-${i}`, floor:f, idx:i, type, next:[], visited:false });
    }
    floors.push(row);
  }
  // Guarantee one treasure and one shop in the middle band.
  floors[4][Math.floor(rng() * floors[4].length)].type = 'treasure';
  floors[5][Math.floor(rng() * floors[5].length)].type = 'shop';
  // Edges: each node links to 1-2 nodes above near its column; then repair
  // orphans so every node above is reachable from somewhere below.
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = floors[f], above = floors[f + 1];
    cur.forEach((node, i) => {
      const center = Math.round(i * (above.length - 1) / Math.max(1, cur.length - 1));
      const targets = new Set([center]);
      if (rng() < 0.55) targets.add(Math.max(0, Math.min(above.length - 1, center + (rng() < 0.5 ? -1 : 1))));
      node.next = [...targets].sort((a, b) => a - b).map(j => above[j].id);
    });
    above.forEach((node, j) => {
      if (!cur.some(n => n.next.includes(node.id))) {
        const from = cur[Math.min(cur.length - 1, Math.round(j * (cur.length - 1) / Math.max(1, above.length - 1)))];
        from.next.push(node.id);
      }
    });
  }
  return floors;
}
export function nodeById(floors, id) {
  for (const row of floors) for (const n of row) if (n.id === id) return n;
  return null;
}
// Nodes the player may enter next: floor 0 at the start, otherwise the
// outgoing edges of the room just cleared.
export function reachableIds(floors, currentId) {
  if (!currentId) return floors[0].map(n => n.id);
  const cur = nodeById(floors, currentId);
  return cur ? cur.next : [];
}
