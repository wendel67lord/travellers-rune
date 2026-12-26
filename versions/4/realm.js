// The Underworld: a frozen waste under a black sky. Same block grid, its own shape, ores, keeps and creatures.
import { ID, H, BLOCKS } from './terrain.js';
export const UNDER = 10, BRINE = 37, CELL = 88;
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function keepIn(t, i, j) {
  const k = 'u' + i + ',' + j; t.sites ||= new Map(); if (t.sites.has(k)) return t.sites.get(k); let s = null; if (t.h(i, j, 91) < .6) { const x = i * CELL + 24 + Math.floor(t.h(i, j, 92) * 40), z = j * CELL + 24 + Math.floor(t.h(i, j, 93) * 40); const g = shrineOf(t, x, z); if (Math.max(Math.abs(x), Math.abs(z)) < t.half - 20 && (!g || Math.max(Math.abs(x - g.x), Math.abs(z - g.z)) > 44)) s = { key: k, kind: 'keep', name: 'Frozen keep', x, z, R: 9, y: Math.max(38, Math.min(43, Math.round(raw(t, x, z)))) - t.base, rot: 0 }; } t.sites.set(k, s); return s;
}
// One great shrine in an ordinary Underworld, and one in every stretch of a giant one. Something will be born here in a later version.
const FAR = 1400;
export function shrineOf(t, x = 0, z = 0) { // the nearest one
  const big = t.half > 600, I = big ? Math.round(x / FAR) : 0, J = big ? Math.round(z / FAR) : 0; t.great ||= new Map(); let best = null, bd = 1e9; for (let i = big ? I - 1 : 0; i <= (big ? I + 1 : 0); i++) for (let j = big ? J - 1 : 0; j <= (big ? J + 1 : 0); j++) { const k = i + ',' + j; let s = t.great.get(k); if (!s) { const a = t.h(3 + i, 7 + j, 95) * 6.283, r = 250 + t.h(3 + i, 7 + j, 96) * 130; s = { key: i || j ? 'great' + k : 'great', kind: 'shrine', name: 'Shrine of the Unborn', x: Math.round(i * FAR + Math.sin(a) * r), z: Math.round(j * FAR + Math.cos(a) * r), R: 24, y: 41 - t.base, rot: 0 }; t.great.set(k, s); } if (big && Math.max(Math.abs(s.x), Math.abs(s.z)) > t.half - 60) continue; const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } } return best; }
export function keepsNear(t, x, z, r = 1) { const i = Math.floor(x / CELL), j = Math.floor(z / CELL), o = []; for (let a = i - r; a <= i + r; a++) for (let b = j - r; b <= j + r; b++) { const s = keepIn(t, a, b); if (s) o.push(s); } const g = shrineOf(t, x, z); if (g && Math.max(Math.abs(g.x - x), Math.abs(g.z - z)) < CELL * r + 40) o.push(g); return o; }
function raw(t, x, z) { // broad terraces, sunken brine lakes and sudden spires
  const n = t.noise(x, z, 70, 1) * .62 + t.noise(x, z, 24, 2) * .38, step = 33 + n * 13, f = Math.floor(step), q = step - f, spire = Math.max(0, t.noise(x, z, 17, 3) - .77) * 62; return f + smooth(.55, .95, q) + spire;
}
export function height(t, x, z) { let y = raw(t, x, z); for (const s of keepsNear(t, x, z, 1)) { const d = Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) - s.R; if (d < 7) y = s.y + t.base + (y - s.y - t.base) * smooth(0, 7, d); } return Math.max(29, Math.min(57, Math.round(y))); }
export const biome = () => 'under';
export function grow(t, c, put) {
  const X = c.cx * 16, Z = c.cz * 16, d = c.d;
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const wx = X + x, wz = Z + z; if (!t.inside(wx, wz)) continue; const h = height(t, wx, wz), ice = t.noise(wx, wz, 21, 5), i0 = z * 16 + x, top = h > 49 ? ID.packedice : ice > .66 ? ID.packedice : ice < .3 ? ID.frostsand : ID.icerock;
    for (let y = 0; y <= h; y++) { const down = h - y, v = (a, b, n, q) => t.noise(wx + y * a, wz + y * b, n, q); let id = y === 0 ? ID.bedrock : down < 2 ? top : h > 50 && down < 8 ? ID.packedice : ID.icerock; if (y && down > 0) { if (v(.9, -.7, 3.2, 101) > .9) id = ID.icecoal; else if (v(-.8, .9, 3, 102) > .905) id = ID.iceiron; else if (v(.7, .8, 2.8, 103) > (y < 34 ? .928 : .948)) id = ID.blightore; else if (v(-.6, -.9, 2.9, 104) > (y < 36 ? .925 : .94)) id = ID.dustore; } else if (y && down === 0 && h > BRINE && top === ID.icerock && t.noise(wx, wz, 2.6, 107) > .93) { const q = t.h(wx, wz, 108); id = q < .4 ? ID.iceiron : q < .7 ? ID.blightore : ID.dustore; } d[y * 256 + i0] = id; }
    for (let y = h + 1; y <= BRINE; y++) d[y * 256 + i0] = ID.brine;
    if (h > BRINE && h < 50) { const r = t.h(wx, wz, 8); if (r < .006) put(wx, h + 1, wz, ID.crystal); else if (r > .9985) { const n = 2 + Math.floor(t.h(wx, wz, 9) * 4); for (let k = 1; k <= n; k++) put(wx, h + k, wz, ID.packedice); } }
  }
  for (const s of keepsNear(t, X + 8, Z + 8)) if (Math.abs(s.x - X - 8) < s.R + 13 && Math.abs(s.z - Z - 8) < s.R + 13) (s.kind === 'shrine' ? great : keep)(t, put, s);
}
function keep(t, put, s) { // broken walls round a hall of ice, a dais with the treasure
  const O = s.y + t.base, h = (a, b, k) => t.h(s.x + a, s.z + b, k), P = (a, k, b, id) => put(s.x + a, O + k, s.z + b, id);
  for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) { const e = Math.max(Math.abs(a), Math.abs(b)); P(a, 0, b, (a + b) % 2 ? ID.icebrick : ID.packedice); for (let k = 1; k < 16; k++) P(a, k, b, 0); if (e === 8 && !(Math.abs(a) <= 1 || Math.abs(b) <= 1)) { const n = 2 + Math.floor(h(a >> 1, b >> 1, 41) * 3); for (let k = 1; k <= n; k++) P(a, k, b, ID.icebrick); } }
  for (const a of [-4, 4]) for (const b of [-4, 4]) { for (let k = 1; k <= 5; k++) P(a, k, b, ID.packedice); P(a, 6, b, ID.glowice); }
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) P(a, 1, b, ID.icebrick); P(0, 2, 0, ID.chest); P(-2, 2, -2, ID.crystal); P(2, 2, 2, ID.crystal);
}

function great(t, put, s) { // four stairways up a stepped mound, a ring of leaning monoliths, broken arches, and an altar nobody has answered yet
  const O = s.y + t.base, P = (a, k, b, id) => put(s.x + a, O + k, s.z + b, id), h = (a, b, k) => t.h(s.x + a, s.z + b, k);
  for (let a = -24; a <= 24; a++) for (let b = -24; b <= 24; b++) {
    const d = Math.hypot(a, b), way = Math.abs(a) <= 2 || Math.abs(b) <= 2; for (let k = 1; k < 22; k++) P(a, k, b, 0); if (d > 24.4) continue; P(a, 0, b, way ? ID.icebrick : d > 21 ? h(a, b, 41) < .5 ? ID.packedice : ID.icerock : (Math.round(d) % 4 === 0) ? ID.packedice : ID.voidbrick);
    const step = d < 7.4 ? 4 : d < 9.4 ? 3 : d < 11.4 ? 2 : d < 13.4 ? 1 : 0; for (let k = 1; k <= step; k++) P(a, k, b, way || k === step && Math.abs(d - [0, 12.6, 10.6, 8.6, 6.6][step]) < .6 ? ID.icebrick : ID.voidbrick);
    if (d < 5.2 && d > 3.9) P(a, 4, b, ID.glowice); if (d < 2.3) P(a, 5, b, ID.voidbrick);
  }
  P(0, 6, 0, ID.altar); for (const [a, b] of [[3, 3], [-3, 3], [3, -3], [-3, -3]]) P(a, 5, b, ID.crystal);
  for (let i = 0; i < 12; i++) { const g = i / 12 * 6.283 + .26, a = Math.round(Math.sin(g) * 18), b = Math.round(Math.cos(g) * 18), n = i % 3 === 1 ? 6 + Math.floor(h(a, b, 42) * 3) : 11 + Math.floor(h(a, b, 42) * 3); for (let k = 1; k <= n; k++) for (const [x, z] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (k < n - 1 || h(a + x, b + z, 43 + k) < .6) P(a + x, k, b + z, k % 5 === 0 ? ID.icebrick : ID.voidbrick); if (n > 9) { P(a, n + 1, b, ID.glowice); P(a, 5, b, ID.glowice); } }
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (l, f, k, id) => P(u * f + v * l, k, v * f + u * l, id); for (const l of [-4, 4]) for (let k = 1; k <= 8; k++) { q(l, 22, k, ID.icebrick); if (k < 4) q(l, 21, k, ID.voidbrick); } for (let l = -4; l <= 4; l++) if (Math.abs(l) > 1 || h(u * 9 + l, v * 9, 44) < .5) { q(l, 22, 9, ID.icebrick); if (Math.abs(l) < 4) q(l, 22, 10, ID.packedice); } q(-4, 22, 11, ID.glowice); q(4, 22, 11, ID.glowice); }
}
