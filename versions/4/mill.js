// Turning power: wind, water and hands drive shafts, shafts drive machines. Rules only, like sim.js.
// save.mill holds one entry per placed part, so networks are found without searching the world.
import { ID, BLOCKS } from './terrain.js';
import { ITEMS, OVENS, stackOf, metaOf, ovenRecipe, isFuel, count, take } from './items.js';
import { chestAt, ovenAt, drop, deed } from './sim.js';
const kinds = k => new Set(k.split(' ').map(q => ID[q])), DIRS = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
export const MACH = { millstone: { need: 2, time: 3 }, sawmill: { need: 3, time: 2.4 }, hammer: { need: 4, time: 4 } }; // strength while working, seconds for one
const LINE = kinds('shaft millrod waterwheel greatwheel'), ALL = kinds('shaft gearbox clutch clutchoff crank millrod waterwheel greatwheel millstone sawmill hammer bellows grindstone hopper');
export const isMill = id => ALL.has(id), REACHROD = 7, SAILS = 4, SPAN = 4.2, WIND = { clear: 8, rain: 10, fog: 6, snow: 12 };
const say = (w, type, o = {}) => w.events.push({ type, ...o }), key = (x, y, z) => `${x},${y},${z}`, at = k => k.split(',').map(Number);
const pre = w => w.dim ? 'u' : '', all = w => w.save.mill ||= {}, own = (w, k) => (k[0] === 'u') === !!w.dim;
export const entry = (w, x, y, z) => all(w)[pre(w) + key(x, y, z)];
const links = (id, e, d) => id === ID.hopper || id === ID.clutchoff ? false : LINE.has(id) ? e.a === d % 3 : true;

/* ---- building ---- */
// Which way a new part lies: along whatever it can join, otherwise straight out from the face you clicked
export function layOut(w, x, y, z, id, n) {
  let a = n[0] ? 0 : n[1] ? 1 : 2; const flat = id === ID.millrod || id === ID.waterwheel || id === ID.greatwheel, joins = d => { const [i, j, k] = DIRS[d], q = entry(w, x + i, y + j, z + k); return q && links(w.t.get(x + i, y + j, z + k), q, d); }, on = b => joins(b) || joins(b + 3);
  if (id === ID.millrod) { if (a !== 1 && joins(n[a] > 0 ? a + 3 : a)) return { a, o: n[a], n: 0 }; for (const d of [3, 5, 0, 2]) if (joins(d)) return { a: d % 3, o: d < 3 ? -1 : 1, n: 0 }; return null; }
  if (!LINE.has(id)) return {}; if (!on(a) || (flat && a === 1)) for (const b of flat ? [0, 2] : [0, 2, 1]) if (on(b)) { a = b; break; } if (flat && a === 1) a = Math.abs(w.player.x - x - .5) > Math.abs(w.player.z - z - .5) ? 2 : 0; return { a };
}
export function placed(w, x, y, z, e) { all(w)[pre(w) + key(x, y, z)] = e; w.t.mill = null; }
export function broken(w, x, y, z) {
  const k = pre(w) + key(x, y, z), e = all(w)[k]; if (!e) return; delete w.save.mill[k]; w.t.mill = null; if (w.creative) return;
  for (const s of e.s || []) if (s) drop(w, s.id, s.n, x + .5, y + .5, z + .5, undefined, metaOf(s)); if (e.n) drop(w, 'sail', e.n, x + .5, y + .3, z + .5);
}
export function hang(w, x, y, z) { // one more sail on the rod
  const e = entry(w, x, y, z), held = w.char.bag[w.char.sel]; if (!e || e.n >= SAILS) return false; if (!w.creative) { if (!count(w.char.bag, 'sail')) { say(w, 'deny', { text: 'Craft sails from sticks and wool' }); return false; } if (held?.id === 'sail') { if (!--held.n) w.char.bag[w.char.sel] = null; } else take(w.char.bag, 'sail', 1); }
  e.n++; w.t.mill = null; say(w, 'place', { x, y, z, key: 'wool' }); if (e.n === SAILS) { net(w); const why = rod(w, x, y, z, e); say(w, 'note', { text: why.text || 'The sails catch the wind' }); if (!why.text) deed(w, 'windmill'); } return true;
}
function rod(w, x, y, z, e) { // sails need open air: a disc one block out from the wall
  if (!e.n) return { have: 0, text: 'Hang sails on it' }; const px = e.a === 0 ? 0 : 1, pz = e.a === 0 ? 1 : 0; let hit = 0; for (let v = -4; v <= 4; v++) for (let h = -4; h <= 4; h++) if (h * h + v * v < SPAN * SPAN && w.t.solid(x + h * px, y + v, z + h * pz)) hit++;
  if (hit) return { have: 0, text: `The sails are blocked. They need 4 clear blocks all around the rod` }; return { have: Math.round((w.dim ? 10 : WIND[w.save.sky.kind] || 8) * e.n / SAILS) };
}
function wheel(w, x, y, z, e, big) {
  const r = big ? 2 : 1, px = e.a === 0 ? 0 : 1, pz = e.a === 0 ? 1 : 0; let wet = 0, run = 0; for (let v = -r; v <= r; v++) for (let h = -r; h <= r; h++) { if ((!h && !v) || h * h + v * v > r * r + 1) continue; const a = x + h * px, b = z + h * pz; if (w.t.solid(a, y + v, b)) return { have: 0, text: `The wheel is blocked. It needs ${r} clear block${big ? 's' : ''} all around` }; if (/water|brine/.test(w.t.fluid(a, y + v, b) || '')) { wet++; const f = w.t.flow(a, b); run = Math.max(run, w.dim ? 1 : f?.[2] || Math.hypot(f?.[0] || 0, f?.[1] || 0)); } }
  return !wet ? { have: 0, text: 'It has to dip into a river' } : run < .12 ? { have: 0, text: 'This water is still. It needs a river' } : { have: big ? 8 : 4 };
}

/* ---- networks ---- */
const near = (w, x, z) => Math.hypot(x - w.player.x, z - w.player.z) < 110;
function net(w) { // join everything that touches
  const t = w.t, old = t.mill?.of || t.millOld, of = new Map(), nets = [], u = pre(w).length; for (const k in all(w)) { if (!own(w, k)) continue; const p = k.slice(u), [x, y, z] = at(p); let id = 0; if (near(w, x, z)) { id = t.get(x, y, z); if (!ALL.has(id)) { delete w.save.mill[k]; continue; } if (OVENS[BLOCKS[id].key]) continue; } else continue; of.set(p, { x, y, z, id, e: w.save.mill[k], net: null }); }
  for (const q of of.values()) { if (q.net) continue; const N = { nodes: [], have: 0, use: 0, rate: 0, ang: 0, text: '' }, todo = [q]; q.net = N; while (todo.length) { const c = todo.pop(); N.nodes.push(c); for (let d = 0; d < 6; d++) if (links(c.id, c.e, d)) { const [i, j, k] = DIRS[d], o = of.get(key(c.x + i, c.y + j, c.z + k)); if (o && !o.net && links(o.id, o.e, d)) { o.net = N; todo.push(o); } } }
    for (const c of N.nodes) { const was = old?.get(key(c.x, c.y, c.z))?.net; if (was && was.rate >= N.rate) { N.rate = was.rate; N.ang = was.ang; } const g = c.id === ID.millrod ? rod(w, c.x, c.y, c.z, c.e) : c.id === ID.waterwheel ? wheel(w, c.x, c.y, c.z, c.e, 0) : c.id === ID.greatwheel ? wheel(w, c.x, c.y, c.z, c.e, 1) : null; if (g) { c.give = g.have; c.text = g.text; if (g.have && c.id !== ID.millrod) c.wet = 1; } } nets.push(N); }
  t.millOld = of; t.mill = { nets, of }; w.millT = 1.5; return t.mill;
}
const slots = e => e.s ||= [null, null, null], oven = id => OVENS[BLOCKS[id].key], room = (box, id, n) => !box || (box.id === id && box.n + n <= stackOf(id));
export const millOven = (w, q) => { const e = entry(w, q.x, q.y, q.z) || (all(w)[pre(w) + key(q.x, q.y, q.z)] = {}); slots(e); e.cook ||= 0; return e; };
export const heated = (w, x, y, z) => { let n = 0; for (const [i, , k] of DIRS) { const q = w.t.mill?.of.get(key(x + i, y, z + k)); if ((i || k) && q?.id === ID.bellows) n = Math.max(n, q.net.rate); } return 1 + n; }; // bellows beside an oven: up to twice as fast
function lit(w, c) { for (const [i, , k] of DIRS) if (i || k) { const id = w.t.get(c.x + i, c.y, c.z + k); if (oven(id) && w.save.ovens?.[pre(w) + key(c.x + i, c.y, c.z + k)]?.burn > 0) return true; } return false; }
export function stepMill(w, dt, still) {
  if (!Object.keys(all(w)).length) { w.t.mill = null; return; } let M = w.t.mill; if (!M || (w.millT -= dt) <= 0) M = net(w); const p = w.player; w.millS = (w.millS || 0) - dt; let loud = null, best = 26;
  for (const N of M.nets) {
    let have = 0, use = 0; for (const c of N.nodes) { const e = c.e, k = BLOCKS[c.id].key; c.busy = false; if (c.id === ID.crank) { e.t = Math.max(0, (e.t || 0) - dt); c.give = e.t > 0 ? 2 : 0; } have += c.give || 0;
      if (MACH[k]) { const s = slots(e), r = s[0] && ovenRecipe(k, s[0].id); c.r = r && s[0].n >= Object.values(r.need)[0] && room(s[2], r.out, r.n + (r.luck ? 1 : 0)) ? r : null; if (c.r) { c.busy = true; use += MACH[k].need; } else e.cook = 0; } else if (c.id === ID.bellows && lit(w, c)) { c.busy = true; use += 2; } else if (c.id === ID.grindstone && c.e.t > 0) { c.busy = true; use += 2; } }
    N.have = have; N.use = use; const goal = have ? Math.min(1, have / Math.max(use, 1)) : 0; N.rate += Math.sign(goal - N.rate) * Math.min(Math.abs(goal - N.rate), dt * .8); N.ang += dt * N.rate * 1.15;
    if (N.rate > .05) for (const c of N.nodes) { const e = c.e, k = BLOCKS[c.id].key, d = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z), snd = c.busy && MACH[k] ? k : c.id === ID.bellows && c.busy ? 'bellows' : c.wet ? 'wheel' : c.id === ID.millrod && c.give ? 'sails' : 0; if (snd && d * (MACH[k] ? 1 : 1.3) < best) { best = d; loud = { x: c.x, y: c.y, z: c.z, k: snd }; } if (!c.busy) continue;
      if (c.id === ID.grindstone) { if ((e.t -= dt * N.rate) <= 0) { e.t = 0; w.char.buffs.keen = 300; deed(w, 'grind'); say(w, 'blessed', { k: 'keen' }); } continue; } if (!c.r) continue; e.cook = (e.cook || 0) + dt * N.rate;
      if (e.cook >= MACH[k].time) { e.cook = 0; const s = e.s, r = c.r, n = Object.values(r.need)[0], out = r.n + (r.luck && Math.random() < r.luck ? 1 : 0); if (!(s[0].n -= n)) s[0] = null; if (s[2]) s[2].n += out; else s[2] = { id: r.out, n: out }; w.char.did ||= {}; deed(w, 'mill:' + r.out); } }
  }
  if (loud && w.millS <= 0) { w.millS = 1.9 + Math.random() * .3; say(w, 'millwork', loud); } if (!still) hoppers(w, M, dt);
}
function hoppers(w, M, dt) { // one thing at a time, straight down. A stack of hoppers is one long chute
  if ((w.hopT = (w.hopT || 0) - dt) > 0) return; w.hopT = .5; const box = (x, y, z, up) => { const id = w.t.get(x, y, z), k = BLOCKS[id].key; if (id === ID.chest) return { s: chestAt(w, x, y, z), from: null, to: () => null }; if (MACH[k]) return { s: millOven(w, { x, y, z }).s, from: [2], to: q => ovenRecipe(k, q) ? [0] : [] }; if (OVENS[k]) return { s: ovenAt(w, { x, y, z }).s, from: [2], to: q => ovenRecipe(k, q) && !(isFuel(q) && !ovenAt(w, { x, y, z }).s[1]) ? [0] : isFuel(q) ? [1] : [] }; return null; };
  for (const c of M.of.values()) { if (c.id !== ID.hopper || w.t.get(c.x, c.y + 1, c.z) === ID.hopper) continue; let b = c.y - 1; while (w.t.get(c.x, b, c.z) === ID.hopper) b--; const to = box(c.x, b, c.z), from = box(c.x, c.y + 1, c.z); if (!to) continue;
    const put = s => { const list = to.to(s.id) || to.s.map((_, i) => i), max = stackOf(s.id); let i = max > 1 ? list.find(i => to.s[i]?.id === s.id && to.s[i].n < max) : undefined; if (i !== undefined) { to.s[i].n++; return true; } i = list.find(i => !to.s[i]); if (i === undefined) return false; to.s[i] = { ...s, n: 1 }; return true; };
    let done = false; if (from) for (const i of from.from || from.s.keys()) if (from.s[i] && put(from.s[i])) { if (!--from.s[i].n) from.s[i] = null; done = true; break; }
    if (!done && !from) for (const d of w.drops) if (d.n > 0 && Math.abs(d.x - c.x - .5) < .75 && Math.abs(d.z - c.z - .5) < .75 && d.y > c.y - .2 && d.y < c.y + 1.7 && put({ id: d.id, n: 1, ...(typeof d.d === 'number' ? { d: d.d } : d.d) })) { if (!--d.n) w.drops.splice(w.drops.indexOf(d), 1); done = true; break; } if (done) deed(w, 'hopper'); }
}

/* ---- using things ---- */
export function useText(w, id, x, y, z) { const e = isMill(id) && entry(w, x, y, z); if (id === ID.millrod) return e && e.n < SAILS ? `Hang a sail (${e.n} of ${SAILS})` : null; if (id === ID.grindstone && e?.t > 0) return null; return BLOCKS[id].use || null; }
export function useMill(w, u) { // true when this was one of ours
  const e = entry(w, u.x, u.y, u.z), p = w.player; if (u.id === ID.millrod) return hang(w, u.x, u.y, u.z), true;
  if (u.id === ID.crank) { if (e) { e.t = 12; p.a = Math.atan2(u.x + .5 - p.x, u.z + .5 - p.z); deed(w, 'crank'); say(w, 'millwork', { x: u.x, y: u.y, z: u.z, k: 'crank' }); } return true; }
  if (u.id === ID.clutch || u.id === ID.clutchoff) { w.t.set(u.x, u.y, u.z, u.id === ID.clutch ? ID.clutchoff : ID.clutch); w.t.mill = null; say(w, 'place', { x: u.x, y: u.y, z: u.z, key: 'planks' }); return true; }
  if (u.id === ID.grindstone) { const N = w.t.mill?.of.get(key(u.x, u.y, u.z))?.net, it = ITEMS[w.char.bag[w.char.sel]?.id], sharp = it?.cls && !/bow|staff|wand/.test(it.cls); if (!sharp) say(w, 'deny', { text: 'Hold the blade you want to sharpen' }); else if (!(N?.have > 0)) say(w, 'deny', { text: 'The stone is not turning' }); else { e.t = 2; say(w, 'millwork', { x: u.x, y: u.y, z: u.z, k: 'grindstone' }); } return true; }
  if (MACH[BLOCKS[u.id].key]) { say(w, 'open', { panel: BLOCKS[u.id].key, at: { x: u.x, y: u.y, z: u.z } }); return true; } return false;
}
export function millLines(w, x, y, z) { // what the name box says
  const c = w.t.mill?.of.get(key(x, y, z)); if (!c) return []; const N = c.net, L = []; if (c.id === ID.hopper) return L; if (c.text) L.push(c.text); else if (c.id === ID.millrod) L.push(`${c.e.n} of ${SAILS} sails, gives ${c.give}`); else if (c.give) L.push(`Gives ${c.give}`); if (c.id === ID.clutchoff) return ['Disengaged'];
  L.push(N.have ? `Strength ${N.use} of ${N.have} used${N.use > N.have ? '. Running slow' : ''}` : 'Nothing is turning it'); return L;
}
