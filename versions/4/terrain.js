// Block types and the world itself. The same seed always grows the same world;
// only blocks that were changed are saved (world.edits).
import * as gen2 from './worldgen.js';
import * as realm from './realm.js';
export const C = 16, H = 64;
const B = (key, name, tiles, o = {}) => ({ key, name, tiles, solid: true, hard: 1, tier: 1, drop: key, ...o });
const P = (key, name, o = {}) => B(key, name, null, { prop: true, ...o });
export const BLOCKS = [
  { key: 'air', name: 'Air', solid: false },
  B('turf', 'Ash turf', ['turf', 'turfside', 'dirt'], { tool: 'spade', hard: .45, drop: 'dirt' }), B('dirt', 'Grave dirt', ['dirt', 'dirt', 'dirt'], { tool: 'spade', hard: .45 }),
  B('stone', 'Stone', ['stone', 'stone', 'stone'], { tool: 'pick', needs: 1, hard: 1.4 }), B('drift', 'Ash drift', ['drift', 'drift', 'drift'], { tool: 'spade', hard: .35 }),
  B('log', 'Log', ['logtop', 'log', 'logtop'], { tool: 'axe', hard: 1, tree: true }), B('leaves', 'Withered leaves', ['leaves', 'leaves', 'leaves'], { tool: 'axe', hard: .2, drop: 'fibre', tree: true }),
  B('planks', 'Planks', ['planks', 'planks', 'planks'], { tool: 'axe', hard: .5 }), B('brick', 'Ruin brick', ['slab', 'brick', 'brick'], { tool: 'pick', needs: 1, hard: 1.1 }),
  B('mossbrick', 'Mossy brick', ['slab', 'mossbrick', 'brick'], { tool: 'pick', needs: 1, hard: 1.1 }), B('slab', 'Cracked slab', ['slab', 'brick', 'slab'], { tool: 'pick', needs: 1, hard: 1 }),
  B('ore', 'Rustiron ore', ['ore', 'ore', 'ore'], { tool: 'pick', needs: 2, hard: 2.4 }), B('bedrock', 'Bedrock', ['bedrock', 'bedrock', 'bedrock'], { hard: 1e9, tier: 99 }),
  B('workbench', 'Crafting table', ['benchtop', 'benchside', 'planks'], { tool: 'axe', hard: .6, station: true, use: 'Craft' }), B('furnace', 'Stone furnace', ['stone', 'furnace', 'stone'], { tool: 'pick', needs: 1, hard: 1, station: true, use: 'Smelt and cook' }),
  B('chest', 'Chest', ['chesttop', 'chestside', 'planks'], { tool: 'axe', hard: .6, use: 'Open chest' }),
  P('torch', 'Torch', { tool: 'axe', solid: false, hard: .1, light: 3 }), P('campfire', 'Campfire', { tool: 'axe', solid: false, hard: .5, light: 4.4, station: true, use: 'Rest at the fire' }),
  P('door', 'Door', { tool: 'axe', hard: .5, use: 'Open door' }), P('dooropen', 'Door', { tool: 'axe', solid: false, hard: .5, drop: 'door', use: 'Close door' }),
  P('bed', 'Bed', { tool: 'axe', solid: false, hard: .4, use: 'Sleep' }), B('roof', 'Old roof', ['roof', 'roof', 'planks'], { tool: 'axe', hard: .6 }),
  P('grave', 'Headstone', { tool: 'pick', needs: 1, hard: .9, drop: 'stone' }), P('tuft', 'Dead grass', { weed: true, solid: false, hard: .05, drop: 'fibre' }),
  B('blastfurnace', 'Rustiron blast furnace', ['blasttop', 'blast', 'stone'], { tool: 'pick', needs: 1, hard: 1.6, station: true, use: 'Smelt ore' }), B('wool', 'Wool', ['wool', 'wool', 'wool'], { hard: .4 }),
  // Version 2 worlds. Add new blocks only at the end: saves store positions in this list.
  B('grass', 'Grass', ['grass', 'grassside', 'dirt'], { tool: 'spade', hard: .5, drop: 'dirt' }), B('podzol', 'Forest floor', ['podzol', 'podzolside', 'dirt'], { tool: 'spade', hard: .5, drop: 'dirt' }), B('path', 'Trodden path', ['path', 'dirt', 'dirt'], { tool: 'spade', hard: .5, drop: 'dirt' }), B('farm', 'Tilled soil', ['farm', 'dirt', 'dirt'], { tool: 'spade', hard: .5, drop: 'dirt' }),
  B('greenleaves', 'Leaves', ['greenleaves', 'greenleaves', 'greenleaves'], { tool: 'axe', hard: .2, drop: 'fibre', tree: true }), B('needles', 'Spruce needles', ['needles', 'needles', 'needles'], { tool: 'axe', hard: .2, drop: 'fibre', tree: true }), B('sprucelog', 'Spruce log', ['logtop', 'sprucelog', 'logtop'], { tool: 'axe', hard: 1, drop: 'log', tree: true }),
  B('darter', 'Dart trap', ['slab', 'darter', 'brick'], { tool: 'pick', needs: 1, hard: 1.4, drop: 'stone' }), B('crumble', 'Loose slab', ['crumble', 'brick', 'brick'], { tool: 'pick', needs: 1, hard: .6, drop: 'stone' }),
  P('herb', 'Grass', { weed: true, solid: false, hard: .05, drop: 'fibre' }), P('fern', 'Fern', { weed: true, solid: false, hard: .05, drop: 'fibre' }), P('flower', 'Flower', { weed: true, solid: false, hard: .05, drop: 'petals' }), P('crop', 'Wheat', { weed: true, plant: true, solid: false, hard: .05, drop: 'wheat' }),
  P('plate', 'Pressure plate', { solid: false, hard: .3, drop: 'stone' }), P('spikes', 'Spikes', { tool: 'pick', needs: 1, solid: false, hard: 1, drop: 'stone' }),
  // Version 3 worlds
  B('coal', 'Coal ore', ['coal', 'coal', 'coal'], { tool: 'pick', needs: 1, hard: 1.5, drop: 'lump' }), B('ironore', 'Iron ore', ['ironore', 'ironore', 'ironore'], { tool: 'pick', needs: 3, hard: 2.8 }), B('slate', 'Deep slate', ['slate', 'slate', 'slate'], { tool: 'pick', needs: 1, hard: 1.9, drop: 'stone' }),
  // Added later. These only ever replace plain stone or empty cells, so older worlds keep their shape.
  B('goldore', 'Gold ore', ['goldore', 'goldore', 'goldore'], { tool: 'pick', needs: 4, hard: 3 }), P('lantern', 'Lantern', { solid: false, hard: .2, light: 4.8 }), P('shrine', 'Old shrine', { tool: 'pick', needs: 1, hard: 2, drop: 'stone', use: 'Pray' }), P('board', 'Bounty board', { tool: 'axe', hard: 1, drop: 'planks', use: 'Read bounties' }), P('sprout', 'Young wheat', { weed: true, plant: true, solid: false, hard: .05, drop: 'seeds' }),
  // Water, crimson and cold: version 4 worlds and the Underworld
  B('water', 'Water', ['water', 'water', 'water'], { solid: false, fluid: true, drop: null }), B('lava', 'Lava', ['lava', 'lava', 'lava'], { solid: false, fluid: true, drop: null, burns: true }), B('sand', 'Sand', ['sand', 'sand', 'sand'], { tool: 'spade', hard: .4 }), B('gravel', 'Gravel', ['gravel', 'gravel', 'gravel'], { tool: 'spade', hard: .5 }),
  B('obsidian', 'Obsidian', ['obsidian', 'obsidian', 'obsidian'], { tool: 'pick', needs: 5, hard: 4.5 }), P('portal', 'Underworld gate', { solid: false, hard: 1e9, drop: null, light: 2.6 }), P('cane', 'Sugarcane', { solid: false, hard: .05 }),
  P('poppy', 'Poppy', { weed: true, solid: false, hard: .05, drop: 'petals' }), P('daisy', 'Daisy', { weed: true, solid: false, hard: .05, drop: 'petals' }), P('bluebell', 'Bluebell', { weed: true, solid: false, hard: .05, drop: 'petals' }),
  ...[['carrots', 'Carrots', 'carrot'], ['potatoes', 'Potatoes', 'potato'], ['beets', 'Red beets', 'beet'], ['onions', 'Onions', 'onion']].map(([k, n, d]) => P(k, n, { weed: true, plant: true, solid: false, hard: .05, drop: d })),
  B('icerock', 'Rimestone', ['icerock', 'icerock', 'icerock'], { tool: 'pick', needs: 1, hard: .9 }), B('packedice', 'Packed ice', ['packedice', 'packedice', 'packedice'], { tool: 'pick', needs: 1, hard: .7 }), B('frostsand', 'Frost sand', ['frostsand', 'frostsand', 'frostsand'], { tool: 'spade', hard: .5 }), B('brine', 'Freezing brine', ['brine', 'brine', 'brine'], { solid: false, fluid: true, drop: null, burns: true }),
  B('glowice', 'Glow ice', ['glowice', 'glowice', 'glowice'], { tool: 'pick', needs: 1, hard: .5 }), B('blightore', 'Ice blightight ore', ['blightore', 'blightore', 'blightore'], { tool: 'pick', needs: 4, hard: 3.2 }), B('icebrick', 'Keep brick', ['icebrick', 'icebrick', 'icebrick'], { tool: 'pick', needs: 1, hard: 1.2 }), P('crystal', 'Frost crystal', { solid: false, hard: .3, light: 3 }),
  // Copper, magic and better ovens: version 5 worlds
  B('copperore', 'Copper ore', ['copperore', 'copperore', 'copperore'], { tool: 'pick', needs: 2, hard: 2 }), B('icecoal', 'Ice coal ore', ['icecoal', 'icecoal', 'icecoal'], { tool: 'pick', needs: 1, hard: 1.4, drop: 'lump' }), B('iceiron', 'Ice iron ore', ['iceiron', 'iceiron', 'iceiron'], { tool: 'pick', needs: 3, hard: 2.8, drop: 'ironore' }), B('dustore', 'Magic dust ore', ['dustore', 'dustore', 'dustore'], { tool: 'pick', needs: 3, hard: 2.4, drop: 'dust' }),
  B('ironblock', 'Iron block', ['ironblock', 'ironblock', 'ironblock'], { tool: 'pick', needs: 2, hard: 2.4 }), B('ironblast', 'Iron blast furnace', ['ironblasttop', 'ironblast', 'stone'], { tool: 'pick', needs: 1, hard: 1.8, station: true, use: 'Smelt ore' }), B('smoker', 'Rustiron smoker', ['smokertop', 'smoker', 'logtop'], { tool: 'pick', needs: 1, hard: 1.4, station: true, use: 'Cook food' }), B('ironsmoker', 'Iron smoker', ['ironsmokertop', 'ironsmoker', 'logtop'], { tool: 'pick', needs: 1, hard: 1.6, station: true, use: 'Cook food' }),
  P('anvil', 'Anvil', { tool: 'pick', needs: 1, hard: 2, use: 'Strengthen gear' }), P('cauldron', 'Cauldron', { tool: 'pick', needs: 1, hard: 1.6, use: 'Brew spells' }), P('altar', 'Great altar', { solid: true, hard: 1e9, drop: null, light: 3.4, use: 'Touch the altar' }), B('voidbrick', 'Shrine brick', ['voidbrick', 'voidbrick', 'voidbrick'], { tool: 'pick', needs: 5, hard: 5 }),
  P('runestone', 'Rune stone', { tool: 'pick', needs: 5, hard: 6, drop: 'stone', use: 'Read the rune', light: 1.1 }),
  // Version 1.1: turning power. hang: needs no floor under it
  P('shaft', 'Shaft', { tool: 'axe', solid: false, hard: .3, hang: true }), B('gearbox', 'Gearbox', ['gearbox', 'gearbox', 'gearbox'], { tool: 'axe', hard: .6 }), B('clutch', 'Clutch', ['clutch', 'clutch', 'clutch'], { tool: 'axe', hard: .6, use: 'Disengage' }), B('clutchoff', 'Clutch', ['clutchoff', 'clutchoff', 'clutchoff'], { tool: 'axe', hard: .6, drop: 'clutch', use: 'Engage' }),
  P('crank', 'Hand crank', { tool: 'axe', hard: .4, use: 'Turn the crank' }), P('millrod', 'Centre rod', { tool: 'axe', solid: false, hard: .5, hang: true, use: 'Hang a sail' }), P('waterwheel', 'Waterwheel', { tool: 'axe', solid: false, hard: .8, hang: true }), P('greatwheel', 'Great waterwheel', { tool: 'axe', solid: false, hard: 1.2, hang: true }),
  P('millstone', 'Millstone', { tool: 'pick', needs: 1, hard: 1.2, use: 'Grind' }), P('sawmill', 'Sawmill', { tool: 'axe', hard: 1, use: 'Saw' }), P('hammer', 'Trip hammer', { tool: 'axe', hard: 1.2, use: 'Crush' }), P('bellows', 'Bellows', { tool: 'axe', hard: .6 }), P('grindstone', 'Grindstone', { tool: 'pick', needs: 1, hard: 1, use: 'Sharpen a blade' }), P('hopper', 'Hopper', { tool: 'axe', hard: .5, hang: true }),
];
export const ID = Object.fromEntries(BLOCKS.map((b, i) => [b.key, i]));
const NATURAL = new Set(['turf', 'dirt', 'stone', 'drift', 'ore', 'bedrock', 'grass', 'podzol', 'path', 'farm', 'coal', 'ironore', 'slate', 'goldore', 'sand', 'gravel', 'icerock', 'packedice', 'frostsand', 'blightore', 'glowice', 'copperore', 'icecoal', 'iceiron', 'dustore'].map(k => ID[k]));
export const SIZES = { Small: 1024, Medium: 1536, Large: 2048, XXXL: 51200 };

export function hashSeed(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
export class Terrain {
  constructor({ seed, size = 1024, edits = {}, gen = 1, turned = {} }) { this.turned = turned; this.gen = gen; this.base = gen > 2 ? 34 : 0; this.seed = seed | 0; this.half = size / 2; this.edits = edits; this.chunks = new Map(); this.tick = 0; this.touched = new Map(); }
  h(x, z, k = 0) { let n = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(k + 1, 1274126177) ^ this.seed; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; n = Math.imul(n, 2246822519); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; }
  noise(x, z, s, k) { x /= s; z /= s; const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = this.h(i, j, k), b = this.h(i + 1, j, k), c = this.h(i, j + 1, k), d = this.h(i + 1, j + 1, k); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  biome(x, z) { if (this.gen === realm.UNDER) return 'under'; return this.gen > 1 ? gen2.biome(this, x, z) : 'ash'; }
  sitesNear(x, z, r) { if (this.gen === realm.UNDER) return realm.keepsNear(this, x, z, r); return this.gen > 1 ? gen2.sitesNear(this, x, z, r) : []; }
  cavesNear(x, z) { if (this.gen === realm.UNDER) return []; return this.gen > 2 ? gen2.cavesNear(this, x, z) : []; }
  height(x, z) { // y of the topmost ground block
    if (this.gen === realm.UNDER) return realm.height(this, x, z); if (this.gen > 1) return gen2.height(this, x, z) + this.base;
    const n = this.noise(x, z, 52, 1) * .7 + this.noise(x, z, 19, 2) * .3, hill = Math.max(0, this.noise(x, z, 34, 3) - .62) * 13;
    const y = 5.2 + n * 3.6 + hill, r = Math.hypot(x, z), f = Math.min(1, Math.max(0, (r - 7) / 9)); return Math.min(14, Math.round(7 + (y - 7) * f));
  }
  site(i, j) { // at most one ruin per 40-block cell
    if (i === -1 && j === -1) return { x: -13, z: -11, kind: 0 };
    if (this.h(i, j, 9) > .62) return null;
    const x = i * 40 + 12 + Math.floor(this.h(i, j, 10) * 16), z = j * 40 + 12 + Math.floor(this.h(i, j, 11) * 16);
    if (Math.hypot(x, z) < 24 || Math.max(Math.abs(x), Math.abs(z)) > this.half - 14) return null;
    return { x, z, kind: Math.floor(this.h(i, j, 12) * 4) };
  }
  nearSite(x, z) { const i = Math.floor(x / 40), j = Math.floor(z / 40); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const s = this.site(a, b); if (s && Math.abs(x - s.x) < 10 && Math.abs(z - s.z) < 11) return true; } return false; }
  key(cx, cz) { return (cx + 4096) * 8192 + cz + 4096; }
  chunk(cx, cz) { return this.chunks.get(this.key(cx, cz)) || this.grow(cx, cz); }
  inside(x, z) { return x >= -this.half && x < this.half && z >= -this.half && z < this.half; }
  get(x, y, z) { if (y < 0) return ID.bedrock; if (y >= H || !this.inside(x, z)) return 0; const c = this.chunk(x >> 4, z >> 4); return c.d[y * 256 + (z & 15) * 16 + (x & 15)]; }
  fluid(x, y, z) { const b = BLOCKS[this.get(Math.floor(x), Math.floor(y), Math.floor(z))]; return b.fluid ? b.key : null; }
  flow(x, z) { return this.gen === realm.UNDER ? [.16, .1, 0] : gen2.flowAt(this, x, z); }
  solid(x, y, z) { return y < 0 || BLOCKS[this.get(x, y, z)].solid; }
  set(x, y, z, id) {
    if (y < 1 || y >= H || !this.inside(x, z)) return false;
    const c = this.chunk(x >> 4, z >> 4), i = y * 256 + (z & 15) * 16 + (x & 15); c.d[i] = id; (this.edits[(x >> 4) + ',' + (z >> 4)] ||= {})[i] = id; this.settle(c);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const n = this.chunks.get(this.key((x + a * 2) >> 4, (z + b * 2) >> 4)); if (n) n.dirty = true; } this.tick++; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) this.touched.set(this.key((x >> 4) + a, (z >> 4) + b), this.tick);
    return true;
  }
  // Trees and buildings can fade when they hide someone. Natural ground cannot, unless a player placed it.
  trunk(x, y, z, id = this.get(x, y, z)) { // wood that grew here, not wood somebody stacked
    if (!BLOCKS[id].tree || /leaves|needles/.test(BLOCKS[id].key)) return false; const p = this.edits[(x >> 4) + ',' + (z >> 4)]; if (p && p[y * 256 + (z & 15) * 16 + (x & 15)] === id) return false; return !this.sitesNear(x, z, 1).some(s => Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) <= s.R + 1);
  }
  fades(x, y, z, id = this.get(x, y, z)) { const b = BLOCKS[id]; return b.solid && !b.prop && (!NATURAL.has(id) || (y > 0 && this.edits[(x >> 4) + ',' + (z >> 4)]?.[y * 256 + (z & 15) * 16 + (x & 15)] === id)); }
  natural(id) { return NATURAL.has(id); }
  adopt(cx, cz, d, cap, props, tick) { // land shaped on another core. Ours wins if we already have it
    const k = this.key(cx, cz), had = this.chunks.get(k); if (had) return had; const c = { cx, cz, d, cap, props, dirty: false }; this.chunks.set(k, c); if ((this.touched.get(k) || 0) > tick) this.restore(c, d); return c;
  }
  settle(c) { // cached: highest solid block per column, and the shaped blocks
    c.cap ||= new Uint8Array(256); c.props = [];
    for (let i = 0; i < 256; i++) { let y = H - 1; while (y > 0 && !((BLOCKS[c.d[y * 256 + i]].solid || BLOCKS[c.d[y * 256 + i]].fluid) && !BLOCKS[c.d[y * 256 + i]].prop)) y--; c.cap[i] = y; }
    for (let i = 0; i < c.d.length; i++) if (BLOCKS[c.d[i]].prop) c.props.push({ x: c.cx * 16 + (i & 15), y: i >> 8, z: c.cz * 16 + ((i >> 4) & 15), id: c.d[i] });
  }
  grow(cx, cz) {
    const d = new Uint8Array(C * C * H), c = { cx, cz, d, dirty: true }, X = cx * 16, Z = cz * 16; this.chunks.set(this.key(cx, cz), c);
    const put = (x, y, z, id) => { x -= X; z -= Z; if (x >= 0 && x < 16 && z >= 0 && z < 16 && y > 0 && y < H) d[y * 256 + z * 16 + x] = id; };
    if (this.gen === realm.UNDER) { realm.grow(this, c, put); this.restore(c, d); return c; } if (this.gen > 1) { gen2.grow(this, c, put); this.restore(c, d); return c; }
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = X + x, wz = Z + z; if (!this.inside(wx, wz)) continue;
      const h = this.height(wx, wz), ash = this.noise(wx, wz, 13, 5) > .69, soil = 1 + Math.floor(this.h(wx, wz, 4) * 1.6), rocky = h >= 10 && this.noise(wx, wz, 7, 6) > .42;
      for (let y = 0; y <= h; y++) {
        let id = y === 0 ? ID.bedrock : y < h - soil || rocky ? ID.stone : y === h ? (ash ? ID.drift : ID.turf) : ID.dirt;
        if (id === ID.stone && this.noise(wx + y * 31, wz - y * 17, 2.6, 7) > .83) id = ID.ore;
        d[y * 256 + z * 16 + x] = id;
      }
      if (!rocky && !ash && this.h(wx, wz, 8) < .085 && Math.hypot(wx, wz) > 3) put(wx, h + 1, wz, ID.tuft);
    }
    // Trees and boulders, checked a little past the edges so branches cross chunks
    for (let i = Math.floor((X - 4) / 6); i <= Math.floor((X + 20) / 6); i++) for (let j = Math.floor((Z - 4) / 6); j <= Math.floor((Z + 20) / 6); j++) {
      const r = this.h(i, j, 20), x = i * 6 + 1 + Math.floor(this.h(i, j, 21) * 4), z = j * 6 + 1 + Math.floor(this.h(i, j, 22) * 4);
      if (Math.hypot(x, z) < 8 || !this.inside(x, z) || this.nearSite(x, z)) continue;
      const g = this.height(x, z), wood = this.noise(x, z, 30, 23);
      if (r < .16 + wood * .5) this.tree(put, x, g + 1, z, i, j);
      else if (r > .95) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let y = 0; y < 2; y++) if (this.h(x + a, z + b, 24 + y) > .3 + y * .35) put(x + a, g + 1 + y, z + b, this.h(x + a, z + b, 27) < .22 ? ID.ore : ID.stone);
    }
    for (let i = Math.floor((X - 12) / 40); i <= Math.floor((X + 28) / 40); i++) for (let j = Math.floor((Z - 12) / 40); j <= Math.floor((Z + 28) / 40); j++) { const s = this.site(i, j); if (s && Math.abs(s.x - X - 8) < 22 && Math.abs(s.z - Z - 8) < 22) this.ruin(put, s); }
    put(2, 8, 2, ID.campfire);
    this.restore(c, d); return c;
  }
  restore(c, d) { const e = this.edits[c.cx + ',' + c.cz]; if (e) for (const i in e) d[i] = e[i]; this.settle(c); }
  tree(put, x, y, z, i, j) {
    const n = 4 + Math.floor(this.h(i, j, 30) * 3), leafy = this.h(i, j, 31) < .45; for (let k = 0; k < n; k++) put(x, y + k, z, ID.log);
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]], s = Math.floor(this.h(i, j, 32) * 4);
    for (let k = 0; k < 3; k++) { const [a, b] = dirs[(s + k) % 4], h = y + n - 1 - (k % 2) - (n > 5 ? 1 : 0); put(x + a, h, z + b, ID.log); if (this.h(i + k, j, 33) < .6) put(x + a * 2, h + 1, z + b * 2, ID.log); }
    if (leafy) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let k = 0; k < 2; k++) if (Math.abs(a) + Math.abs(b) < 4 - k && this.h(x + a * 3, z + b * 5, 34 + k) < .5) put(x + a, y + n + k, z + b, ID.leaves);
  }
  ruin(put, s) {
    const y = this.height(s.x, s.z), h = (a, b, k) => this.h(s.x + a, s.z + b, k), wall = (a, b, k) => h(a, b, 50 + k) < .25 ? ID.mossbrick : ID.brick;
    const floor = (w, d) => { for (let a = -w; a <= w; a++) for (let b = -d; b <= d; b++) { for (let k = this.gen > 2 ? y - 5 : 1; k < y; k++) put(s.x + a, k, s.z + b, ID.stone); put(s.x + a, y, s.z + b, h(a, b, 40) < .16 ? ID.turf : ID.slab); for (let k = y + 1; k < H; k++) put(s.x + a, k, s.z + b, 0); } };
    if (s.kind === 0) { // chapel, open toward +z
      floor(5, 7);
      for (let a = -5; a <= 5; a++) for (let b = -7; b <= 7; b++) if (Math.abs(a) === 5 || Math.abs(b) === 7) {
        const corner = Math.abs(a) === 5 && Math.abs(b) === 7, top = corner ? 7 : b === -7 ? 7 - Math.floor(Math.abs(a) / 2) : 3 + Math.floor(h(a >> 1, b >> 1, 41) * 3) - (b > 3 ? 1 : 0);
        for (let k = 1; k <= top; k++) { if (b === 7 && Math.abs(a) <= 1) continue; if (Math.abs(a) === 5 && b % 4 === 0 && (k === 2 || k === 3)) continue; put(s.x + a, y + k, s.z + b, wall(a, b, k)); }
      }
      for (let a = -4; a <= 4; a++) for (let b = -6; b <= -4; b++) if (h(a, b, 42) < .72) put(s.x + a, y + 6, s.z + b, ID.roof);
      for (const [a, b] of [[-2, 0], [2, 0], [-2, 3], [2, 3]]) put(s.x + a, y + 1, s.z + b, ID.planks);
      put(s.x, y + 1, s.z - 5, ID.chest); put(s.x - 3, y + 1, s.z - 5, ID.torch); put(s.x + 3, y + 1, s.z - 5, ID.torch);
      for (const a of [-4, 4]) for (const b of [9, 11]) { const g = this.height(s.x + a, s.z + b); put(s.x + a, g + 1, s.z + b, ID.grave); }
    } else if (s.kind === 1) { // broken tower
      floor(3, 3);
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.max(Math.abs(a), Math.abs(b)) === 3) { const top = 5 + Math.floor(3.4 * Math.sin((a - b) * .5 + h(0, 0, 43) * 6)); for (let k = 1; k <= top; k++) if (!(b === 3 && a === 0 && k < 3)) put(s.x + a, y + k, s.z + b, wall(a, b, k)); }
      put(s.x - 2, y + 1, s.z - 2, ID.chest); put(s.x + 2, y + 1, s.z - 2, ID.torch);
    } else if (s.kind === 2) { // graveyard
      for (let a = -7; a <= 7; a++) for (let b = -6; b <= 6; b++) { const g = this.height(s.x + a, s.z + b), edge = Math.abs(a) === 7 || Math.abs(b) === 6; if (edge && Math.abs(a) > 1 && h(a, b, 44) < .7) put(s.x + a, g + 1, s.z + b, wall(a, b, 1)); else if (!edge && a % 3 === 0 && b % 3 === 0 && h(a, b, 45) < .8) put(s.x + a, g + 1, s.z + b, ID.grave); }
      put(s.x + 1, this.height(s.x + 1, s.z + 1) + 1, s.z + 1, ID.chest);
    } else for (let k = -2; k <= 2; k++) { // row of arches
      const x = s.x + k * 4, g = this.height(x, s.z), top = 4 + Math.floor(h(k, 0, 46) * 3); for (let q = -1; q < top; q++) put(x, g + 1 + q, s.z, wall(k, 0, q + 2)); put(x, g, s.z + 1, ID.slab); put(x, g, s.z - 1, ID.slab);
      if (k < 2 && h(k, 1, 47) < .6) for (let q = 0; q < 5; q++) put(x + q, y + 5, s.z, ID.brick);
    }
  }
}
