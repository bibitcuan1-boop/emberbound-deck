// All DOM rendering. One render(state) rebuilds #app; clicks are delegated
// through data-action attributes handled in main.js, so this file never
// touches game rules.
import { cardDef, RELICS } from './cards.js';
import { ENEMIES, intentLabel } from './enemies.js';
import { NODE_META, reachableIds } from './run-map.js';
import { needsTarget } from './combat.js';

const RARITY = { starter:'#9aa7b4', common:'#e8e3d8', uncommon:'#39c2c9', rare:'#ffb703' };
export function cardHtml(inst, opts = {}) {
  const d = cardDef(inst);
  const cls = ['card', opts.small ? 'small' : '', opts.selected ? 'selected' : '',
    opts.unaffordable ? 'unaffordable' : '', opts.static ? 'static' : ''].join(' ');
  const attrs = opts.action ? `data-action="${opts.action}" data-arg="${opts.arg ?? ''}"` : '';
  return `<div class="${cls}" ${attrs} style="--rar:${RARITY[d.rarity]}" title="${d.name}: ${d.text}">
    <div class="card-top"><span class="cost">${d.cost}</span><span class="card-name">${d.name}</span></div>
    <div class="card-art">${d.glyph}</div>
    <div class="card-type">${d.type} · ${d.rarity}</div>
    <div class="card-text">${d.text}</div>
    ${opts.key ? `<div class="card-key">${opts.key}</div>` : ''}
    ${opts.price != null ? `<div class="card-price">🪙 ${opts.price}</div>` : ''}
  </div>`;
}
function relicRow(S) {
  if (!S.relics.length) return '<span class="dim">no relics yet</span>';
  return S.relics.map(id => `<span class="relic" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].glyph}</span>`).join('');
}
export function hudHtml(S) {
  return `<header id="hud">
    <div class="hud-title">🌋 EMBERBOUND</div>
    <div class="hud-item hp" title="Health">❤ ${S.hp}/${S.maxHp}</div>
    <div class="hud-item gold" title="Gold">🪙 ${S.gold}</div>
    <div class="hud-item" title="Floor">🏯 Floor ${Math.min(S.floor + 1, 9)}/9</div>
    <button class="hud-item btn" data-action="deck" title="View your deck">🂠 Deck ${S.deck.length}</button>
    <div class="hud-item relics" title="Relics">${relicRow(S)}</div>
    <button class="hud-item btn" data-action="mute" title="Toggle sound">${S.muted ? '🔇' : '🔊'}</button>
  </header>`;
}
function enemySvg(e) {
  const c = e.hue, dark = '#1a1210';
  const eye = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe9a8"/><circle cx="${x}" cy="${y}" r="${r / 2}" fill="${dark}"/>`;
  const shapes = {
    imp: `<path d="M50 8 L64 34 L88 26 L76 52 Q92 78 70 96 L30 96 Q8 78 24 52 L12 26 L36 34 Z" fill="${c}"/>${eye(38,58)}${eye(62,58)}<path d="M38 78 Q50 86 62 78" stroke="${dark}" stroke-width="4" fill="none"/>`,
    husk: `<path d="M50 6 Q86 30 80 70 Q76 96 50 96 Q24 96 20 70 Q14 30 50 6Z" fill="${c}" opacity=".9"/><ellipse cx="50" cy="52" rx="17" ry="24" fill="${dark}"/>${eye(50,44,5)}<path d="M24 84 Q50 72 76 84" stroke="#bff3f7" stroke-width="4" fill="none"/>`,
    acolyte: `<path d="M50 4 L78 96 L22 96Z" fill="${c}"/><circle cx="50" cy="34" r="15" fill="${dark}"/>${eye(44,34,3)}${eye(56,34,3)}<path d="M50 52 L50 88 M38 68 L62 68" stroke="#ffe9a8" stroke-width="4"/>`,
    brute: `<path d="M18 96 L14 44 Q16 14 50 12 Q84 14 86 44 L82 96Z" fill="${c}"/><path d="M14 44 L2 74 L20 78 M86 44 L98 74 L80 78" stroke="${c}" stroke-width="12" fill="none"/>${eye(38,40,5)}${eye(62,40,5)}<path d="M34 66 L44 60 L54 66 L64 60" stroke="${dark}" stroke-width="5" fill="none"/>`,
    wraith: `<path d="M50 4 Q84 22 78 60 L70 96 L58 76 L50 96 L42 76 L30 96 L22 60 Q16 22 50 4Z" fill="${c}" opacity=".85"/><ellipse cx="50" cy="38" rx="13" ry="17" fill="${dark}"/>${eye(45,36,3)}${eye(55,36,3)}`,
    golem: `<rect x="22" y="26" width="56" height="70" rx="10" fill="${c}"/><rect x="34" y="4" width="32" height="28" rx="6" fill="${c}"/><rect x="2" y="34" width="18" height="52" rx="8" fill="${c}"/><rect x="80" y="34" width="18" height="52" rx="8" fill="${c}"/>${eye(43,18,4)}${eye(57,18,4)}<path d="M38 60 L62 60 M50 60 L50 84" stroke="#7a3b00" stroke-width="5"/>`,
    priest: `<path d="M50 2 L84 96 L16 96Z" fill="${c}"/><circle cx="50" cy="30" r="16" fill="#eaf6ff"/>${eye(44,30,3)}${eye(56,30,3)}<path d="M30 78 Q50 62 70 78" stroke="#eaf6ff" stroke-width="5" fill="none"/><circle cx="50" cy="56" r="6" fill="#ffe9a8"/>`,
    queen: `<path d="M50 0 L62 20 L88 8 L78 34 Q96 60 80 96 L20 96 Q4 60 22 34 L12 8 L38 20Z" fill="${c}"/><circle cx="50" cy="48" r="20" fill="#2b0a12"/>${eye(42,46,4)}${eye(58,46,4)}<path d="M36 68 Q50 58 64 68" stroke="#ffd60a" stroke-width="4" fill="none"/><path d="M26 96 Q50 78 74 96" stroke="#ffb703" stroke-width="6" fill="none"/>`,
  };
  return `<svg viewBox="0 0 100 100" class="enemy-art" aria-label="${e.name}">${shapes[e.shape] || shapes.imp}</svg>`;
}
function statusChips(x) {
  const chips = [];
  if (x.block) chips.push(`<span class="chip block" title="Block absorbs damage">🛡 ${x.block}</span>`);
  if (x.burn) chips.push(`<span class="chip burn" title="Burn: takes this damage at turn start, then decays">🔥 ${x.burn}</span>`);
  if (x.weak) chips.push(`<span class="chip weak" title="Weak: deals 25% less damage">⬇ Weak ${x.weak}</span>`);
  if (x.vuln) chips.push(`<span class="chip vuln" title="Vulnerable: takes 50% more damage">💢 Vuln ${x.vuln}</span>`);
  if (x.str) chips.push(`<span class="chip str" title="Strength: +damage on attacks">💪 ${x.str}</span>`);
  return chips.join('');
}
function floaters(S, target) {
  const now = Date.now();
  return S.combat.floaters.filter(f => f.target === target && f.until > now)
    .map((f, i) => `<div class="floater ${f.cls}" style="animation-delay:${i * 0.08}s">${f.text}</div>`).join('');
}
function combatHtml(S) {
  const C = S.combat;
  const targeting = C.selected != null;
  const enemies = C.enemies.map((e, i) => {
    if (e.hp <= 0) return `<div class="enemy dead">${enemySvg(e)}<div class="enemy-name">ash</div></div>`;
    const move = ENEMIES[e.defId].moves[e.moveIdx % ENEMIES[e.defId].moves.length];
    const intent = intentLabel(move, e);
    const flash = e.flashUntil > Date.now() ? ' flash' : '';
    return `<div class="enemy${e.boss ? ' boss' : ''}${flash}${targeting ? ' targetable' : ''}"
        data-action="enemy" data-arg="${i}" title="${e.name} — intent: ${intent.title}${targeting ? '. Click to target!' : ''}">
      <div class="intent" title="${intent.title}">${intent.icon} ${intent.text}</div>
      <div class="float-zone">${floaters(S, 'enemy' + e.uid)}</div>
      ${enemySvg(e)}
      <div class="enemy-name">${e.name}${e.elite ? ' ★' : ''}</div>
      <div class="hpbar"><div class="hpfill" style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></div>
        <span>❤ ${e.hp}/${e.maxHp}</span></div>
      <div class="chips">${statusChips(e)}</div>
    </div>`;
  }).join('');
  const hand = C.hand.map((inst, i) => cardHtml(inst, {
    action: 'card', arg: i, key: i + 1, selected: C.selected === i,
    unaffordable: cardDef(inst).cost > C.energy,
  })).join('');
  const selDef = targeting ? cardDef(C.hand[C.selected]) : null;
  return `${hudHtml(S)}
  <main id="combat">
    <section id="arena">
      <div id="player-zone">
        <div class="float-zone">${floaters(S, 'player')}</div>
        <div id="player-art" title="You, the coal-keeper">🧙</div>
        <div class="enemy-name">Coal-Keeper (you)</div>
        <div class="hpbar player"><div class="hpfill" style="width:${S.hp / S.maxHp * 100}%"></div>
          <span>❤ ${S.hp}/${S.maxHp}</span></div>
        <div class="chips">${statusChips(C)}${C.retainBlock ? '<span class="chip str">♜ Block kept</span>' : ''}</div>
      </div>
      <div id="enemies">${enemies}</div>
      <aside id="log"><div class="log-title">Turn ${C.turn} · combat log</div>
        ${C.log.map(l => `<div>${l}</div>`).join('')}</aside>
    </section>
    ${targeting ? `<div id="target-banner">🎯 ${selDef.name}: click an enemy to strike — Esc to cancel</div>` : ''}
    <section id="hand-row">
      <div class="pile" data-action="deck" title="Draw pile — click to view deck">🂠<b>${C.drawPile.length}</b><small>draw</small></div>
      <div id="energy" title="Energy: spend it to play cards, refills each turn">
        <div class="energy-orb">${C.energy}</div><small>ENERGY / 3</small></div>
      <div id="hand">${hand || '<div class="dim big">hand empty — end the turn</div>'}</div>
      <div class="pile" title="Discard pile">♻<b>${C.discard.length}</b><small>discard</small></div>
      <div class="pile" title="Exhausted cards (gone this combat)">✦<b>${C.exhaust.length}</b><small>exhaust</small></div>
      <button id="end-turn" data-action="end-turn" title="End turn (E or Enter)">END<br>TURN ⏭</button>
    </section>
    <div id="hint">Keys 1–9 select a card · click a card, then an enemy for attacks · E ends turn</div>
  </main>`;
}
function mapHtml(S) {
  const reach = new Set(reachableIds(S.map, S.currentNode));
  const W = 880, H = 612, rows = S.map.length;
  const pos = n => ({ x: (n.idx + 1) * W / (S.map[n.floor].length + 1), y: H - 40 - n.floor * (H - 80) / (rows - 1) });
  let edges = '', nodes = '';
  for (const row of S.map) for (const n of row) {
    const p = pos(n);
    for (const nid of n.next) {
      const t = S.map.flat().find(m => m.id === nid), q = pos(t);
      const hot = S.currentNode === n.id;
      edges += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" class="edge${hot ? ' hot' : ''}"/>`;
    }
  }
  for (const row of S.map) for (const n of row) {
    const p = pos(n), meta = NODE_META[n.type];
    const state = n.id === S.currentNode ? 'current' : reach.has(n.id) ? 'reachable' : n.visited ? 'visited' : 'locked';
    nodes += `<g class="node ${state}" ${state === 'reachable' ? `data-action="node" data-arg="${n.id}"` : ''}
        transform="translate(${p.x},${p.y})">
      <title>${meta.label} — floor ${n.floor + 1}${state === 'reachable' ? ' (click to enter)' : ''}</title>
      <circle r="${n.type === 'boss' ? 32 : 24}" fill="#241a16" stroke="${meta.color}" stroke-width="${state === 'reachable' ? 5 : 3}"/>
      <text class="node-icon" y="8">${meta.icon}</text>
      ${state === 'reachable' || state === 'current' || n.type === 'boss'
        ? `<text class="node-label" y="${n.type === 'boss' ? -42 : 39}">${meta.label}</text>` : ''}
    </g>`;
  }
  const legend = Object.values(NODE_META).map(m =>
    `<span style="color:${m.color}">${m.icon} ${m.label}</span>`).join(' · ');
  return `${hudHtml(S)}<main id="map-screen">
    <h1>🗺 The Drowned Shrine — choose your next room</h1>
    <p class="sub">Glowing rooms are reachable. The Caldera Queen waits at the summit (floor 9).</p>
    <svg id="map" viewBox="0 0 ${W} ${H}">${edges}${nodes}</svg>
    <div id="legend">${legend}</div>
  </main>`;
}
function rewardHtml(S) {
  const R = S.reward;
  return `${hudHtml(S)}<main class="panel-screen">
    <h1>🏆 Victory! <span class="gold">+${R.gold} gold</span></h1>
    ${R.relic ? `<p class="big">Relic claimed: <b>${RELICS[R.relic].glyph} ${RELICS[R.relic].name}</b> — ${RELICS[R.relic].text}</p>` : ''}
    <p class="sub">Choose 1 card to add to your deck (${S.deck.length} cards), or skip.</p>
    <div class="card-row">${R.cards.map((inst, i) =>
      cardHtml(inst, { action: 'reward-card', arg: i })).join('')}</div>
    <button class="big-btn" data-action="reward-skip">Skip card → map</button>
  </main>`;
}
function shopHtml(S) {
  const sh = S.shop;
  const cards = sh.cards.map((c, i) => c.sold
    ? '<div class="card sold">SOLD</div>'
    : cardHtml({ id: c.id, up: false }, { action: 'shop-card', arg: i, price: c.price,
        unaffordable: S.gold < c.price })).join('');
  return `${hudHtml(S)}<main class="panel-screen">
    <h1>🪙 Ash-Merchant's Stall</h1>
    <p class="sub">You have <b class="gold">🪙 ${S.gold} gold</b>. Click a card to buy it into your deck (${S.deck.length} cards).</p>
    <div class="card-row">${cards}</div>
    <div class="shop-row">
      ${sh.relic && !sh.relicSold
        ? `<button class="big-btn" data-action="shop-relic" ${S.gold < sh.relicPrice ? 'disabled' : ''}>
             ${RELICS[sh.relic].glyph} ${RELICS[sh.relic].name} — 🪙 ${sh.relicPrice}<br>
             <small>${RELICS[sh.relic].text}</small></button>`
        : '<span class="dim">relic sold</span>'}
      <button class="big-btn" data-action="shop-remove" ${sh.removed || S.gold < sh.removePrice ? 'disabled' : ''}>
        ✂ Remove a card — 🪙 ${sh.removePrice}${sh.removed ? ' (done)' : ''}</button>
      <button class="big-btn primary" data-action="leave">Leave → map</button>
    </div>
    ${S.message ? `<p class="msg">${S.message}</p>` : ''}
  </main>`;
}
function restHtml(S) {
  return `${hudHtml(S)}<main class="panel-screen">
    <h1>🔥 Rest Site — a brazier still burns</h1>
    <p class="sub">HP ${S.hp}/${S.maxHp} · deck ${S.deck.length} cards. Choose one:</p>
    <div class="shop-row">
      <button class="big-btn" data-action="rest-heal">💤 Rest<br><small>Heal ${Math.round(S.maxHp * 0.3)} HP (30%)</small></button>
      <button class="big-btn" data-action="rest-upgrade">🔨 Stoke a card<br><small>Upgrade one card permanently (+)</small></button>
    </div>
    ${S.message ? `<p class="msg">${S.message}</p>` : ''}
  </main>`;
}
function treasureHtml(S) {
  const t = S.treasure;
  return `${hudHtml(S)}<main class="panel-screen">
    <h1>💎 Sunken Reliquary</h1>
    <p class="big">${t.relic
      ? `Inside: <b>${RELICS[t.relic].glyph} ${RELICS[t.relic].name}</b> — ${RELICS[t.relic].text}`
      : `Inside: <b class="gold">🪙 ${t.gold} gold</b>`}</p>
    <button class="big-btn primary" data-action="treasure-take">Take it → map</button>
  </main>`;
}
function pickCardHtml(S) {
  // Shared overlay-ish screen for upgrade / remove: click a deck card.
  const mode = S.pickMode;
  return `${hudHtml(S)}<main class="panel-screen">
    <h1>${mode === 'upgrade' ? '🔨 Choose a card to upgrade (+)' : '✂ Choose a card to remove forever'}</h1>
    <div class="deck-grid">${S.deck.map((inst, i) =>
      cardHtml(inst, { small: true, action: 'pick-card', arg: i })).join('')}</div>
    <button class="big-btn" data-action="pick-cancel">Cancel</button>
  </main>`;
}
function titleHtml(S) {
  return `<main id="title">
    <div class="title-volcano">🌋</div>
    <h1>EMBERBOUND</h1>
    <p class="tagline">A coal-keeper climbs a drowned volcano shrine.<br>
      Build your deck. Read the intents. Dethrone the Caldera Queen.</p>
    <div class="title-rules">
      <span>⚔ branching map, 9 floors</span><span>🂠 deck + hand + discard</span>
      <span>🔶 3 energy / turn</span><span>🔥 Burn · Weak · Vulnerable</span>
      <span>💎 relics, shop, rest sites</span><span>👑 boss at the summit</span>
    </div>
    <button class="big-btn primary huge" data-action="new-run">▶ NEW RUN</button>
    <p class="dim">Seed <b>${S.seed}</b> — same seed, same shrine (?seed=123 to share).
      Mouse + keys 1–9, E ends turn.</p>
  </main>`;
}
function endHtml(S, won) {
  const st = S.stats;
  return `${hudHtml(S)}<main class="panel-screen">
    <div class="title-volcano">${won ? '👑' : '💀'}</div>
    <h1>${won ? 'THE QUEEN IS ASH — YOU WIN!' : 'THE SHRINE CLAIMS ANOTHER KEEPER'}</h1>
    <p class="big">Floors cleared <b>${st.floors}</b> · cards in deck <b>${S.deck.length}</b> ·
      gold <b>🪙 ${S.gold}</b> · turns <b>${st.turns}</b> · cards played <b>${st.cardsPlayed}</b> ·
      relics <b>${S.relics.length}</b></p>
    <button class="big-btn primary huge" data-action="new-run">▶ NEW RUN</button>
  </main>`;
}
function deckOverlay(S) {
  const sorted = [...S.deck].sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
  return `<div id="overlay"><div id="overlay-box">
    <h2>🂠 Your deck — ${S.deck.length} cards</h2>
    <div class="deck-grid">${sorted.map(inst => cardHtml(inst, { small: true, static: true })).join('')}</div>
    <button class="big-btn primary" data-action="close-deck">Close (Esc)</button>
  </div></div>`;
}
export function render(S) {
  const screens = {
    title: titleHtml, map: mapHtml, combat: combatHtml, reward: rewardHtml,
    shop: shopHtml, rest: restHtml, treasure: treasureHtml, pick: pickCardHtml,
    win: s => endHtml(s, true), death: s => endHtml(s, false),
  };
  document.getElementById('app').innerHTML =
    (screens[S.screen] || titleHtml)(S) + (S.overlay === 'deck' ? deckOverlay(S) : '');
}
export { needsTarget };
