// Decides which blocks turn see-through. Whole objects fade together: the tree or wall in front of you,
// the roof when you step inside, the rock overhead when you are underground.
import { H, BLOCKS } from './terrain.js';
const GHOST = .8, SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export function createFade() {
  const cells = new Map(), data = new Uint8Array(64 * 64 * H); let changed = true, wait = 0, lo = 0, hi = H, at = { x: 0, y: 0, z: 0 };
  const key = (x, y, z) => (x + 4096) * 262144 + (z + 4096) * 32 + y, slot = (x, y, z) => (y * 64 + (z & 63)) * 64 + (x & 63), leaf = id => /leaves|needles/.test(BLOCKS[id].key);
  function choose(t, p, cam) {
    const want = new Map(), add = (x, y, z, v) => { const k = key(x, y, z), o = want.get(k); if (!o || o.v < v) want.set(k, { x, y, z, v }); }, feet = Math.floor(p.y + .01), px = Math.floor(p.x), pz = Math.floor(p.z);
    const flood = (x, y, z, ok, v, max) => { const seen = new Set([key(x, y, z)]), list = [[x, y, z]]; for (let i = 0; i < list.length && i < max; i++) { const [a, b, c] = list[i]; add(a, b, c, v); for (const [q, r, s] of SIDES) { const n = [a + q, b + r, c + s], k = key(...n); if (!seen.has(k) && n[1] < H && ok(...n)) { seen.add(k); list.push(n); } } } };
    // Trees and walls between the camera and the player
    for (const up of [.25, .9, 1.55]) for (const side of [-.3, .3]) {
      const o = [p.x + cam.x[0] * side, p.y + up, p.z + cam.x[2] * side]; let last = '';
      for (let s = .35; s < 26; s += .2) { const x = Math.floor(o[0] + cam.z[0] * s), y = Math.floor(o[1] + cam.z[1] * s), z = Math.floor(o[2] + cam.z[2] * s); if (y >= H) break; const k = x + ',' + y + ',' + z; if (k === last) continue; last = k; const id = t.get(x, y, z); if (!id || want.has(key(x, y, z)) || !t.fades(x, y, z, id)) continue;
        // Only the leaves of a tree clear, never its trunk. A wall opens a small window around the line of sight, not the whole side
        if (leaf(id)) flood(x, y, z, (a, b, c) => leaf(t.get(a, b, c)) && Math.abs(a - x) < 4 && Math.abs(c - z) < 4, GHOST, 90); else if (t.trunk(x, y, z, id)) continue;
        else if (y > feet) flood(x, y, z, (a, b, c) => { const i = t.get(a, b, c); return b > feet && !t.trunk(a, b, c, i) && !leaf(i) && t.fades(a, b, c, i) && Math.hypot(a - x, (b - y) * .9, c - z) < 2.6 && (a + .5 - p.x) + (c + .5 - p.z) > .3; }, GHOST, 60); } }
    // Leaves around you when you stand under a tree, so the trunk can be reached
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let y = feet; y < feet + 7 && y < H; y++) if (Math.hypot(a, b) < 3.6 && leaf(t.get(px + a, y, pz + b))) add(px + a, y, pz + b, GHOST);
    // A roof over your head: remove it, or cut the rock away when underground
    let cover = 0, rock = 0, low = H, seed = null; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let y = feet + 2; y < H; y++) { const id = t.get(px + a, y, pz + b); if (id && !leaf(id) && !t.trunk(px + a, y, pz + b, id) && t.solid(px + a, y, pz + b)) { cover++; if (!t.fades(px + a, y, pz + b, id)) rock++; if (y < low) { low = y; seed = [px + a, y, pz + b]; } break; } }
    const mid = (() => { for (let y = feet + 2; y < H; y++) if (t.solid(px, y, pz) && !leaf(t.get(px, y, pz)) && !t.trunk(px, y, pz)) return true; return false; })(), under = mid && rock > 4;
    if (!under && mid && cover > 5) flood(...seed, (a, b, c) => { const i = t.get(a, b, c); return b >= low && !leaf(i) && !t.trunk(a, b, c, i) && t.fades(a, b, c, i) && Math.hypot(a - px, c - pz) < 6.5; }, 1, 420);
    return { want, under };
  }
  return {
    data, under: 0, isUnder: false,
    update(t, p, cam, dt) {
      if (p) at = { x: p.x, y: Math.floor(p.y + .01), z: p.z }; if (p && (wait -= dt) <= 0) { wait = .09; const { want, under } = choose(t, p, cam); this.isUnder = under; for (const [k, c] of cells) if (!want.has(k)) c.to = 0; for (const [k, w] of want) { const c = cells.get(k); if (c) c.to = w.v; else cells.set(k, { ...w, v: 0, to: w.v }); } }
      this.under += ((this.isUnder ? 1 : 0) - this.under) * (1 - Math.exp(-7 * dt)); const step = dt * 5; changed = false; lo = H; hi = 0;
      for (const [k, c] of cells) { if (c.v === c.to) { if (!c.to) cells.delete(k); continue; } c.v = c.v < c.to ? Math.min(c.to, c.v + step) : Math.max(c.to, c.v - step); data[slot(c.x, c.y, c.z)] = Math.round(c.v * 255); lo = Math.min(lo, c.y); hi = Math.max(hi, c.y + 1); changed = true; } return changed;
    },
    range: () => [lo, hi],
    // Underground, rock is sliced open: everything above head height that would block the camera is left out.
    lid() { return [at.x, at.y, at.z, this.under]; }, cut(x, y, z) { const h = y - at.y; if (this.under < .5 || h < 2) return false; return h >= 9 || (x + .5 - at.x + z + .5 - at.z) * .7071 - h * .84 > -6; },
    at(x, y, z) { return this.cut(x, y, z) ? 1 : cells.get(key(x, y, z))?.to || 0; }, count: () => cells.size,
    clear() { cells.clear(); data.fill(0); lo = 0; hi = H; wait = 0; this.under = 0; this.isUnder = false; },
  };
}
