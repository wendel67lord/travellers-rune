// World generator, version 2: biomes, trees and structures. Worlds made before it keep using the old one in terrain.js.
import { ID, H } from './terrain.js';
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, CELL = 72;
export const BIOMES = { plains: 'The Wending', forest: 'Greywood', spruce: 'Needlemere', ash: 'The Ashen Reach', under: 'The Underworld' }; export const SEA = 6; // water stands at this level in version 4 worlds
export const SITES = { village: { name: 'Village', R: 17 }, outpost: { name: 'Enemy outpost', R: 11 }, temple: { name: 'Old temple', R: 12 }, chapel: { name: 'Ruined chapel', R: 9 }, tower: { name: 'Broken tower', R: 5 }, grave: { name: 'Graveyard', R: 8 }, arches: { name: 'Fallen arches', R: 9 } };
const field = (t, x, z) => [t.noise(x, z, 125, 81) + (t.noise(x, z, 9, 83) - .5) * .05, t.noise(x, z, 115, 82) + (t.noise(x, z, 9, 84) - .5) * .05];
export function biome(t, x, z) { const [a, b] = field(t, x, z); return a < .36 ? 'ash' : b > .57 ? 'spruce' : b > .42 ? 'forest' : 'plains'; }
function raw(t, x, z, calm) {
  const [a, b] = field(t, x, z), n = t.noise(x, z, 64, 1) * .7 + t.noise(x, z, 21, 2) * .3, amp = 4 + 13 * smooth(.45, .72, b) + 7 * smooth(.45, .28, a), y = 5.4 + n * 3 + Math.max(0, t.noise(x, z, 42, 3) - .52) * amp;
  const f = smooth(7, 17, Math.hypot(x, z)); let h = Math.min(13, 7 + (y - 7) * f); if (t.gen === 6) h = stream(t, x, z, h, calm); else if (t.gen > 3) h = wet(t, x, z, h); return h;
}
// Rivers follow the middle line of a slow noise field, lakes fill its deepest hollows. Both are cut below the water level.
function wet(t, x, z, h) { const far = smooth(20, 36, Math.hypot(x, z)), river = Math.abs(t.noise(x, z, 150, 130) - .5 + (t.noise(x, z, 22, 132) - .5) * .06), lake = t.noise(x, z, 62, 131), k = far * Math.max(1 - smooth(.012, .05, river), smooth(.7, .8, lake)); const more = t.gen > 6 ? 3 * smooth(.76, .87, lake) + .9 * (1 - smooth(.006, .026, river)) : 0; return h + (2.2 - more + t.noise(x, z, 17, 133) * 1.6 - h) * k; }
// Version 6 rivers: the same slow field, but the water sits higher upstream, so rivers step down in small falls between raised banks.
export const river = (t, x, z) => t.noise(x, z, 150, 130) - .5 + (t.noise(x, z, 22, 132) - .5) * .06;
const lakeOf = (t, x, z) => t.noise(x, z, 62, 131), wide = (t, x, z) => .026 + t.noise(x, z, 70, 150) * .02;
function lift(t, x, z) { // how many blocks above the lakes this stretch runs. Flat near anything built, near lakes and near the start
  const n = smooth(.36, .74, t.noise(x, z, 96, 151)) * 3.6 * (1 - smooth(.5, .66, lakeOf(t, x, z))) * smooth(40, 70, Math.hypot(x, z)); if (n < 1) return 0; let d = 99; for (const s of sitesNear(t, x, z, 1)) d = Math.min(d, Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) - s.R); return Math.floor(n * smooth(9, 26, d));
}
export function surface(t, x, z) { if (t.gen !== 6) return SEA; const w = wide(t, x, z); return Math.abs(river(t, x, z)) < w ? SEA + lift(t, x, z) : SEA; }
function stream(t, x, z, h, calm) {
  const far = smooth(20, 36, Math.hypot(x, z)), r = Math.abs(river(t, x, z)), w = wide(t, x, z), lake = smooth(.7, .8, lakeOf(t, x, z)) * far; if (lake > 0) h += (2.2 + t.noise(x, z, 17, 133) * 1.6 - h) * lake; if (r > w * 2.6 || !far) return h;
  const up = calm ? 0 : lift(t, x, z), L = SEA + up; if (up) { const bank = 1 - smooth(w * 1.25, w * 2.6, r); h = Math.max(h, h + (L + 1.1 - h) * bank); } if (r < w) h += (L - 1.4 - 2.2 * smooth(w, w * .35, r) - h) * far; else if (!up) h += (Math.max(SEA + .6, Math.min(h, SEA + 1.4)) - h) * (1 - smooth(w, w * 2, r)) * far; return h;
}
export function flowAt(t, x, z) { // where the water is going, and how fast. Along the middle line of the river, always the same way
  if (t.gen < 4 || t.gen === 10) return [.16, .1, 0]; const e = 2.5, r = river(t, x, z), gx = river(t, x + e, z) - river(t, x - e, z), gz = river(t, x, z + e) - river(t, x, z - e), l = Math.hypot(gx, gz) || 1e-6, w = t.gen === 6 ? wide(t, x, z) : .045, k = (1 - smooth(w * .7, w * 2, Math.abs(r))) * (1 - .75 * smooth(.68, .78, lakeOf(t, x, z))); return [-gz / l * k + (1 - k) * .1, gx / l * k + (1 - k) * .06, k];
}
export function siteIn(t, i, j) {
  const k = i + ',' + j; t.sites ||= new Map(); if (t.sites.has(k)) return t.sites.get(k); let s = null; const q = n => t.h(i, j, n);
  // The four cells around the start always hold a village, an outpost, a temple and a ruin, shuffled by seed.
  const near = (i === 0 || i === -1) && (j === 0 || j === -1), turn = Math.floor(t.h(5, 5, 90) * 4), ring = [[0, 0], [-1, 0], [-1, -1], [0, -1]].findIndex(([a, b]) => a === i && b === j);
  if (near || q(91) < .8) {
    const mx = i * CELL + CELL / 2, mz = j * CELL + CELL / 2, b = biome(t, mx, mz), r = q(92), kind = near ? ['village', 'outpost', 'temple', 'tower'][(ring + turn) % 4] : b !== 'ash' && r < .3 ? 'village' : r < .5 ? 'outpost' : r < .68 ? 'temple' : r < .78 ? 'chapel' : r < .88 ? 'tower' : r < .95 ? 'grave' : 'arches';
    const R = SITES[kind].R, slack = CELL / 2 - R - 9, out = near ? .6 : 0, x = Math.round(mx + ((q(93) - .5) * 2 * (1 - out) + out * (i ? -1 : 1)) * slack), z = Math.round(mz + ((q(94) - .5) * 2 * (1 - out) + out * (j ? -1 : 1)) * slack);
    if (Math.max(Math.abs(x), Math.abs(z)) < t.half - R - 6) s = { key: k, kind, x, z, R, name: SITES[kind].name, y: Math.max(7, Math.min(10, Math.round(raw(t, x, z, true)))), rot: Math.floor(q(95) * 4) };
  }
  t.sites.set(k, s); return s;
}
export const siteAt = (t, x, z) => siteIn(t, Math.floor(x / CELL), Math.floor(z / CELL));
export function sitesNear(t, x, z, r = 1) { const i = Math.floor(x / CELL), j = Math.floor(z / CELL), o = []; for (let a = i - r; a <= i + r; a++) for (let b = j - r; b <= j + r; b++) { const s = siteIn(t, a, b); if (s) o.push(s); } return o; }
export function height(t, x, z) { let y = raw(t, x, z); const s = siteAt(t, x, z); if (s) { const d = Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) - s.R; if (d < 9) y = s.y + (y - s.y) * smooth(0, 9, d); } return Math.round(y); }
const clear = (t, x, z, pad) => { const s = siteAt(t, x, z); return !s || Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) > s.R + pad; };

const shore = (t, x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => height(t, x + a, z + b) < surface(t, x + a, z + b));
// Version 4 plants: grass everywhere, one kind of flower to a patch (more in forests), sugarcane on the waterline, a rare wild crop
function bloom(t, put, x, z, h, b, top) {
  if (top === ID.stone || top === ID.drift || !clear(t, x, z, 0) || Math.hypot(x, z) <= 3) return; const r = t.h(x, z, 8), patch = t.noise(x, z, 11, 9), beach = top === ID.sand || top === ID.gravel;
  if ((h === SEA || t.gen === 6 && beach) && t.noise(x, z, 12, 135) > .42 && t.h(x, z, 136) < .3 && shore(t, x, z)) { const n = 2 + (t.h(x, z, 137) < .4 ? 1 : 0); for (let k = 1; k <= n; k++) put(x, h + k, z, ID.cane); return; } if (beach) return;
  const bed = t.noise(x, z, 9, 138), kind = [ID.poppy, ID.daisy, ID.bluebell, ID.flower][Math.floor(t.noise(x, z, 34, 139) * 7.99) % 4], much = { forest: .5, plains: .62, spruce: .62, ash: .72 }[b];
  const id = bed > much && r < .25 ? kind : r > .9988 && b !== 'ash' && b !== 'spruce' ? [ID.carrots, ID.potatoes, ID.beets, ID.onions][Math.floor(t.h(x, z, 140) * 4)] : b === 'ash' ? r < .07 && ID.tuft : b === 'spruce' ? r < .11 * patch * 2 && ID.fern : r < (b === 'plains' ? .26 : .16) * patch * 1.6 ? ID.herb : 0; if (id) put(x, h + 1, z, id);
}
export function grow(t, c, put0) {
  const O = t.base, deep = t.gen > 2, put = O ? (x, y, z, id) => put0(x, y + O, z, id) : put0; c.surface = put0;
  const X = c.cx * 16, Z = c.cz * 16, G = { plains: ID.grass, forest: ID.grass, spruce: ID.podzol, ash: ID.turf };
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const wx = X + x, wz = Z + z; if (!t.inside(wx, wz)) continue; const h = height(t, wx, wz), lv = surface(t, wx, wz), b = biome(t, wx, wz), soil = 1 + Math.floor(t.h(wx, wz, 4) * 1.6), steep = h >= 11 && t.noise(wx, wz, 7, 6) > .5, top = steep ? ID.stone : b === 'ash' && t.noise(wx, wz, 13, 5) > .66 ? ID.drift : t.gen > 3 && (h <= SEA && (h < SEA || shore(t, wx, wz)) || h < lv || t.gen === 6 && h < SEA + 5 && shore(t, wx, wz)) ? t.noise(wx, wz, 9, 134) > .64 ? ID.gravel : ID.sand : G[b];
    if (deep) column(t, c.d, x, z, wx, wz, h + O, soil, steep, top); else for (let y = 0; y <= h; y++) { let id = y === 0 ? ID.bedrock : y === h ? top : y < h - soil || steep ? ID.stone : ID.dirt; if (id === ID.stone && t.noise(wx + y * 31, wz - y * 17, 2.6, 7) > .83) id = ID.ore; c.d[y * 256 + z * 16 + x] = id; }
    if (t.gen > 3) { if (h < lv) { for (let y = h + 1; y <= lv; y++) put(wx, y, wz, ID.water); continue; } bloom(t, put, wx, wz, h, b, top); }
    else if (top !== ID.stone && top !== ID.drift && clear(t, wx, wz, 0) && Math.hypot(wx, wz) > 3) { const r = t.h(wx, wz, 8), patch = t.noise(wx, wz, 11, 9); // plants grow in patches
      const id = b === 'ash' ? r < .07 && ID.tuft : b === 'spruce' ? r < .11 * patch * 2 && ID.fern : r < (b === 'plains' ? .2 : .1) * patch * 1.6 ? (patch > .62 && r < .03 ? ID.flower : ID.herb) : 0; if (id) put(wx, h + 1, wz, id); }
  }
  const caves = deep ? cavesNear(t, X + 8, Z + 8) : []; for (const v of caves) carve(t, c, v);
  // Trees stand at least four blocks apart. Each kind has its own shape, always built from the trunk outward.
  const S = 7; for (let i = Math.floor((X - 4) / S) - 1; i <= Math.floor((X + 20) / S); i++) for (let j = Math.floor((Z - 4) / S) - 1; j <= Math.floor((Z + 20) / S); j++) {
    const q = n => t.h(i, j, n), x = i * S + Math.floor(q(21) * 4), z = j * S + Math.floor(q(22) * 4); if (x < X - 4 || x > X + 19 || z < Z - 4 || z > Z + 19 || !t.inside(x, z) || Math.hypot(x, z) < 9 || !clear(t, x, z, 4) || caves.some(v => nearMouth(v, x, z, 5))) continue;
    const b = biome(t, x, z), g = height(t, x, z), r = q(20); if (g >= 12 || (t.gen > 3 && (g < surface(t, x, z) || (g === SEA || t.gen === 6) && shore(t, x, z)))) continue;
    if (r < { plains: .05, forest: .74, spruce: .82, ash: .5 }[b]) { put(x, g, z, ID.dirt); put(x, g + 1, z, 0); (b === 'spruce' ? spruce : b === 'ash' ? dead : oak)(t, put, x, g + 1, z, q); }
    else if (r > .965) for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) { const G2 = height(t, x + a, z + e); if (t.gen > 3 && G2 < surface(t, x + a, z + e)) continue; for (let y = 0; y < 2; y++) if (t.h(x + a, z + e, 24) > .25 + y * .45 + (a && e ? .2 : 0)) put(x + a, G2 + 1 + y, z + e, t.h(x + a, z + e, 27) < .22 ? ID.ore : ID.stone); }
  }
  for (const s of sitesNear(t, X + 8, Z + 8)) if (Math.abs(s.x - X - 8) < s.R + 14 && Math.abs(s.z - Z - 8) < s.R + 14) build(t, put, s, put0);
  put(2, 8, 2, ID.campfire);
  // Rune stones: what the Travellers left standing. About one in every other field
  if (t.gen > 5) for (let i = Math.floor((X - 1) / 80); i <= Math.floor((X + 17) / 80); i++) for (let j = Math.floor((Z - 1) / 80); j <= Math.floor((Z + 17) / 80); j++) { if (t.h(i, j, 160) > .62) continue; const x = i * 80 + 8 + Math.floor(t.h(i, j, 161) * 64), z = j * 80 + 8 + Math.floor(t.h(i, j, 162) * 64); if (x < X || x > X + 15 || z < Z || z > Z + 15 || !t.inside(x, z) || Math.hypot(x, z) < 14 || !clear(t, x, z, 4) || caves.some(v => nearMouth(v, x, z, 6))) continue; const g = height(t, x, z); if (g < surface(t, x, z) || g >= 12 || shore(t, x, z)) continue; for (let k = 1; k < 9; k++) put(x, g + k, z, 0); put(x, g + 1, z, ID.runestone); }
}
function blob(put, x, y, z, r, id, keep) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (!(r > 1 && Math.abs(a) === r && Math.abs(b) === r) || keep(a, b)) put(x + a, y, z + b, id); }
function oak(t, put, x, y, z, q) {
  const big = q(40) < .16, n = big ? 7 : 4 + Math.floor(q(41) * 3), L = ID.greenleaves, keep = k => (a, b) => t.h(x + a, z + b, 50 + k) < .4, top = y + n;
  blob(put, x, top - 2, z, 2, L, keep(0)); blob(put, x, top - 1, z, 2, L, keep(1)); if (big) { blob(put, x, top - 3, z, 2, L, keep(3)); blob(put, x, top, z, 2, L, () => false); }
  for (const k of big ? [1] : [0, 1]) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + a, top + k, z + b, L); if (!big) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (keep(2)(a, b)) put(x + a, top, z + b, L);
  for (let k = 0; k < n; k++) put(x, y + k, z, ID.log); if (big) for (const [a, b] of [[1, 0], [0, -1]]) put(x + a, top - 4, z + b, ID.log);
}
function spruce(t, put, x, y, z, q) { const n = 7 + Math.floor(q(41) * 3), rings = [0, 1, 0, 1, 2, 1, 2, 2, 1]; for (let i = 0; i < n - 1; i++) blob(put, x, y + n - i, z, rings[i], ID.needles, () => false); for (let k = 0; k < n; k++) put(x, y + k, z, ID.sprucelog); }
function dead(t, put, x, y, z, q) {
  const n = 4 + Math.floor(q(41) * 3), dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]], s = Math.floor(q(42) * 4); for (let k = 0; k < n; k++) put(x, y + k, z, ID.log);
  for (let i = 0; i < 2 + (q(43) < .5); i++) { const [a, b] = dirs[(s + i) % 4], h = y + n - 2 - (i % 2); put(x + a, h, z + b, ID.log); put(x + a, h + 1, z + b, ID.log); if (q(44 + i) < .5) put(x + a * 2, h + 1, z + b * 2, ID.log); }
  if (q(48) < .3) { blob(put, x, y + n, z, 1, ID.leaves, () => true); put(x, y + n + 1, z, ID.leaves); }
}

/* ---- structures: drawn in local coordinates (a across, b toward the entrance), then turned ---- */
function build(t, put, s, put0) {
  if (s.kind in { chapel: 1, tower: 1, grave: 1, arches: 1 }) { t.ruin(put0, { x: s.x, z: s.z, kind: { chapel: 0, tower: 1, grave: 2, arches: 3 }[s.kind] }); if (s.kind === 'chapel') put(s.x, s.y + 1, s.z - 3, ID.shrine); return; }
  const at = (a, b, r = s.rot) => r === 0 ? [a, b] : r === 1 ? [b, -a] : r === 2 ? [-a, -b] : [-b, a], h = (a, b, k) => t.h(s.x + a, s.z + b, k), P = (a, k, b, id) => { const [x, z] = at(a, b); put(s.x + x, s.y + k, s.z + z, id); }, stone = (a, b, k) => h(a, b, 50 + k) < .3 ? ID.mossbrick : ID.brick;
  if (s.kind === 'village') {
    for (let i = -16; i <= 16; i++) for (let w = -1; w <= 1; w++) if (h(i, w, 60) < .92) { P(i, 0, w, ID.path); P(w, 0, i, ID.path); }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { P(a, 0, b, a || b ? ID.slab : ID.bedrock); if (a || b) P(a, 1, b, stone(a, b, 1)); if (a && b) { P(a, 2, b, ID.log); P(a, 3, b, ID.log); } P(a, 4, b, ID.roof); }
    for (const [a, b] of [[3, 3], [-3, -3], [-3, 12], [3, -12], [12, -3], [-12, 3]]) { P(a, 1, b, ID.log); P(a, 2, b, ID.log); P(a, 3, b, ID.torch); }
    P(-3, 1, 3, ID.board); P(3, 1, -3, ID.shrine);
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([u, v], n) => { const side = h(n, 9, 61) < .5; house(6.5 * u, 6.5 * v, v > 0 ? 2 : 0, n); if (side) house(13 * u, 6 * v, v > 0 ? 2 : 0, n + 4); else house(6 * u, 13 * v, u > 0 ? 3 : 1, n + 4); const fa = side ? 6 * u : 13 * u, fb = side ? 13 * v : 6 * v; if (n !== 3) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { P(fa + a, 0, fb + b, ID.farm); if (h(fa + a, fb + b, 62) < .85) P(fa + a, 1, fb + b, t.gen > 3 ? [ID.crop, ID.carrots, ID.potatoes, ID.beets, ID.onions][(n * 2 + Math.floor(h(5, 5, 67) * 5) + (b > 0 ? 1 : 0)) % 5] : ID.crop); } });
    function house(ca, cb, face, n) { ca = Math.trunc(ca); cb = Math.trunc(cb); const W = 2 + (h(n, 1, 63) < .4 ? 1 : 0), D = 2 + (h(n, 2, 63) < .35 && W === 2 ? 1 : 0), Q = (a, k, b, id) => { const [x, z] = at(a, b, face); P(ca + x, k, cb + z, id); };
      for (let a = -W; a <= W; a++) for (let b = -D; b <= D; b++) { Q(a, 0, b, ID.planks); const ea = Math.abs(a) === W, eb = Math.abs(b) === D; for (let k = 1; k <= 3; k++) { if (!ea && !eb) { Q(a, k, b, 0); continue; } const win = k === 2 && ((ea && b === 0) || (eb && b < 0 && a === 0)); Q(a, k, b, win ? 0 : ea && eb ? ID.log : k === 1 ? stone(a, b, k) : ID.planks); } }
      Q(0, 1, D, ID.door); Q(0, 2, D, ID.door); Q(0, 0, D + 1, ID.path); Q(1, 2, D + 1, ID.torch);
      for (let a = -W - 1; a <= W + 1; a++) { const rise = Math.floor((W + 1 - Math.abs(a)) * .75); for (let b = -D - 1; b <= D + 1; b++) { Q(a, 4 + rise, b, ID.roof); if (Math.abs(b) === D && Math.abs(a) <= W) for (let k = 4; k < 4 + rise; k++) Q(a, k, b, ID.planks); } }
      Q(-W + 1, 1, -D + 1, ID.bed); Q(W - 1, 1, -D + 1, [ID.workbench, ID.furnace, ID.chest, ID.chest][n % 4]); if (n % 4 === 3) Q(W - 1, 1, D - 1, ID.workbench); Q(0, 3, -D + 1, ID.torch); }
  } else if (s.kind === 'outpost') {
    for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { P(a, 0, b, h(a, b, 64) < .35 ? ID.dirt : ID.path); if (Math.max(Math.abs(a), Math.abs(b)) === 9 && !(b === 9 && Math.abs(a) <= 1)) { const top = 3 + ((a + b) & 1); for (let k = 1; k <= top; k++) P(a, k, b, ID.sprucelog); } }
    for (const a of [-2, 2]) { for (let k = 1; k <= 5; k++) P(a, k, 9, ID.log); P(a, 6, 9, ID.torch); }
    for (const a of [-7, -3]) for (const b of [-7, -3]) for (let k = 1; k <= 5; k++) P(a, k, b, ID.log); for (let a = -7; a <= -3; a++) for (let b = -7; b <= -3; b++) { P(a, 6, b, ID.planks); if ((a === -7 || a === -3 || b === -7 || b === -3) && (a + b) % 2 === 0) P(a, 7, b, ID.log); } P(-5, 1, -5, ID.chest);
    for (const [ta, tb] of [[5, -5], [5, 3], [-5, 4]]) for (let b = -2; b <= 2; b++) { P(ta - 2, 1, tb + b, ID.wool); P(ta + 2, 1, tb + b, ID.wool); P(ta - 1, 2, tb + b, ID.wool); P(ta + 1, 2, tb + b, ID.wool); P(ta, 3, tb + b, ID.wool); if (b === -2) { P(ta, 1, tb + b, ID.wool); P(ta - 1, 1, tb + b, ID.wool); P(ta + 1, 1, tb + b, ID.wool); P(ta, 2, tb + b, ID.wool); } }
    P(5, 1, -6, ID.chest); P(5, 1, 2, ID.bed); P(-5, 1, 3, ID.bed); P(0, 1, 0, ID.campfire); for (const [a, k, b] of [[-1, 1, -7], [0, 1, -7], [0, 2, -7], [8, 1, -1], [8, 1, 0]]) P(a, k, b, ID.planks);
  } else { // temple: a stepped mound with a trapped hall, a collapsing floor over spikes, and the treasure behind it
    for (let k = 1; k <= 7; k++) { const e = 11 - k; for (let a = -e; a <= e; a++) for (let b = -e; b <= e; b++) if (!(k > 1 && Math.max(Math.abs(a), Math.abs(b)) === e && h(a, b, 65 + k) < .06)) P(a, k, b, stone(a, b, k)); }
    for (let a = -10; a <= 10; a++) for (let b = -10; b <= 12; b++) P(a, 0, b, ID.slab);
    for (let b = 3; b <= 11; b++) for (let a = -1; a <= 1; a++) for (let k = 1; k <= 3; k++) P(a, k, b, 0); for (let a = -4; a <= 4; a++) for (let b = -6; b <= 2; b++) for (let k = 1; k <= 4; k++) P(a, k, b, 0);
    for (const a of [-2, 2]) { for (let k = 1; k <= 4; k++) P(a, k, 11, ID.brick); P(a, 5, 11, ID.torch); }
    for (const b of [8, 5]) { const safe = Math.floor(h(b, 3, 66) * 3) - 1; for (let a = -1; a <= 1; a++) if (a !== safe) P(a, 1, b, ID.plate); P(-2, 2, b, ID.darter); P(2, 2, b, ID.darter); }
    for (let a = -2; a <= 2; a++) for (let b = -4; b <= 0; b++) { P(a, -4, b, ID.stone); for (let k = -3; k <= -1; k++) P(a, k, b, 0); P(a, 0, b, ID.crumble); const st = a === -2 && b <= -2; if (st) { P(a, 0, b, 0); for (let k = -3; k < -3 - b - 1; k++) P(a, k, b, ID.slab); } else P(a, -3, b, ID.spikes); }
    for (let a = -3; a <= 3; a++) for (let k = -4; k <= -1; k++) { P(a, k, -5, ID.brick); P(a, k, 1, ID.brick); } for (let b = -5; b <= 1; b++) for (let k = -4; k <= -1; k++) { P(-3, k, b, ID.brick); P(3, k, b, ID.brick); }
    P(-1, 1, -6, ID.chest); P(1, 1, -6, ID.chest); P(0, 1, -5, ID.plate); P(-5, 2, -5, ID.darter); P(5, 2, -5, ID.darter); for (const [a, b] of [[-4, -6], [4, -6], [-4, 2], [4, 2]]) P(a, 2, b, ID.torch);
  }
}

/* ---- underground, version 3 ---- */
// Coal and rustiron thin out with depth. Iron starts about ten blocks down and is richest at the bottom.
function column(t, d, x, z, wx, wz, top, soil, steep, skin) {
  for (let y = 0; y <= top; y++) {
    const down = top - y; let id = y === 0 ? ID.bedrock : down === 0 ? skin : down <= soil && !steep ? ID.dirt : y < 20 + (t.noise(wx, wz, 9, 100) - .5) * 5 ? ID.slate : ID.stone;
    if (id === ID.stone || id === ID.slate) { const k = Math.min(1, down / 34), v = (a, b, n, q) => t.noise(wx + y * a, wz + y * b, n, q); if (v(.9, -.7, 3.4, 101) > .87 + .09 * k) id = ID.coal; else if (t.gen > 4 && v(.6, .9, 3.2, 145) > .868 + .09 * k) id = ID.copperore; else if (v(-.8, .9, 3.1, 102) > .875 + .09 * k) id = ID.ore; else if (down > 9 && v(.7, .8, 3.8, 103) > .985 - .125 * k) id = ID.ironore; else if (down > 23 && v(-.6, .8, 2.9, 120) > .985 - .045 * k) id = ID.goldore; }
    d[y * 256 + z * 16 + x] = id;
  }
}
const REGION = 168;
export function caveIn(t, i, j) { // an uncommon cavern system: a walk-in mouth, then big chambers stepping down to bedrock
  t.caves ||= new Map(); const k = i + ',' + j; if (t.caves.has(k)) return t.caves.get(k); const q = n => t.h(i, j, 200 + n); let v = null;
  if ((i === 0 && j === 0) || q(0) < .55) for (let n = 0; n < 24 && !v; n++) {
    const first = i === 0 && j === 0, x = i * REGION + (first ? 26 + Math.floor(q(10 + n) * 70) : 44 + Math.floor(q(10 + n) * 80)), z = j * REGION + (first ? 26 + Math.floor(q(40 + n) * 70) : 44 + Math.floor(q(40 + n) * 80)), y = Math.round(raw(t, x, z)); if (Math.max(Math.abs(x), Math.abs(z)) > t.half - 180 || !clear(t, x, z, 5) || y > 11 || (t.gen > 3 && y < 7)) continue;
    let a = q(70 + n) * 6.283, f = t.base + y - 11, cx = x + Math.sin(a) * 29, cz = z + Math.cos(a) * 29; if (!clear(t, Math.round(cx), Math.round(cz), 0) || (t.gen > 3 && [4, 8, 12, 16].some(s => raw(t, x + Math.sin(a) * s, z + Math.cos(a) * s) < 6.6))) continue;
    const rooms = []; for (let m = 0; f >= 4; m++) { rooms.push({ x: cx, z: cz, y: f, r: 7.5 + q(100 + m) * 4.5, h: 5 + q(110 + m) * 3.5 }); a += (q(120 + m) - .5) * 2.4; cx += Math.sin(a) * 28; cz += Math.cos(a) * 28; if (f > 4 && f < 10) f = 4; else f -= 6 + Math.floor(q(130 + m) * 2); }
    const halls = [{ x0: x, z0: z, y0: t.base + y + 1, x1: rooms[0].x, z1: rooms[0].z, y1: rooms[0].y, cut: rooms[0].r * .7, r: 2.6, mouth: true }]; for (let m = 1; m < rooms.length; m++) { const A = rooms[m - 1], B = rooms[m], d = Math.hypot(B.x - A.x, B.z - A.z), u = (B.x - A.x) / d, w = (B.z - A.z) / d; halls.push({ x0: A.x + u * A.r * .6, z0: A.z + w * A.r * .6, y0: A.y, x1: B.x, z1: B.z, y1: B.y, cut: B.r * .6, r: 2.3 }); }
    v = { key: 'c' + k, kind: 'cave', name: 'Great cavern', x, z, R: 4, y, rooms, halls, dir: Math.atan2(rooms[0].x - x, rooms[0].z - z) };
  }
  t.caves.set(k, v); return v;
}
export function cavesNear(t, x, z) { const i = Math.floor(x / REGION), j = Math.floor(z / REGION), o = []; for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const v = caveIn(t, a, b); if (v) o.push(v); } return o; }
const nearMouth = (v, x, z, pad) => { const dx = x - v.x, dz = z - v.z, along = dx * Math.sin(v.dir) + dz * Math.cos(v.dir), off = Math.abs(dx * Math.cos(v.dir) - dz * Math.sin(v.dir)); return along > -pad && along < 13 && off < pad; };
function carve(t, c, v) {
  const X = c.cx * 16, Z = c.cz * 16, d = c.d, floorAt = (i, y) => { if (y > 0 && d[y * 256 + i] === 0) d[y * 256 + i] = y < 20 ? ID.slate : ID.stone; }, open = (i, a, b) => { for (let y = Math.max(1, a); y <= b && y < H; y++) d[y * 256 + i] = 0; };
  for (const [n, q] of v.rooms.entries()) { if (q.x + q.r + 3 < X || q.x - q.r - 3 > X + 16 || q.z + q.r + 3 < Z || q.z - q.r - 3 > Z + 16) continue;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const wx = X + x, wz = Z + z, e = ((wx + .5 - q.x) ** 2 + (wz + .5 - q.z) ** 2) / (q.r * q.r) + (t.noise(wx, wz, 5, 104 + n) - .5) * .7; if (e >= 1) continue; const i = z * 16 + x, bump = e > .25 && t.noise(wx, wz, 4, 110) > .64 ? 1 : 0; open(i, q.y + bump, q.y + Math.round(2 + q.h * Math.sqrt(1 - Math.max(0, e)))); floorAt(i, q.y - 1); if (e > .3 && e < .85 && t.h(wx, wz, 111) < .03) for (let k = 0; k < 1 + t.h(wx, wz, 112) * 3; k++) d[(q.y + k) * 256 + i] = q.y < 20 ? ID.slate : ID.stone; } }
  for (const q of v.halls) { const L = Math.hypot(q.x1 - q.x0, q.z1 - q.z0), u = (q.x1 - q.x0) / L, w = (q.z1 - q.z0) / L, end = L - q.cut; if (Math.max(q.x0, q.x1) + 4 < X || Math.min(q.x0, q.x1) - 4 > X + 16 || Math.max(q.z0, q.z1) + 4 < Z || Math.min(q.z0, q.z1) - 4 > Z + 16) continue;
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const dx = X + x + .5 - q.x0, dz = Z + z + .5 - q.z0, s = dx * u + dz * w, off = Math.abs(dx * w - dz * u); if (s < (q.mouth ? 0 : -1) || s > L || off > q.r + (t.noise(X + x, Z + z, 4, 113) - .5) * .9) continue; const i = z * 16 + x, fl = Math.round(q.y0 + (q.y1 - q.y0) * Math.max(0, Math.min(1, s / end))); let hi = fl + (off < 1.3 ? 3 : 2); if (q.mouth && s < 12) { let y = H - 1; while (y > 0 && !d[y * 256 + i]) y--; if (y - fl < 7) hi = Math.max(hi, y + 1); } open(i, fl, hi); floorAt(i, fl - 1); } }
  // Lava lies in the lower chambers of version 4 worlds, level with the floor
  if (t.gen > 3) for (const q of v.rooms) { if (q.y > 14 || q.x + q.r < X || q.x - q.r > X + 16 || q.z + q.r < Z || q.z - q.r > Z + 16) continue; for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const wx = X + x, wz = Z + z, e = ((wx + .5 - q.x) ** 2 + (wz + .5 - q.z) ** 2) / (q.r * q.r), i = z * 16 + x; if (e < .5 && Math.hypot(wx - q.x - q.r * .32, wz - q.z + q.r * .3) + (t.noise(wx, wz, 3, 141) - .5) * 1.6 < 2.9 && d[q.y * 256 + i] === 0 && q.y > 2) { d[(q.y - 1) * 256 + i] = ID.lava; if (!d[(q.y - 2) * 256 + i]) d[(q.y - 2) * 256 + i] = ID.slate; } } }
  const last = v.rooms[v.rooms.length - 1], px = Math.round(last.x + 2), pz = Math.round(last.z + 1); if (px >= X && px < X + 16 && pz >= Z && pz < Z + 16) d[last.y * 256 + (pz - Z) * 16 + px - X] = ID.chest;
}
