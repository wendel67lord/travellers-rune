// Spells: what they are, how to brew them, and what happens when somebody casts one.
import { ITEMS, SMELTS, CLASSES, perkOf } from './items.js';
import { KINDS, hostile, wound, hurt, emit, groundAt, move, blocked, held, angDiff } from './sim.js';
const D = (name, school, col, mana, cool, lvl, dmg, info, joke) => ({ name, school, col, mana, cool, lvl, dmg, info, joke });
export const SPELLS = {
  storm: D('Arrow Storm', 'Bone', '#c9b98a', 28, 6, 3, 15, 'Arrows rain on the spot you point at.', 'Weather forecast: pointy.'),
  boulder: D('Boulder Toss', 'Stone', '#9a958a', 24, 4, 4, 85, 'Hurls a boulder where you point. Cracks stone creatures.', 'Finders keepers. Catchers weepers.'),
  firebolt: D('Firebolt', 'Fire', '#f0782a', 12, .9, 1, 42, 'A quick bolt that sets its target alight.', 'The answer to most questions.'),
  grasp: D('Grasping Dead', 'Blood', '#8a9a5e', 26, 8, 4, 9, 'Hands burst from the ground and hold everything there.', 'They just want to hold hands.'),
  quake: D('Shockwave', 'Stone', '#c4a070', 22, 5, 5, 58, 'Knocks back everything around you.', 'Personal space, enforced.'),
  nova: D('Frost Nova', 'Ice', '#8fd6ea', 24, 6, 12, 44, 'Chills and slows everything around you.', 'Everyone, chill.'),
  step: D('Frost Step', 'Ice', '#bfe9f5', 16, 3.5, 12, 34, 'Blink to where you point, leaving a burst of ice behind.', 'Leave the party without saying goodbye.'),
  icicles: D('Icicle Volley', 'Ice', '#dff6fc', 18, 1.6, 15, 27, 'Throws a fan of five icicles.', 'Winter, but faster.'),
  chain: D('Chain Lightning', 'Storm', '#a9b8ff', 30, 4, 10, 60, 'Leaps between up to five enemies.', 'Sharing is caring.'),
  mend: D('Mend', 'Holy', '#e8d9a8', 35, 14, 6, 0, 'Heals a third of your health over three seconds.', 'Rub some light on it.'),
  siphon: D('Blood Siphon', 'Blood', '#c4434a', 22, 3, 8, 46, 'Drains an enemy and gives you half of it.', 'Finders, keepers, bleeders.'),
  ward: D('Stone Ward', 'Stone', '#a8a49a', 28, 16, 7, 0, 'Soaks up the next blows for ten seconds.', 'Be the wall you want to see in the world.'),
  star: D('Falling Star', 'Fire', '#ffb84a', 55, 18, 22, 190, 'A star falls where you point. Do not stand there.', 'Make a wish. Quickly.'),
  gust: D('Gust', 'Storm', '#cfd8dc', 12, 2.2, 2, 14, 'A blast of wind that throws enemies away.', 'Bless you.'),
};
for (const k in SPELLS) { const s = SPELLS[k]; ITEMS['scroll_' + k] = { name: 'Scroll of ' + s.name, kind: 'scroll', slot: 6, spell: k, col: s.col, q: s.lvl > 20 ? 'legendary' : s.lvl > 11 ? 'epic' : s.lvl > 6 ? 'rare' : 'uncommon', info: s.info }; }
// Cauldron: one part water, one sheet of paper, and whatever else is in your pockets
for (const [k, need] of [['storm', { arrow: 12, bone: 2 }], ['boulder', { stone: 12, flint: 2 }], ['firebolt', { lump: 4, petals: 2 }], ['grasp', { rotten: 6, bone: 3 }], ['quake', { stone: 8, bone: 6 }], ['gust', { feather: 6, shortgrass: 4 }], ['mend', { petals: 8, beet: 2 }], ['ward', { obsidian: 1, stone: 16 }], ['siphon', { rotten: 4, beef: 2, petals: 2 }], ['chain', { copperbar: 6, iron: 2 }], ['nova', { packedice: 8, dust: 2 }], ['step', { frostsand: 6, dust: 2 }], ['icicles', { packedice: 6, arrow: 5, dust: 1 }], ['star', { dust: 6, nugget: 4, lump: 8 }]]) SMELTS.push({ cat: 'Smelt', at: ['cauldron'], out: 'scroll_' + k, n: 1, need: { water: 1, paper: 1, ...need } });
// Who carries which spell. The harder the creature, the more often it lets go of one
const FROM = { zombie: ['grasp', .03], skeleton: ['storm', .035], ashling: ['firebolt', .04], husk: ['quake', .05], archer: ['storm', .055], cairn: ['boulder', .08], slime: ['step', .08], frozen: ['nova', .085], wisp: ['icicles', .1], rime: ['boulder', .14] };
const DEEP = ['gust', 'mend', 'siphon', 'chain', 'ward', 'star'], TRICK = { zombie: 'hands', skeleton: 'arrows', husk: 'bolts', archer: 'arrows', ashling: 'fire', cairn: 'rocks', frozen: 'ice', slime: 'ice', rime: 'rocks' };
export const canWiz = k => !!TRICK[k];
const JEWELS = Object.keys(ITEMS).filter(k => ITEMS[k].kind === 'jewel');
export function loot(w, e) { // scrolls and jewellery, on top of the usual
  const out = [], luck = (1 + perkOf(w.char, 'luck')) * (w.level?.loot || 1), K = KINDS[e.kind], f = FROM[e.kind], cold = !!K.cold, r = Math.random; if (f && r() < f[1] * luck * (e.wiz ? 6 : 1)) out.push(['scroll_' + (e.wiz && r() < .6 ? DEEP[Math.floor(r() * (cold ? 6 : 5))] : f[0]), 1]); if (e.wiz) { if (r() < .5) out.push(['paper', 1 + Math.floor(r() * 2)]); if (r() < .07 * luck) out.push([cold ? 'staff' : 'wand', 1]); if (cold) out.push(['dust', 1 + Math.floor(r() * 2)]); }
  if (r() < (cold ? .05 : K.night ? .018 : .03) * luck * (e.wiz ? 2 : 1)) { const l = JEWELS.filter(k => cold === (ITEMS[k].lvl > 30)); out.push([l[Math.floor(r() * l.length)], 1]); } return out;
}
/* ---- your own spells ---- */
export function known(w) { const g = w.char.gear[6], h = held(w), out = []; if (g) { const it = ITEMS[g.id]; if (it.kind === 'scroll') out.push({ k: it.spell }); else for (const s of g.spells || []) if (s) out.push({ k: ITEMS[s.id].spell }); } if (h?.sp) out.push({ k: h.sp, sword: true }); return out; }
export const maxMana = w => 100 + Math.min(100, w.char.level * 2) + perkOf(w.char, 'mana');
export const spellPower = w => { const h = held(w); return (1 + w.char.level * .025) * (1 + perkOf(w.char, 'magic')) * (1 + (ITEMS[h?.id]?.magic || 0) * (1 + (h?.up || 0) * .2)); };
export function tryCast(w, inp) {
  const p = w.player, l = known(w); if (!l.length) return emit(w, 'deny', { text: 'You have no spells. Put a scroll or a spell book in its slot' }); const q = l[p.pick = Math.min(p.pick || 0, l.length - 1)], S = SPELLS[q.k]; if (p.state !== 'free' || p.mount) return;
  if (!w.creative) { if (w.char.level < S.lvl) return emit(w, 'deny', { text: `${S.name} needs level ${S.lvl}` }); if ((p.cools?.[q.k] || 0) > 0) return emit(w, 'deny', { text: `${S.name} is not ready` }); if (p.mana < S.mana) return emit(w, 'deny', { text: 'Not enough mana' }); p.mana -= S.mana; }
  (p.cools ||= {})[q.k] = S.cool; const [sx, sz] = inp.spot || [p.x + Math.sin(inp.aim) * 6, p.z + Math.cos(inp.aim) * 6], d = Math.min(12, Math.hypot(sx - p.x, sz - p.z)), a = d > .3 ? Math.atan2(sx - p.x, sz - p.z) : inp.aim; p.a = a; p.spell = { k: q.k, x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }; p.state = 'cast'; p.t = 0; p.hitDone = false; emit(w, 'incant', { x: p.x, y: p.y, z: p.z, col: S.col, school: S.school });
}
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), foes = w => w.enemies.filter(e => hostile(e) && e.state !== 'rise');
function zap(w, e, dmg, from, k, k2 = 'spell') { const d = flat(e, from) || 1, K = KINDS[e.kind], fit = k2 === 'fire' && K.cold ? 1.4 : k2 === 'ice' && K.cold ? .4 : k2 === 'rock' && K.body === 'stone' ? 1.6 : 1; wound(w, e, (e.x - from.x) / d, (e.z - from.z) / d, k, Math.max(1, Math.round(dmg * fit)), fit, k > 4, k2); if (k2 === 'fire' && e.state !== 'dead') e.fire = { t: 3, dmg: dmg * .12, tick: .5 }; if (k2 === 'ice' && e.state !== 'dead') e.slowT = 3; }
const around = (w, at, r, fn, dy = 2.5) => { for (const e of foes(w)) if (flat(e, at) < r + e.r && Math.abs(e.y - at.y) < dy) fn(e); };
export function unleash(w) {
  const p = w.player, { k, x, z } = p.spell, S = SPELLS[k], dmg = S.dmg * spellPower(w), y = groundAt(w, x, z, p.y + 3), at = { x, y, z }, M = w.magic ||= []; emit(w, 'cast2', { k, school: S.school, col: S.col, x: p.x, y: p.y, z: p.z }); w.char.did.cast = (w.char.did.cast || 0) + 1;
  if (k === 'storm') M.push({ k, ...at, r: 2.7, t: 0, life: 1.9, tick: .35, every: .22, dmg }); else if (k === 'grasp') M.push({ k, ...at, r: 2.5, t: 0, life: 2.8, tick: .1, every: .45, dmg });
  else if (k === 'boulder' || k === 'star') M.push({ k, ...at, fx: k === 'star' ? x + 5 : p.x, fy: k === 'star' ? y + 15 : p.y + 2, fz: k === 'star' ? z - 5 : p.z, r: k === 'star' ? 3.4 : 1.9, t: 0, life: k === 'star' ? 1.15 : .6, dmg });
  else if (k === 'firebolt' || k === 'icicles') { let vy = 0, best = 14; for (const e of foes(w)) { const d = flat(e, p); if (d < best && d > .4 && Math.abs(angDiff(Math.atan2(e.x - p.x, e.z - p.z), p.a)) < .6 / d + .08) { best = d; vy = (e.y + e.h * .5 - p.y - 1.2) / d; } } for (const o of k === 'icicles' ? [-.24, -.12, 0, .12, .24] : [0]) M.push({ k, x: p.x + Math.sin(p.a) * .6, y: p.y + 1.2, z: p.z + Math.cos(p.a) * .6, dx: Math.sin(p.a + o), dz: Math.cos(p.a + o), vy, v: k === 'icicles' ? 21 : 19, t: 0, life: 1, dmg, bolt: true }); }
  else if (k === 'quake' || k === 'nova') { M.push({ k, x: p.x, y: p.y, z: p.z, r: 4.2, t: 0, life: .5, dmg: 0 }); around(w, p, 4.2, e => zap(w, e, dmg, p, k === 'quake' ? 11 : 3, k === 'nova' ? 'ice' : 'rock')); if (k === 'quake') emit(w, 'slam', { x: p.x, y: p.y, z: p.z }); }
  else if (k === 'gust') { M.push({ k, x: p.x, y: p.y, z: p.z, a: p.a, t: 0, life: .5, dmg: 0 }); around(w, p, 6, e => { if (Math.abs(angDiff(Math.atan2(e.x - p.x, e.z - p.z), p.a)) < .8) zap(w, e, dmg, p, 15); }); }
  else if (k === 'step') { const from = { x: p.x, y: p.y, z: p.z }; M.push({ k: 'nova', ...from, r: 2.4, t: 0, life: .4, dmg: 0 }); around(w, from, 2.4, e => zap(w, e, dmg, from, 4, 'ice')); const n = 24, sx = (x - p.x) / n, sz = (z - p.z) / n, gy = p.y; for (let i = 0; i < n; i++) { const nx = p.x + sx, nz = p.z + sz, ny = groundAt(w, nx, nz, p.y + 2.2); if (Math.abs(nx) > w.t.half - 26 || Math.abs(nz) > w.t.half - 26 || ny > gy + 3 || blocked(w, p, nx, Math.max(p.y, ny), nz)) break; p.x = nx; p.z = nz; p.y = Math.max(ny, Math.min(p.y, ny + 1)); } p.gy = p.y; p.vy = 0; p.inv = .3; M.push({ k: 'puff', x: p.x, y: p.y, z: p.z, t: 0, life: .4, col: S.col }); }
  else if (k === 'chain' || k === 'siphon') { let q = foes(w).filter(e => flat(e, p) < 13 && Math.abs(e.y - p.y) < 5).sort((a, b) => flat(a, at) - flat(b, at))[0]; if (!q || flat(q, at) > 5) { emit(w, 'deny', { text: 'Nothing there to strike' }); if (!w.creative) p.mana = Math.min(maxMana(w), p.mana + S.mana); p.cools[k] = .5; return; } if (k === 'siphon') { const was = q.hp; zap(w, q, dmg, p, 1); const n = Math.round(Math.max(0, was - Math.max(0, q.hp)) * .5 / (1 + w.char.level * .02)); w.char.hp = Math.min(w.char.maxHp, w.char.hp + n); emit(w, 'heal', { x: p.x, y: p.y, z: p.z, n }); M.push({ k, t: 0, life: .5, pts: [[q.x, q.y + q.h * .6, q.z], [p.x, p.y + 1.1, p.z]] }); } else { const hit = [], pts = [[p.x, p.y + 1.4, p.z]]; let d = dmg; for (let i = 0; i < 5 && q; i++) { hit.push(q); pts.push([q.x, q.y + q.h * .6, q.z]); zap(w, q, d, i ? { x: pts[i][0], z: pts[i][2] } : p, 2); d *= .8; const from = q; q = foes(w).filter(e => !hit.includes(e) && flat(e, from) < 5.5).sort((a, b) => flat(a, from) - flat(b, from))[0]; } M.push({ k, t: 0, life: .35, pts }); } }
  else if (k === 'mend') p.mend = { t: 3, per: w.char.maxHp * .34 / 3 }; else if (k === 'ward') { p.ward = Math.round(45 + w.char.level * 2); p.wardT = 10; }
}
export function stepMagic(w, p, dt) {
  if (p.mana === undefined) p.mana = maxMana(w); p.mana = Math.min(maxMana(w), p.mana + (w.creative ? 999 : 7) * dt); for (const k in p.cools || {}) if ((p.cools[k] -= dt) <= 0) delete p.cools[k];
  if (p.mend && p.state !== 'dead') { w.char.hp = Math.min(w.char.maxHp, w.char.hp + p.mend.per * dt); if ((p.mend.t -= dt) <= 0) p.mend = null; } if (p.wardT > 0 && (p.wardT -= dt) <= 0) p.ward = 0;
  for (const m of w.magic ||= []) { m.t += dt;
    if (m.every) { if ((m.tick -= dt) <= 0) { m.tick = m.every; around(w, m, m.r, e => { zap(w, e, m.dmg, m, 0); if (m.k === 'grasp' && e.state !== 'dead' && !KINDS[e.kind].boss) e.holdT = .5; }); emit(w, 'tickspell', { k: m.k, x: m.x, y: m.y, z: m.z, r: m.r }); } }
    else if (m.bolt) { for (let i = 0; i < 3 && !m.gone; i++) { const v = m.v * dt / 3; m.x += m.dx * v; m.z += m.dz * v; m.y += m.vy * v; const e = foes(w).find(e => Math.hypot(e.x - m.x, e.z - m.z) < e.r + .3 && m.y > e.y - .2 && m.y < e.y + e.h + .3); if (e) { m.gone = true; zap(w, e, m.dmg, { x: m.x - m.dx, z: m.z - m.dz }, m.k === 'firebolt' ? 5 : 2, m.k === 'firebolt' ? 'fire' : 'ice'); } else if (w.t.solid(Math.floor(m.x), Math.floor(m.y), Math.floor(m.z))) m.gone = true; if (m.gone) emit(w, 'burstspell', { k: m.k, x: m.x, y: m.y, z: m.z }); } }
    else if ((m.k === 'boulder' || m.k === 'star') && m.t >= m.life) { emit(w, 'slam', { x: m.x, y: m.y, z: m.z, small: m.k === 'boulder' }); emit(w, 'burstspell', { k: m.k, x: m.x, y: m.y + .3, z: m.z }); around(w, m, m.r, e => zap(w, e, m.dmg, m, 8, m.k === 'star' ? 'fire' : 'rock'), 3); }
    if (m.t >= m.life) m.gone = true; }
  w.magic = w.magic.filter(m => !m.gone);
  for (const e of w.enemies) if (e.fire && e.state !== 'dead') { e.fire.t -= dt; if ((e.fire.tick -= dt) <= 0) { e.fire.tick = .5; wound(w, e, 0, 0, 0, Math.max(1, Math.round(e.fire.dmg)), 1, false, 'burn'); } if (e.fire.t <= 0 || e.wet) e.fire = null; }
}
/* ---- wizards among the dead ---- */
export const CAST = { wind: 1.25 };
export function foeCast(w, e, p) {
  const k = TRICK[e.kind], R = w.roots ||= [], ring = (n, gap, o) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = i ? gap * Math.sqrt(i) : 0, x = p.x + Math.sin(a) * q, z = p.z + Math.cos(a) * q; R.push({ x, z, y: groundAt(w, x, z, p.gy + 1.5), t: -i * .13, by: e.kind, ...o }); } };
  emit(w, 'cast2', { school: k === 'fire' ? 'Fire' : k === 'ice' ? 'Ice' : 'Bone', x: e.x, y: e.y, z: e.z });
  if (k === 'hands') ring(4, 1.5, { wind: 1, r: 1.1, dmg: 13, name: 'grasping hands', fx: 'hand' }); else if (k === 'arrows') ring(7, 1.35, { wind: .95, r: .9, dmg: 11, name: 'arrow storm', fx: 'arrow' }); else if (k === 'ice') ring(5, 1.5, { wind: 1.05, r: 1.15, dmg: 15, name: 'ice spikes', fx: 'ice' }); else if (k === 'rocks') ring(3, 2, { wind: 1.15, r: 1.6, dmg: 22, name: 'falling rocks', fx: 'rock' });
  else for (const o of k === 'fire' ? [-.2, .2] : [-.22, 0, .22]) (w.shots ||= []).push({ x: e.x + Math.sin(e.a) * .5, y: e.y + 1, z: e.z + Math.cos(e.a) * .5, dx: Math.sin(e.a + o), dz: Math.cos(e.a + o), v: 8.5, dmg: 14, name: k === 'fire' ? 'firebolt' : 'grave bolt', kind: e.kind, orb: k === 'fire' ? '#f0782a' : '#a98ad0', t: 0 });
}
