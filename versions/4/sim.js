// Game rules only: no drawing, devices or sound. Input goes in, world.events comes out,
// so this file can move to a server when multiplayer arrives.
import { ID, BLOCKS, H } from './terrain.js';
import { SKILLS, BUFFS, SKIES, season, bloodMoon, xpFor, bounties, fresh } from './life.js';
import { ovenRecipe, stackOf, ITEMS, TIERS, CLASSES, RANKS, CROPS, OVENS, FUEL, LAVA_HEAT, MAXUP, give, count, take, guardOf, upgrade, rankOf, newBag, newGear, metaOf, usesOf, powerOf, forgeCost, canForge, perkOf, mayUse, levelOf, klips } from './items.js';
import { SPELLS, tryCast, unleash, stepMagic, foeCast, canWiz, loot, CAST } from './spells.js';
import { stepKing } from './king.js';
import { BASH } from './moves.js';
import { stepPet, isPet, pet, petText, callPets, gifts } from './pets.js';
import { tick, RUNES } from './story.js';
import { BRINE, shrineOf } from './realm.js';
import { SEA } from './worldgen.js';
import { stepPond, stepSwimmer } from './pond.js';
import { stepMill, isMill, layOut, placed, broken, useText, useMill, hang, heated, millOven, MACH, REACHROD } from './mill.js';
export const TUNE = { walk: 3, run: 5.5, dodgeDist: 3.6, iframes: .3, regen: 40, regenDelay: .6, windup: 1 };
export const DAY = 1200, NIGHTFALL = 780, REACH = 5;
const WILD = new Set([ID.turf, ID.grass, ID.podzol]);
export const SLAM = { wind: .8, r: 1.7, ahead: 1.5, dmg: 28, rest: .85, name: 'overhead slam' }, LUNGE = { wind: .95, len: 6, half: .8, time: .3, dmg: 22, rest: 1.05, name: 'lunge' }, LEAP = { wind: .55, r: .95, time: .32, dmg: 11, rest: .8, name: 'leap' };
export const CLAW = { wind: .6, r: 1.1, ahead: 1, dmg: 13, rest: .7, name: 'claws' }, CHARGE = { wind: 1.1, len: 15, half: 1.1, speed: 17, dmg: 17, name: 'charge' }, STOMP = { wind: .95, r: 3.4, dmg: 13, name: 'stomp' }, ROOT = { wind: 1.05, r: 1.25, dmg: 10, name: 'roots' };
export const slamOf = e => /zombie|frozen/.test(e.kind) ? CLAW : SLAM;
export const HURL = { wind: .9, time: .6, r: 1.1, dmg: 20, rest: 1.1, name: 'thrown rock' };
export const SHOOT = { wind: 1, len: 11, half: .3, dmg: 16, rest: 1.3, name: 'arrow' };
export const KINDS = {
  king: { name: 'The Frozen Demon King', hp: 10800, speed: 2.7, r: .8, h: 3.6, body: 'ice', cold: true, boss: true, xp: 3000 }, frozen: { name: 'Frozen Zombie', hp: 95, speed: 2.2, r: .36, h: 1.9, body: 'ice', xp: 22, cold: true }, slime: { name: 'Frost Slime', hp: 70, speed: 3.1, r: .45, h: .95, body: 'ice', xp: 14, cold: true }, wisp: { name: 'Rime Wisp', hp: 60, speed: 3, r: .4, h: 1.2, body: 'ice', xp: 24, cold: true, flies: true }, rime: { name: 'Rimeguard', hp: 230, speed: 1.7, r: .48, h: 2.4, body: 'stone', xp: 45, cold: true, weak: { pick: 2.8, mace: 1.7, axe: .6, halberd: .6, claymore: .5, spade: .5, crossbow: .5, sword: .35, spear: .3, bow: .3, dagger: .25, fist: .2 } },
  wolf: { name: 'Wolf', hp: 44, speed: 1.6, r: .34, h: .95, body: 'flesh', passive: true, loot: [] }, cat: { name: 'Cat', hp: 20, speed: 1.5, r: .22, h: .6, body: 'flesh', passive: true, loot: [] },
  archer: { name: 'Bone Archer', hp: 48, speed: 2.4, r: .38, h: 1.9, body: 'bone', weak: { mace: 1.25 } }, trap: { name: 'Booby trap' }, zombie: { name: 'Zombie', hp: 56, speed: 2.1, r: .36, h: 1.9, body: 'flesh', night: true, xp: 8 }, skeleton: { name: 'Skeleton', hp: 42, speed: 2.5, r: .34, h: 1.9, body: 'bone', night: true, xp: 9, weak: { mace: 1.3 } }, stag: { name: 'The Hollow Stag', hp: 6200, speed: 3.3, r: .85, h: 2.8, body: 'bone', boss: true, xp: 300 }, horse: { name: 'Horse', hp: 90, speed: 1.4, r: .5, h: 1.9, body: 'flesh', passive: true, loot: [['leather', 1, 2]] }, villager: { name: 'Villager', hp: 60, speed: 1, r: .32, h: 1.8, body: 'flesh', passive: true, loot: [] },
  husk: { name: 'Husk', hp: 80, speed: 2.5, r: .42, h: 2.2, body: 'bone', weak: { mace: 1.25 } }, ashling: { name: 'Ashling', hp: 28, speed: 3.5, r: .3, h: 1, body: 'flesh' },
  cairn: { name: 'Cairn', hp: 130, speed: 1.7, r: .48, h: 2.4, body: 'stone', weak: { pick: 2.8, mace: 1.7, axe: .6, halberd: .6, claymore: .5, spade: .5, crossbow: .5, sword: .35, spear: .3, bow: .3, dagger: .25, fist: .2 } },
  fish: { name: 'Fish', hp: 5, speed: 1.25, r: .16, h: .3, body: 'flesh', passive: true, swims: true, loot: [['fish', 1, 1]] }, duck: { name: 'Duck', hp: 12, speed: .7, r: .22, h: .55, body: 'flesh', passive: true, swims: true, loot: [['feather', 1, 3], ['chicken', 1, 1]] }, frog: { name: 'Frog', hp: 6, speed: .8, r: .16, h: .3, body: 'flesh', passive: true, swims: true, loot: [] }, turtle: { name: 'Turtle', hp: 40, speed: .4, r: .28, h: .4, body: 'flesh', passive: true, swims: true, loot: [] },
  cow: { name: 'Cow', hp: 40, speed: 1.1, r: .45, h: 1.4, body: 'flesh', passive: true, loot: [['leather', 2, 4], ['beef', 1, 3]] }, sheep: { name: 'Sheep', hp: 32, speed: 1.1, r: .4, h: 1.2, body: 'flesh', passive: true, loot: [['wool', 1, 3], ['mutton', 1, 2]] }, chicken: { name: 'Chicken', hp: 12, speed: 1.3, r: .22, h: .7, body: 'flesh', passive: true, loot: [['chicken', 1, 1], ['feather', 1, 3]] },
};
export const hostile = e => e.state !== 'dead' && !KINDS[e.kind].passive;
const DODGE = { time: .42, cost: 25 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), near = (a, b, h = 1.7) => Math.abs(a.y - b.y) < h;
export const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const emit = (w, type, d = {}) => w.events.push({ type, ...d });
export const deed = (w, k, n = 1) => { (w.char.did ||= {})[k] = (w.char.did[k] || 0) + n; };
export const holds = w => held(w)?.id, spendOne = w => take1(w);
export const hereSites = (w, x, z, r) => w.t.sitesNear(x, z, r);

export function createGame(terrain, char, save) {
  // Creative worlds use their own copy of the character, kept inside the world, so nothing leaks into survival.
  const creative = save.mode === 'Creative'; if (creative) { const g = (save.guests ||= {})[char.id] ||= { ...structuredClone(char), bag: newBag(), gear: newGear(), vanity: newGear(), klips: 1, bounty: null, sel: 0 }; g.look = char.look; g.name = char.name; char = g; }
  const w = { creative, dim: save.players?.[char.id]?.dim || 0, land: null, t: terrain, char, save, enemies: [], drops: [], events: [], ids: 1, time: 0, hitstop: 0, spawnT: 0, herdT: 12, calm: 75, level: null, player: null, placeT: 0 };
  upgrade(char, save); fresh(char); save.horses ||= []; save.crops ||= {}; save.sky ||= { kind: 'clear', t: 200 }; save.rank ||= rankOf(char); w.level = RANKS[creative ? 'Blacksmith' : save.rank]; save.pets ||= []; save.gates ||= []; save.sites ||= {}; save.clock ??= 60; save.day ??= 1; save.chests ||= {}; save.packs ||= []; save.marks ||= []; save.caul ||= {}; for (const q of save.packs) if (!q.k) { q.k = 1; q.coins = (q.coins || 0) * 60; } w.moon = RANKS[save.rank].moon; save.players ||= {}; wake(w, save.players[char.id]); if (!char.did.guide && !creative) { char.did.guide = 1; if (!count(char.bag, 'guide')) give(char.bag, 'guide', 1); } if (w.dim) return w; for (const k of ['cow', 'sheep', 'chicken', 'cow']) for (let i = 0; i < 6 && !herd(w, 9, 22, k); i++); for (let i = 0; i < 14 && !herd(w, 12, 30, 'horse'); i++); return w;
}
function wake(w, at) {
  const c = w.char, s = at?.spawn || { x: .5, y: 8 + w.t.base, z: .5 }, pos = at && c.hp > 0 && at.x !== undefined ? at : s; if (!(c.hp > 0)) c.hp = c.maxHp;
  w.player = { x: pos.x, y: pos.y, z: pos.z, vy: 0, gy: pos.y, a: .8, spawn: s, st: 100, maxSt: 100, winded: false, blocking: false, blockT: 9, mount: null, state: 'free', t: 0, combo: 0, comboT: 0, inv: 0, wait: 0, buf: null, moving: false, hitDone: false, dx: 0, dz: 0, killer: '', safeT: 0, dig: null, sw: null, cls: 'fist', r: .32, h: 1.7 };
  let n = 0; while (blocked(w, w.player, w.player.x, w.player.y, w.player.z) && n++ < H) w.player.y = Math.floor(w.player.y) + 1; stats(w); w.player.st = w.player.maxSt;
}
const mine = (w, e) => e === w.player.mount || (!!e.rec && e.rec.owner === w.char.id);
const sk = (w, k) => w.char.skills[k] || 0, bf = (w, k) => w.char.buffs[k] > 0;
function stats(w) { const c = w.char, n = perkOf(c, 'hp'); if (n !== (c.hpUp || 0)) { c.maxHp += n - (c.hpUp || 0); c.hpUp = n; c.hp = Math.min(c.hp, c.maxHp); } w.player.maxSt = 100 + c.stUp + sk(w, 'wind') * 15 + perkOf(c, 'st'); }
export function gainXp(w, n) { const c = w.char; n = Math.max(1, Math.round(n * (1 + sk(w, 'lore') * .08) * (isNight(w.save) && bloodMoon(w.save.day, w.moon) ? 2 : 1))); c.xp += n; emit(w, 'xp', { n }); while (c.xp >= xpFor(c.level)) { c.xp -= xpFor(c.level); c.level++; c.points++; emit(w, 'level', { level: c.level }); } }
export const canLearn = (c, k) => { const s = SKILLS[k], n = c.skills[k] || 0; return c.points > 0 && n < s.max && (!s.need || (c.skills[s.need[0]] || 0) >= s.need[1]); };
export function learn(w, k) { const c = w.char; if (!canLearn(c, k)) return false; c.points--; c.skills[k] = (c.skills[k] || 0) + 1; if (k === 'vital') { c.maxHp += 10; c.hp += 10; } stats(w); emit(w, 'learned'); return true; }
export const isNight = s => s.clock >= NIGHTFALL;
export function store(w) { const p = w.player; w.save.players[w.char.id] = p.state === 'dead' ? { spawn: p.spawn } : { x: p.x, y: p.y, z: p.z, spawn: p.spawn, dim: w.dim }; }

/* ---- moving through blocks: walk up single steps, fall off edges ---- */
export function blocked(w, o, x, y, z) {
  const r = o.r, y1 = Math.floor(y + o.h - .01); for (let a = Math.floor(x - r); a <= Math.floor(x + r); a++) for (let b = Math.floor(z - r); b <= Math.floor(z + r); b++) for (let k = Math.floor(y + .01); k <= y1; k++) if (w.t.solid(a, k, b)) return true; return false;
}
export function move(w, o, dx, dz) {
  const L = w.t.half - 26, ox = o.x, oz = o.z;
  for (const [ax, d] of [['x', dx], ['z', dz]]) { if (!d) continue; const n = clamp(o[ax] + d, -L, L), x = ax === 'x' ? n : o.x, z = ax === 'z' ? n : o.z;
    if (!blocked(w, o, x, o.y, z)) o[ax] = n;
    else if (o.ground || o.wet) for (let k = 1; k <= (o.wet ? 2 : 1); k++) { const up = Math.floor(o.y + .01) + k; if (!blocked(w, o, x, up, z) && !blocked(w, o, o.x, up, o.z)) { o.y = up; o[ax] = n; break; } } }
  return Math.hypot(o.x - ox, o.z - oz);
}
export function fall(w, o, dt) {
  o.swim = false; if (o === w.player && !o.mount && w.t.fluid(o.x, o.y + 1.02, o.z) === 'water') { // swimming: you float at the surface unless you hold dive or up
    if (!o.wet && o.vy < -3) emit(w, 'splash', { x: o.x, y: o.y, z: o.z }); o.wet = 'water'; o.swim = true; let top = Math.floor(o.y + 1.02); while (w.t.fluid(o.x, top + 1, o.z) === 'water') top++; top += .87; const want = o.dive ? -3.3 : o.lift && o.y < top - 1.35 ? 3.4 : Math.max(-2, Math.min(2.4, (top - 1.15 - o.y) * 3.5)); o.vy += (want - o.vy) * Math.min(1, dt * (o.vy > 4 ? 2.5 : 7)); o.top = top;
    const ny = o.y + o.vy * dt; if (blocked(w, o, o.x, o.vy < 0 ? ny - .02 : ny, o.z)) { if (o.vy < 0) o.y = Math.floor(ny - .01) + 1; o.ground = o.vy < 0; o.vy = 0; } else { o.y = ny; o.ground = false; } return; }
  const f = w.t.fluid(o.x, o.y + .25, o.z), deep = f && w.t.fluid(o.x, o.y + o.h * .6, o.z); if (f && !o.wet && o.vy < -3) emit(w, 'splash', { x: o.x, y: o.y, z: o.z }); o.wet = f; // deep water lifts you, shallow water holds you gently
  if (f) { o.vy = deep ? o.vy + (2.4 - o.vy) * Math.min(1, dt * 6) : Math.max(-2, (o.vy || 0) - 9 * dt); const ny = o.y + o.vy * dt; if (!blocked(w, o, o.x, o.vy <= 0 ? ny - .02 : ny, o.z)) { o.y = ny; o.ground = false; } else { if (o.vy <= 0) { o.y = Math.floor(ny - .01) + 1; o.ground = true; } o.vy = 0; } return; }
  o.vy = Math.max(-22, (o.vy || 0) - 30 * dt); const ny = o.y + o.vy * dt, q = o.vy <= 0 ? ny - .02 : ny;
  if (blocked(w, o, o.x, q, o.z)) { if (o.vy <= 0) { let y = Math.floor(q + .01) + 1; if (blocked(w, o, o.x, y, o.z)) { let n = 0; while (blocked(w, o, o.x, y, o.z) && n++ < 4) y++; } o.y = y; o.ground = true; } o.vy = 0; } else { o.y = ny; o.ground = false; }
}
function breathe(w, p, dt) { // about twenty seconds of air, then it hurts
  const under = p.swim && p.y + 1.5 < p.top; if (under && !p.under) { deed(w, 'dive'); emit(w, 'plip', { x: p.x, y: p.top, z: p.z, big: true }); } if (!under && p.under && (p.breath ?? 100) < 45) emit(w, 'gasp'); p.under = under; if (w.creative) { p.breath = 100; return; } p.breath = Math.max(0, Math.min(100, (p.breath ?? 100) + (under ? -5 : 45) * dt)); if (under && p.breath <= 0 && (p.drown = (p.drown || 0) - dt) <= 0) { p.drown = 1; hurt(w, p, { x: p.x + .01, z: p.z, kind: 'trap' }, { dmg: Math.max(8, Math.round(w.char.maxHp * .09)), name: 'deep water', soft: true }); }
}
export function groundAt(w, x, z, from = H - 1) { x = Math.floor(x); z = Math.floor(z); let y = Math.min(H - 1, Math.floor(from)); while (y > 0 && !w.t.solid(x, y, z)) y--; return y + 1; }

function morning(w, red) { deed(w, 'dawn'); if (red) deed(w, 'bloodmoon'); gifts(w); }
export function step(w, inp, dt) {
  const p = w.player; for (const k of ['dodge', 'heavy', 'light']) if (inp[k]) { p.buf = { k, t: .18 }; break; }
  if (w.hitstop > 0) { w.hitstop -= dt; return; }
  w.time += dt; const s = w.save, was = isNight(s); s.clock += dt; if (s.clock >= DAY) { s.clock -= DAY; s.day++; morning(w, bloodMoon(s.day - 1, w.moon)); emit(w, 'dawn', { day: s.day }); } if (!was && isNight(s)) emit(w, 'dusk', { blood: bloodMoon(s.day, w.moon) });
  stepPlayer(w, p, inp, dt); spawns(w, p, dt); stepPond(w, p, dt); stepOvens(w, dt); stepMill(w, dt); places(w, p, dt); traps(w, p, dt); nature(w, p, dt); roots(w, p, dt); casting(w, p, dt); gate(w, p, dt); stepMagic(w, p, dt); if ((w.talk = (w.talk || 0) - dt) <= 0) { w.talk = .5; if (!w.creative) tick(w, emit); callPets(w); stats(w); for (let i = 0; i < 36; i++) if (w.char.bag[i]?.id === 'goldcoin') { w.char.coins += w.char.bag[i].n * 10000; w.char.bag[i] = null; emit(w, 'coin', { n: 1 }); } if (Math.max(Math.abs(p.x), Math.abs(p.z)) > w.t.half - 28 && !(w.fogT > w.time)) { w.fogT = w.time + 20; emit(w, 'note', { text: 'The fog has no other side' }); } }
  let busy = 0; for (const e of w.enemies) if (/slam|lunge|leap|hurl|shoot|charge|stomp|cast/.test(e.state)) busy++; for (const e of w.enemies) { let q = dt; if (e.state !== 'dead') { if (e.holdT > 0) { e.holdT -= dt; q = dt * .04; } else if (e.slowT > 0) { e.slowT -= dt; q = dt * (KINDS[e.kind].boss ? .85 : .5); } } busy += e.kind === 'king' ? stepKing(w, e, p, q) : e.kind === 'wisp' ? stepWisp(w, e, p, q, busy) : isPet(e) ? stepPet(w, e, p, dt) : e.kind === 'stag' ? stepStag(w, e, p, q) : KINDS[e.kind].swims ? stepSwimmer(w, e, p, q) : KINDS[e.kind].passive ? stepAnimal(w, e, p, q) : stepEnemy(w, e, p, q, busy); }
  for (const a of w.enemies) for (const b of w.enemies) if (a.id < b.id && !a.rider && !b.rider && !isPet(a) && !isPet(b) && a.state !== 'dead' && b.state !== 'dead' && near(a, b)) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .001, m = (a.r + b.r) * 1.6; if (d < m) { const q = (m - d) / 2 / d; move(w, a, -dx * q, -dz * q); move(w, b, dx * q, dz * q); } }
  w.enemies = w.enemies.filter(e => e.state === 'dead' ? e.t < (KINDS[e.kind].boss ? 3 : 1.6) : e.rider || KINDS[e.kind].boss || isPet(e) ? flat(e, p) < 80 : (e.home ? Math.hypot(e.home.x - p.x, e.home.z - p.z) < (w.view || 24) + 42 : flat(e, p) < (w.view || 24) + (KINDS[e.kind].passive ? 30 : 24))); rocks(w, p, dt); drops(w, p, dt);
}

/* ---- player ---- */
export const held = w => w.char.bag[w.char.sel];
function stepPlayer(w, p, inp, dt) {
  const T = TUNE, c = w.char; if (p.swim) inp = { ...inp, block: false, sink: inp.sink || inp.block }; p.dive = !!inp.sink; p.lift = !!inp.lift; p.t += dt; p.inv = Math.max(0, p.inv - dt); p.comboT = Math.max(0, p.comboT - dt); w.placeT -= dt; if (p.buf && (p.buf.t -= dt) <= 0) p.buf = null; p.moving = p.run = false; p.jumpT = inp.jump ? .13 : (p.jumpT || 0) - dt; if (inp.fly && w.creative) { p.fly = !p.fly; p.vy = 0; } if (p.mount) ride(w, p, inp, dt); else if (p.fly) { const v = ((inp.lift ? 1 : 0) - (inp.sink ? 1 : 0)) * (inp.run ? 13 : 7) * dt, ny = Math.min(H + 4, p.y + v); p.ground = p.wet = false; if (v && !blocked(w, p, p.x, ny, p.z)) p.y = ny; else if (v < 0) p.fly = false; p.vy = 0; p.gy = p.y; p.air = 0; } else { fall(w, p, dt); p.gy = p.ground || p.wet ? p.y : Math.min(p.gy ?? p.y, p.y); p.air = p.ground || p.wet ? 0 : (p.air || 0) + dt; }
  p.chill = Math.max(0, (p.chill || 0) - dt); if (p.wet && p.wet !== 'water') hurt(w, p, { x: p.x + .01, z: p.z, kind: 'trap' }, { dmg: p.wet === 'lava' ? 16 : 9, name: p.wet === 'lava' ? 'lava' : 'freezing brine', soft: true });

  if (p.state === 'dead') return;
  p.safeT += dt; p.blockT += dt; live(w, p, dt); if (p.wait > 0) p.wait -= dt; else p.st = Math.min(p.maxSt, p.st + T.regen * (c.food > 0 ? 1 : .4) * dt); if (p.winded && p.st > p.maxSt * .3) p.winded = false;
  breathe(w, p, dt);
  if (p.jumpT > 0 && p.wet && !p.fly) { if (!p.swim || p.y > p.top - 1.4) p.vy = 5.6; p.jumpT = 0; }
  else if (p.jumpT > 0 && !p.mount && !p.fly && p.air < .1 && /free|light|eat/.test(p.state) && p.st > 4) { p.jumpT = 0; p.vy = 8.9; p.air = 1; p.ground = false; spend(p, 6 * (1 - sk(w, 'roll') * .12)); emit(w, 'jump', { x: p.x, z: p.z }); }
  const up = !!inp.block && !!c.gear[4] && p.state === 'free' && !p.mount; if (up && !p.blocking) p.blockT = 0; p.blocking = up; if (up) p.a = inp.aim;
  let slow = 1;
  if (p.state === 'dodge') { const v = T.dodgeDist / DODGE.time * (1.45 - .9 * p.t / DODGE.time); move(w, p, p.dx * v * dt, p.dz * v * dt); if (p.t >= DODGE.time) free(p); }
  else if (p.state === 'light' || p.state === 'heavy') {
    const s = p.sw, hv = p.state === 'heavy'; if (s.step && p.t < s.wind + .06 && p.t > s.wind - .12) move(w, p, Math.sin(p.a) * s.step * dt, Math.cos(p.a) * s.step * dt); if (s.dash) rush(w, p, s, dt); if (s.glide && p.t < s.wind) move(w, p, Math.sin(p.a) * s.glide * dt, Math.cos(p.a) * s.glide * dt); if (p.hooked) haul(w, p, dt);
    if (hv && p.buf?.k === 'dodge' && !p.mi && !p.hitDone) { p.cd = p.cdWas; free(p); act(w, p, inp); }
    else { if (!p.hitDone && p.t >= s.wind) { p.hitDone = true; if (s.marks) reap(w, p, s); else if (!s.quiet) strike(w, p, s, s.strong); if (s.dirt) throwDirt(w, p, s); }
      if (hv) { if (p.t >= s.end) { const n = CLASSES[p.cls].heavy?.moves[p.mi + 1]; if (n && !p.mount) begin(w, p, p.mi + 1, inp); else { p.hooked = p.marks = null; free(p); } } } else if (p.t > s.chain && p.buf) act(w, p, inp); else if (p.t >= s.end) free(p); }
    slow = hv ? (s.spin ? .55 : .1) : p.t < s.wind ? .35 : .15;
  }
  else if (p.state === 'eat') { slow = .4; if ((p.bite = (p.bite || 0) - dt) <= 0) { p.bite = .26; emit(w, 'bite'); } if (p.t > .95) { const it = held(w), f = ITEMS[it?.id]; free(p); if (f?.kind === 'food') { take1(w); c.food = Math.min(100, c.food + f.heal); const n = Math.round(f.heal * .4); c.hp = Math.min(c.maxHp, c.hp + n); emit(w, 'heal', { x: p.x, y: p.y, z: p.z, n }); } } }
  else if (p.state === 'cast') { slow = .45; if (!p.hitDone && p.t > .24) { p.hitDone = true; unleash(w); } if (p.t > .46) free(p); }
  else if (p.state === 'hurt') { const v = 5 * (1 - p.t / .3) * dt; move(w, p, p.dx * v, p.dz * v); slow = 0; if (p.t >= .3) free(p); }
  if (p.state === 'free') { if (p.buf) act(w, p, inp); if (p.state === 'free' && inp.cast) tryCast(w, inp); if (p.state === 'free' && inp.interact) interact(w, inp.at); }
  // Whoever you just hit is knocked away, and you go with them, so a flurry never whiffs
  if (p.prey && (p.prey.t -= dt) > 0 && !p.mount && (p.state === 'light' ? !p.bash : p.state === 'heavy' ? p.sw.track : p.buf || inp.use)) { const e = p.prey.e, d = flat(e, p); if (e.state === 'dead' || d > 6 || !near(e, p, 2.5)) p.prey = null; else { const S2 = CLASSES[clsOf(w)].swings[0], gap = d - Math.max(e.r + .75, S2.reach * .62), a = Math.atan2(e.x - p.x, e.z - p.z); if (p.state === 'heavy' || Math.abs(angDiff(a, inp.aim)) < 1.6) { p.a += angDiff(a, p.a) * Math.min(1, dt * 14); if (gap > .02) { const v = Math.min(gap, 9.5 * dt), nx = p.x + Math.sin(a) * v, nz = p.z + Math.cos(a) * v; if (p.fly || p.wet || groundAt(w, nx, nz, p.y + 1.2) > p.y - 2.6) move(w, p, nx - p.x, nz - p.z); } } } }
  p.digging = false; if (p.state === 'free' && !p.blocking) slow *= shoot(w, p, inp, dt) * useItem(w, p, inp, dt); else { p.draw = CLASSES[clsOf(w)].ranged?.reload && p.loaded ? 1 : 0; p.aiming = false; } if (!p.digging) p.dig = null;
  const m = Math.hypot(inp.mx, inp.mz);
  if (!p.mount && /free|eat|light|heavy|cast/.test(p.state) && m > .15) { p.moving = true; p.run = !!inp.run && slow === 1 && !p.aiming && !p.blocking && !p.winded; if (p.run) { p.st -= 9 * dt; p.wait = Math.max(p.wait, .3); if (p.st <= 0) { p.st = 0; p.winded = true; } } const v = (p.fly ? p.run ? 17 : 9 : p.run ? T.run * (1 + sk(w, 'foot') * .03) : T.walk) * (p.swim ? .85 : p.wet ? .7 : 1) * (p.chill > 0 ? .7 : 1) * (bf(w, 'haste') ? 1.2 : 1) * (1 + perkOf(c, 'speed')) * (p.blocking ? .55 : 1) * slow * dt; move(w, p, inp.mx * v, inp.mz * v); if (!p.digging && !p.aiming && !p.blocking && p.state !== 'light' && p.state !== 'heavy' && p.state !== 'cast') p.a += angDiff(Math.atan2(inp.mx, inp.mz), p.a) * Math.min(1, dt * 16); }
  if (w.creative) { p.st = p.maxSt; p.winded = false; c.food = 100; c.hp = c.maxHp; }
}
// Hunger, healing over time and blessings
function live(w, p, dt) {
  const c = w.char, cold = (w.dim || season(w.save.day).i === 3) && !c.gear[3] && !isUnder(w); c.food = Math.max(0, c.food - dt * .09 * (p.run ? 2.2 : 1) * (cold ? 1.3 : 1) * (1 - sk(w, 'gut') * .14));
  if (c.food > 55 && p.safeT > 6 && c.hp < c.maxHp) { c.hp = Math.min(c.maxHp, c.hp + 1.3 * dt); c.food -= .25 * dt; } if (c.food <= 0 && c.hp > c.maxHp * .1) c.hp -= .5 * dt; for (const k in c.buffs) if ((c.buffs[k] -= dt) <= 0) { delete c.buffs[k]; emit(w, 'faded', { k }); }
}
/* ---- horses ---- */
export function getOff(w, thrown) { const p = w.player, e = p.mount; if (!e) return; p.mount = null; e.rider = false; e.state = 'graze'; e.t = 0; e.wait = 0; e.home = e.tame ? { x: e.x, z: e.z } : undefined; for (const [a, b] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1], [0, 0]]) if (!blocked(w, p, e.x + a, e.y, e.z + b)) { p.x = e.x + a; p.z = e.z + b; break; } p.y = e.y; p.gy = e.y; p.vy = 0; if (thrown) { p.dx = Math.sin(e.a + 1.6); p.dz = Math.cos(e.a + 1.6); enter(p, 'hurt'); } }
function ride(w, p, inp, dt) {
  const e = p.mount; if (e.state === 'dead' || !w.enemies.includes(e)) return getOff(w); fall(w, e, dt); e.move = 0; const m = Math.hypot(inp.mx, inp.mz);
  if (!e.tame) { e.mt += dt; e.a += Math.sin(e.mt * 9) * dt * 5; move(w, e, Math.sin(e.a) * 1.6 * dt, Math.cos(e.a) * 1.6 * dt); e.move = 3; if (e.ground && Math.random() < dt * 3) e.vy = 5; if (e.mt > 2.2) { e.mt = 0; if (Math.random() * 100 < e.temper) { e.tame = true; e.rec = { id: e.id + '-' + Math.floor(w.save.clock), coat: e.coat, owner: w.char.id }; w.save.horses.push(e.rec); deed(w, 'tame:horse'); gainXp(w, 25); emit(w, 'tamed', { x: e.x, z: e.z }); } else { e.temper += 14 + Math.random() * 12; emit(w, 'bucked', { x: e.x, z: e.z }); return getOff(w, true); } } }
  else if (e.rec.saddle) { const top = (inp.run ? 9 : 5) * (1 + sk(w, 'rider') * .07) * (bf(w, 'haste') ? 1.2 : 1) * Math.min(1, m); e.v = (e.v || 0) + (top - (e.v || 0)) * Math.min(1, dt * 3); if (m > .15) e.a += angDiff(Math.atan2(inp.mx, inp.mz), e.a) * Math.min(1, dt * 7); if (e.v > .1) { move(w, e, Math.sin(e.a) * e.v * dt, Math.cos(e.a) * e.v * dt); e.move = e.v; } if (p.jumpT > 0 && e.ground) { p.jumpT = 0; e.vy = 10.8; e.ground = false; emit(w, 'jump', { x: e.x, z: e.z }); } }
  p.x = e.x; p.z = e.z; p.y = e.y + 1.12; p.gy = e.ground ? e.y : Math.min(p.gy, e.y); p.vy = 0; p.ground = true; if (p.state === 'free' && !p.aiming && !p.digging) p.a = e.a; if (e.rec) Object.assign(e.rec, { x: e.x, y: e.y, z: e.z });
}
function tend(w, e) { // use whatever is in your hand on a horse, or climb on
  const p = w.player, c = w.char, it = ITEMS[held(w)?.id], id = held(w)?.id; if (p.mount) return getOff(w);
  if (it?.kind === 'horse') { if (!e.tame) return emit(w, 'deny', { text: 'It will not hold still. Tame it first' }); const slot = id === 'saddle' ? 'saddle' : 'armour', old = e.rec[slot]; if (old === id) return emit(w, 'deny', { text: 'Already wearing one' }); take1(w); e.rec[slot] = id; if (old) gain(w, old, 1); return emit(w, 'equip', { set: id === 'horse_iron' ? 'plate' : 'leather' }); }
  if (/^(wheat|bread)$/.test(id)) { take1(w); e.hp = Math.min(e.maxHp, e.hp + 25); if (!e.tame) e.temper += 16; emit(w, 'bite'); return emit(w, 'animal', { kind: 'horse', x: e.x, z: e.z }); }
  if (e.tame && e.rec.owner !== c.id) return emit(w, 'deny', { text: 'This horse belongs to someone else' }); p.mount = e; e.rider = true; e.state = 'ridden'; e.mt = 0; e.v = 0; p.blocking = false; emit(w, 'mount', { tame: e.tame, saddle: e.rec?.saddle });
}
const free = p => { p.state = 'free'; p.t = 0; }, enter = (p, s) => { p.state = s; p.t = 0; p.hitDone = false; };
function spend(p, n) { p.st -= n; p.wait = TUNE.regenDelay; }
const clsOf = w => ITEMS[held(w)?.id]?.cls || 'fist';
function take1(w) { if (w.creative) return; const h = held(w); if (h && !--h.n) w.char.bag[w.char.sel] = null; }
function creature(w, p, aim, reach) { return w.enemies.some(e => !mine(w, e) && e.state !== 'dead' && e.state !== 'rise' && near(e, p) && flat(e, p) < reach + e.r && (flat(e, p) < .9 || Math.abs(angDiff(Math.atan2(e.x - p.x, e.z - p.z), aim)) < 1)); }
// Holding attack breaks the highlighted block, unless something alive is in the way. Near enemies you only break blocks your tool is made for.
export function canDig(w, t, aim) { const p = w.player, b = t && BLOCKS[w.t.get(t.x, t.y, t.z)], cls = clsOf(w); if (CLASSES[cls].ranged || !b?.drop || !inReach(p, t) || creature(w, p, aim, CLASSES[cls].swings[0].reach + .5)) return false; return b.tool === cls || b.hard < .1 || !w.enemies.some(e => hostile(e) && flat(e, p) < 7); }
// Heavy attacks are a row of moves played one after another. Using one starts the wait for every weapon, each with its own length
export const waitOf = (w, cls) => { const H2 = CLASSES[cls]?.heavy; return H2 && w.player.cd ? Math.max(0, w.player.cd + H2.wait - w.time) : 0; };
function begin(w, p, i, inp) {
  const H2 = CLASSES[p.cls].heavy, s = H2.moves[i]; p.mi = i; p.sw = s; enter(p, 'heavy'); p.wait = Math.max(p.wait, s.end + .4); const q = p.prey?.e; if (!i || (s.track && !q)) p.a = inp.aim; if (s.track && q && q.state !== 'dead') p.a = Math.atan2(q.x - p.x, q.z - p.z);
  if (s.blink) blink(w, p, s.blink); if (s.dash) { p.marks = new Set(); p.inv = Math.max(p.inv, s.end); emit(w, 'moonstep', { x: p.x, y: p.y, z: p.z, a: p.a, ice: iceOf(w) }); } if (s.leap && p.ground && !p.fly) { p.vy = s.leap; p.air = 1; p.ground = false; }
  if (s.marks) emit(w, 'sheathe', { x: p.x, y: p.y, z: p.z, a: p.a, ice: iceOf(w) }); else emit(w, 'swing', { cls: p.cls, tier: ITEMS[held(w)?.id]?.tier, heavy: !i, wait: s.wind });
}
function blink(w, p, far) { // behind whoever is in front of you, if there is room to stand
  let best = far, t = null; for (const e of w.enemies) if (e.state !== 'dead' && e.state !== 'rise' && !mine(w, e) && near(e, p, 2)) { const d = flat(e, p); if (d < best + e.r && Math.abs(angDiff(Math.atan2(e.x - p.x, e.z - p.z), p.a)) < .9) { best = d; t = e; } } emit(w, 'blink', { x: p.x, y: p.y, z: p.z }); if (!t) { move(w, p, Math.sin(p.a) * .8, Math.cos(p.a) * .8); return; }
  const a = Math.atan2(t.x - p.x, t.z - p.z); for (const off of [0, .6, -.6, 1.2, -1.2]) { const x = t.x + Math.sin(a + off) * (t.r + .85), z = t.z + Math.cos(a + off) * (t.r + .85), y = groundAt(w, x, z, t.y + 1.2); if (Math.abs(y - t.y) > 1.6 || blocked(w, p, x, p.fly ? p.y : y, z)) continue; p.x = x; p.z = z; if (!p.fly) p.y = y; break; }
  p.prey = { e: t, t: 1.2 }; p.inv = Math.max(p.inv, .25); p.a = Math.atan2(t.x - p.x, t.z - p.z); emit(w, 'blink', { x: p.x, y: p.y, z: p.z });
}
function rush(w, p, s, dt) { if (p.t < .04) return; const v = s.dash * (1 - .55 * p.t / s.end) * dt; move(w, p, Math.sin(p.a) * v, Math.cos(p.a) * v); for (const e of w.enemies) if (e.state !== 'dead' && e.state !== 'rise' && !mine(w, e) && near(e, p, 2) && flat(e, p) < 1.5 + e.r) p.marks.add(e); }
const iceOf = w => held(w)?.id === 'demonblade';
function reap(w, p, s) { let n = 0; for (const e of p.marks || []) for (let i = 0; i < s.marks; i++) if (e.state !== 'dead') { n++; blow(w, p, e, s, i === s.marks - 1, 1); emit(w, 'mooncut', { x: e.x, y: e.y + e.h * (.3 + i * .12), z: e.z, a: i * 2.4, i, ice: iceOf(w) }); } p.marks = null; emit(w, 'slash', { x: p.x, y: p.y, z: p.z, a: p.a, arc: 1.7, reach: 3.2, combo: 0, cls: 'katana', heavy: true, pose: 'cross' }); if (n) { w.hitstop = .12; useUp(w, 2); } }
function haul(w, p, dt) { p.hooked = p.hooked.filter(q => q.e.state !== 'dead' && (q.t -= dt) > 0); for (const { e } of p.hooked) { const d = flat(e, p) - 1.4 - e.r; if (d > 0) { const v = Math.min(d, 15 * dt), a = Math.atan2(p.x - e.x, p.z - e.z); e.kx = e.kz = 0; move(w, e, Math.sin(a) * v, Math.cos(a) * v); } } }
function put(w, it) { const c = w.char, s = held(w); if (weak(w, it)) return; const old = c.gear[it.slot]; c.gear[it.slot] = w.creative ? { ...s } : s; if (!w.creative) c.bag[c.sel] = old; w.player.buf = null; emit(w, 'equip', { set: 'iron', text: 'Shield ready', once: 'shield' }); }
function act(w, p, inp) {
  const k = p.buf.k, c = w.char, it = ITEMS[held(w)?.id], cls = clsOf(w), C = CLASSES[cls]; p.buf = null;
  if (k === 'dodge') { if (p.mount) return; const cost = DODGE.cost * (1 - sk(w, 'roll') * .12); if (p.st < cost) return tired(w); p.prey = null; const m = Math.hypot(inp.mx, inp.mz); if (m > .15) { p.dx = inp.mx / m; p.dz = inp.mz / m; } else { p.dx = Math.sin(p.a); p.dz = Math.cos(p.a); } p.a = Math.atan2(p.dx, p.dz); spend(p, cost); p.inv = TUNE.iframes; enter(p, 'dodge'); emit(w, 'dodge', { x: p.x, y: p.y, z: p.z }); }
  else if (k === 'heavy') {
    if (it?.shield) return put(w, it); if (!C.heavy || it?.kind === 'block' || p.mount || (it && cls === 'fist')) return; if (weak(w, it)) return; if (waitOf(w, cls) > 0) return emit(w, 'wait'); const cost = C.heavy.stamina * (1 - sk(w, 'breaker') * .12); if (p.st < cost && !w.creative) return tired(w);
    spend(p, cost); p.cls = cls; p.bash = false; p.marks = p.hooked = null; if (!C.heavy.moves[0].track) p.prey = null; const long = C.heavy.moves.reduce((a, m) => a + m.end, 0); p.cdWas = p.cd; p.cd = w.time + long; p.cdLen = long; deed(w, 'heavy:' + cls); begin(w, p, 0, inp);
  }
  else if (k === 'light') {
    if (p.blocking && c.gear[4]) { if (p.st < BASH.stamina && !w.creative) return tired(w); spend(p, BASH.stamina); p.a = inp.aim; p.cls = 'fist'; p.bash = true; p.sw = BASH; enter(p, 'light'); return emit(w, 'swing', { cls: 'mace', tier: 'iron', wait: BASH.wind }); }
    if (it?.kind === 'heart') { if (c.maxHp >= 400) return emit(w, 'deny', { text: 'Your health cannot rise further' }); take1(w); c.maxHp += 20; c.hp = c.maxHp; return emit(w, 'heart', { x: p.x, y: p.y, z: p.z }); }
    if (it?.kind === 'food') { if (p.state !== 'free') return; if (c.hp >= c.maxHp && c.food > 97) return emit(w, 'deny', { text: 'You are full' }); p.bite = .12; return enter(p, 'eat'); }
    if (it?.kind === 'stamina') { if (c.stUp >= 200) return emit(w, 'deny', { text: 'Your stamina cannot rise further' }); take1(w); c.stUp += 20; stats(w); p.st = p.maxSt; return emit(w, 'stamina'); }
    if (it?.kind === 'tonic') { take1(w); c.buffs[it.buff] = 120; emit(w, 'drink'); return emit(w, 'blessed', { k: it.buff }); }
    if (it?.kind === 'book') return emit(w, 'open', { panel: 'guide' }); if (/^(bucket|rod|lighter)$/.test(it?.kind)) return handle(w, p, it, inp);
    if (it?.kind === 'egg') { const at = inp.target || { x: Math.floor(p.x + Math.sin(inp.aim) * 3), z: Math.floor(p.z + Math.cos(inp.aim) * 3) }, far = KINDS[it.spawns].boss ? 6 : 0, x = at.x + .5 + Math.sin(inp.aim) * far, z = at.z + .5 + Math.cos(inp.aim) * far, e = summon(w, it.spawns, x, z); e.y = groundAt(w, x, z, p.y + 6); if (KINDS[it.spawns].passive) e.state = 'graze'; e.coat = Math.floor(Math.random() * 5); e.temper = 0; e.egg = true; if (KINDS[it.spawns].boss) emit(w, 'boss', { x, y: e.y, z, kind: it.spawns }); return; }
    if (it?.kind === 'effigy') { if (!w.creative && c.level < it.level) return emit(w, 'deny', { text: `Nothing answers. Reach level ${it.level} first` }); if (w.dim || isUnder(w) || w.enemies.some(e => KINDS[e.kind].boss)) return emit(w, 'deny', { text: 'It needs open sky' }); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, x = p.x + Math.sin(a) * 9, z = p.z + Math.cos(a) * 9, y = groundAt(w, x, z); if (Math.abs(y - p.y) > 2 || blocked(w, { r: .9, h: 3.4 }, x, y, z) || w.t.fluid(x, y, z)) continue; take1(w); const e = summon(w, it.boss, x, z); e.cool = 1; e.a = Math.atan2(p.x - x, p.z - z); return emit(w, 'boss', { x, y, z, kind: it.boss }); } return emit(w, 'deny', { text: 'There is no room here' }); }
    if (/horse|seed/.test(it?.kind)) return;
    if (it?.slot !== undefined) { if (weak(w, it)) return; const s = held(w); if (it.kind === 'scroll' && ITEMS[c.gear[6]?.id]?.kind === 'tome') { const g = c.gear[6], n = ITEMS[g.id].room; g.spells ||= []; let i = 0; while (i < n && g.spells[i]) i++; if (i >= n) return emit(w, 'deny', { text: 'The pages are full' }); g.spells[i] = { id: s.id, n: 1 }; take1(w); return emit(w, 'equip', { set: 'leather', text: `${it.name} written into your book` }); } const old = c.gear[it.slot]; c.gear[it.slot] = w.creative ? { ...s, n: 1 } : s; c.bag[c.sel] = old; stats(w); return emit(w, 'equip', { set: it.set || (it.kind === 'armour' ? null : 'leather') }); }
    if (it?.kind === 'block' || C.ranged || canDig(w, inp.target, inp.aim)) return; if (weak(w, it)) return;
    p.combo = (p.state === 'light' || p.comboT > 0) && p.cls === cls ? (p.combo + 1) % C.swings.length : 0; p.a = inp.aim; if (p.prey) { const q = p.prey.e, a = Math.atan2(q.x - p.x, q.z - p.z); if (q.state !== 'dead' && flat(q, p) < 5 && Math.abs(angDiff(a, inp.aim)) < 1.3) p.a = a; } p.cls = cls; p.bash = false; p.sw = C.swings[p.combo]; enter(p, 'light'); p.comboT = p.sw.end + .35; emit(w, 'swing', { cls, tier: it?.tier, combo: p.combo, wait: p.sw.wind });
  }
}
const weak = (w, it) => { if (!it || mayUse(w.char, it, w.creative)) return false; emit(w, 'deny', { text: `Needs level ${levelOf(it)}` }); return true; };
const tired = w => emit(w, 'deny', { text: 'No stamina', stamina: true });
function useUp(w, n) { const s = held(w), it = ITEMS[s?.id]; if (!it?.uses || w.creative || Math.random() < sk(w, 'care') * .12) return; s.d = (s.d ?? usesOf(s)) - n; if (s.d <= 0) { w.char.bag[w.char.sel] = null; emit(w, 'broke', { id: s.id, tier: it.tier }); } }
function throwDirt(w, p, s) {
  emit(w, 'dirt', { x: p.x, y: p.y, z: p.z, a: p.a });
  for (const e of w.enemies) if (hostile(e) && e.state !== 'rise' && near(e, p) && flat(p, e) < s.dirt + .5 && Math.abs(angDiff(Math.atan2(e.x - p.x, e.z - p.z), p.a)) < s.dirtArc) { e.blind = s.blind; e.tx = p.x; e.tz = p.z; emit(w, 'blind', { x: e.x, y: e.y, z: e.z }); }
}
function blow(w, p, e, s, strong, soft) { // one hit on one creature
  const it = ITEMS[held(w)?.id], cls = p.cls, crit = Math.random() < sk(w, 'crit') * .05, power = (it?.cls === cls ? TIERS[it.tier].dmg * (it.bonus || 1) * powerOf(held(w)) : 1) * (1 + sk(w, 'might') * .06) * (1 + perkOf(w.char, 'dmg')) * (bf(w, 'might') ? 1.25 : 1) * (it?.cls && !p.bash && bf(w, 'keen') ? 1.15 : 1) * (crit ? 1.75 : 1);
  const K = KINDS[e.kind], fit = K.body === 'stone' && it?.cls === cls ? it.tier === 'crims' ? 0 : it.tier === 'blight' ? Math.max(1.6, K.weak?.[cls] ?? 1) : K.weak?.[cls] ?? 1 : K.weak?.[cls] ?? 1;
  const d = flat(p, e) || 1, dx = (e.x - p.x) / d, dz = (e.z - p.z) / d, k = (soft ? .3 : s.push ?? (strong ? 7 : 3)) * (e.kind === 'ashling' || e.kind === 'chicken' ? 1.5 : K.body === 'stone' ? .4 : 1), dmg = fit ? Math.max(1, Math.round(s.dmg * power * fit)) : 0; if (!soft && !(s.track && p.prey && p.prey.t > 0 && p.prey.e.state !== 'dead')) p.prey = { e, t: .9 }; else if (!soft && p.prey.e === e) p.prey.t = .9; if (!fit) emit(w, 'note', { text: 'Crimsium slides off living stone. Use blightight', once: 'crimstone' }); wound(w, e, dx, dz, k, dmg, crit ? 2 : fit, strong || crit, cls, it?.tier);
  if (cls === 'fist' && !p.bash) { emit(w, 'punch', { x: e.x - dx * e.r, y: e.y + e.h * ({ gutR: .5, headR: .9, upperL: .82 }[s.pose] || .75), z: e.z - dz * e.r, dx, dz, big: s.pose === 'headR', full: s.full }); if (p.state === 'light') { if (!p.combo) (p.row ||= new Map()).set(e.id, 1); else if (p.row?.get(e.id) === p.combo) { p.row.set(e.id, p.combo + 1); if (p.combo === 5) deed(w, 'sixpunch'); } } }
  if (e.state === 'dead' || K.boss || K.passive) return; if (s.stun) { e.state = 'stagger'; e.t = -s.stun; e.dash = false; } if (s.pull) (p.hooked ||= []).push({ e, t: .3 }); if (p.bash) { e.state = 'stagger'; e.t = -.15; e.dash = false; }
}
function strike(w, p, s, strong) {
  const it = ITEMS[held(w)?.id], cls = p.cls, far = it?.cls === cls ? it.far || 1 : 1, reach = s.reach * far; let hit = false;
  emit(w, 'slash', { x: p.x, y: p.y, z: p.z, a: p.a, arc: s.arc, reach, combo: p.combo, cls, heavy: p.state === 'heavy', pose: s.pose });
  const inArc = (o, r) => { const d = flat(p, o); return d <= reach + r && (d < .9 || Math.abs(angDiff(Math.atan2(o.x - p.x, o.z - p.z), p.a)) <= s.arc + .25); };
  for (const e of w.enemies) { if (e.state === 'dead' || e.state === 'rise' || mine(w, e) || !near(e, p, p.mount ? 2.2 : s.leap ? 2.6 : 1.7) || !inArc(e, .5 + (e.r > .7 ? .5 : 0))) continue; hit = true; blow(w, p, e, s, strong); }
  if (s.quake) emit(w, 'slam', { x: p.x + (s.crack ? Math.sin(p.a) * 1.4 : 0), y: p.y, z: p.z + (s.crack ? Math.cos(p.a) * 1.4 : 0), small: !s.ring && !s.crack }); if (s.ring) emit(w, 'toll', { x: p.x, y: p.y, z: p.z, r: s.reach }); if (p.bash && hit) { deed(w, 'bash'); emit(w, 'bash', { x: p.x + Math.sin(p.a), y: p.y + 1.1, z: p.z + Math.cos(p.a), iron: ITEMS[w.char.gear[4]?.id]?.shield !== 'wood' }); }
  if (hit) { w.hitstop = s.stop ?? (strong ? .1 : .045); if (!p.bash && !(p.state === 'heavy' && p.mi > 1)) useUp(w, CLASSES[cls].cost || 0); }
  const X = Math.floor(p.x), Z = Math.floor(p.z), Y = Math.floor(p.y + .01); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let k = -1; k <= 1; k++) if (w.t.get(X + a, Y + k, Z + b) && BLOCKS[w.t.get(X + a, Y + k, Z + b)].weed && !BLOCKS[w.t.get(X + a, Y + k, Z + b)].plant && inArc({ x: X + a + .5, z: Z + b + .5 }, 0)) breakBlock(w, X + a, Y + k, Z + b);
}
export function wound(w, e, dx, dz, k, dmg, fit, strong, cls, tier) {
  const K = KINDS[e.kind]; if (e.state === 'stun') dmg = Math.round(dmg * 1.5); if (e.rec?.armour) dmg = Math.max(1, Math.round(dmg * (1 - ITEMS[e.rec.armour].guard))); if (K.boss) k = 0; if (e.kind === 'king' && /kneel|rise/.test(e.state)) dmg = 0; e.hp -= dmg; if (cls !== 'burn') { e.kx = dx * k; e.kz = dz * k; } emit(w, 'hit', { id: e.id, x: e.x, y: e.y, z: e.z, h: e.h, dx, dz, dmg, strong, cls, tier, body: K.body, glance: fit < 1, crush: fit > 1 });
    if (e.hp <= 0) kill(w, e, dx, dz); else if (cls === 'burn') return; else if (K.passive) { e.state = 'flee'; e.t = 0; e.a = Math.atan2(dx, dz); emit(w, 'animal', { kind: e.kind, x: e.x, z: e.z, hurt: true }); } else if ((K.body === 'stone' ? cls === 'pick' || cls === 'mace' : strong || e.kind === 'ashling') && !e.dash && !K.boss) { e.state = 'stagger'; e.t = 0; }
}
/* bows and crossbows: p.draw is how far the string is pulled, or how far a crossbow has reloaded */
function shoot(w, p, inp, dt) {
  const h = held(w), it = ITEMS[h?.id], G = CLASSES[it?.cls]?.ranged; p.aiming = false; if (!G) { p.draw = 0; return 1; } const loaded = w.creative || count(w.char.bag, 'arrow') > 0;
  if (weak1(w, it, inp)) return 1; if (p.bowId !== h) { p.bowId = h; p.loaded = false; p.lock = false; p.draw = 0; }
  if (G.reload) { // pull the string by hand: hold until it catches, let go, then click to shoot
    if (!inp.use) p.lock = false; p.pulling = false; if (p.loaded) { p.draw = 1; if (inp.use) { p.a = inp.aim; p.aiming = true; } if (inp.light && !p.lock) { if (!loaded) emit(w, 'deny', { text: 'No arrows' }); else { p.a = inp.aim; p.aiming = true; loose(w, p, G, 1); p.loaded = false; p.lock = true; p.draw = 0; } } return p.aiming ? .7 : 1; }
    if (inp.use && !p.lock) { if (!loaded) { if (inp.light) emit(w, 'deny', { text: 'No arrows' }); return 1; } if (!p.draw) emit(w, 'draw'); p.pulling = true; p.a = inp.aim; p.draw = Math.min(1, (p.draw || 0) + dt / G.reload); if (p.draw >= 1) { p.loaded = true; p.lock = true; emit(w, 'latched'); } return .4; } p.draw = Math.max(0, (p.draw || 0) - dt * 3); return 1; }
  if (inp.use) { if (!loaded) { if (inp.light) emit(w, 'deny', { text: 'No arrows' }); p.draw = 0; return 1; } if (!p.draw) emit(w, 'draw'); p.draw = Math.min(1, (p.draw || 0) + dt / G.draw); p.a = inp.aim; p.aiming = true; return .5; }
  if (p.draw > .2) loose(w, p, G, p.draw); p.draw = 0; return 1;
}
function loose(w, p, G, pull) {
  if (!w.creative) take(w.char.bag, 'arrow', 1); const cls = ITEMS[held(w).id].cls, v = G.speed * (.55 + .45 * pull), dx = Math.sin(p.a), dz = Math.cos(p.a); let vy = 0, best = 18; // aim up or down at whatever is in the line of fire
  for (const e of w.enemies) { const d = flat(e, p); if (e.state !== 'dead' && !mine(w, e) && d < best && d > .5 && Math.abs(angDiff(Math.atan2(e.x - p.x, e.z - p.z), p.a)) < .5 / d + .06) { best = d; vy = (e.y + e.h * .55 - p.y - 1.15) / d * v; } }
  (w.shots ||= []).push({ x: p.x + dx * .5, y: p.y + 1.15, z: p.z + dz * .5, dx, dz, vy, v, mine: true, cls, dmg: Math.round(G.dmg * (.3 + .7 * pull * pull) * powerOf(held(w)) * (1 + perkOf(w.char, 'dmg')) * (1 + sk(w, 'marks') * .08) * (bf(w, 'might') ? 1.25 : 1)), strong: pull > .95, t: 0 }); emit(w, 'shoot', { x: p.x, z: p.z, heavy: cls === 'crossbow' }); useUp(w, 1);
}
const weak1 = (w, it, inp) => !mayUse(w.char, it, w.creative) && (inp.use ? (inp.light && weak(w, it), true) : false);
export function kill(w, e, dx, dz) {
  if (e.site) { const q = w.save.sites[e.site]; q.left = Math.max(0, q.left - 1); if (!q.left && !KINDS[e.kind].passive) { const kind = w.t.sitesNear(e.x, e.z, 1).find(s => s.key === e.site)?.kind, job = w.char.bounty; q.cleared = w.save.day; deed(w, 'clear:' + kind); if (job && job.kind === kind && job.have < job.n) { job.have++; emit(w, 'bounty', { ...job }); } emit(w, 'cleared', { kind }); } } deed(w, 'kill:' + e.kind);
  const K = KINDS[e.kind], at = [e.x, e.y + .6, e.z], some = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); e.state = 'dead'; e.t = 0; emit(w, 'kill', { x: e.x, y: e.y, z: e.z, dx, dz, kind: e.kind, body: K.body });
  if (K.passive) { if (e.rec) { w.save.horses = w.save.horses.filter(h => h !== e.rec); for (const q of ['saddle', 'armour']) if (e.rec[q]) drop(w, e.rec[q], 1, ...at); } for (const [id, a, b] of K.loot) drop(w, id, some(a, b), ...at); return; } w.char.kills = (w.char.kills || 0) + 1; gainXp(w, K.xp || { husk: 14, archer: 10, ashling: 5, cairn: 18 }[e.kind] || 6); const job = w.char.bounty; if (job && job.kind === e.kind && job.have < job.n) { job.have++; emit(w, 'bounty', { ...job }); }
  for (const [id, n] of K.boss ? [] : loot(w, e)) drop(w, id, n, ...at); if (e.kind === 'stag') { (w.save.bosses ||= {}).stag = true; for (const [id, n] of [['stagheart', 1], ['cape_stag', 1], ['stamember', 2], ['heart', 2], ['coin', 53000], ['horn', 2]]) drop(w, id, n, ...at); emit(w, 'felled', { name: K.name }); return; }
  if (e.kind === 'king') { (w.save.bosses ||= {}).king = true; for (const [id, n] of [['demonblade', 1], ['cape_demon', 1], ['blight', 56], ['dust', 6], ['heart', 3], ['stamember', 3], ['coin', 215000]]) drop(w, id, n, ...at); emit(w, 'felled', { name: K.name, king: true }); return; }
  if (e.kind === 'slime') { if (!e.small) for (const k of [-1, 1]) { const m = summon(w, 'slime', e.x + k * .7, e.z); Object.assign(m, { small: true, r: .28, h: .6, hp: 24, maxHp: 24, y: e.y, state: 'chase' }); } drop(w, 'coin', some(1, 6) * 24 + some(0, 23), ...at); if (Math.random() < .35) drop(w, 'stamember', Math.random() < .12 ? 1 : 0, ...at); return; }
  if (K.cold) { drop(w, 'coin', some(5, 14) * 24 + some(0, 23), ...at); if (e.kind === 'frozen') drop(w, 'rotten', some(1, 2), ...at); if (e.kind === 'rime') drop(w, 'blightore', some(1, 2), ...at); if (e.kind === 'wisp') drop(w, 'arrow', some(2, 5), ...at); return; }
  if (K.night) { drop(w, 'coin', some(2, 7) * 24 + some(0, 23), ...at); const z = e.kind === 'zombie'; if (Math.random() < (z ? .85 : .04)) drop(w, 'rotten', z ? some(1, 2) : 1, ...at); if (Math.random() < (z ? .06 : .95)) drop(w, 'bone', z ? 1 : some(1, 2), ...at); if (!z) drop(w, 'arrow', some(1, 3), ...at); return; }
  if (e.kind === 'cairn') { drop(w, 'coin', some(5, 14) * 24 + some(0, 23), ...at); drop(w, 'stone', some(3, 6), ...at); drop(w, 'ore', some(1, 3), ...at); return; }
  const husk = e.kind !== 'ashling'; drop(w, 'coin', some(2, husk ? 10 : 5) * 24 + some(0, 23), ...at); if (husk || Math.random() < .3) drop(w, 'bone', some(1, husk ? 2 : 1), ...at); if (husk && Math.random() < .3) drop(w, 'ore', 2, ...at); if (e.kind === 'archer') drop(w, 'arrow', some(1, 4), ...at);
}
export function hurt(w, p, e, atk) {
  if (p.state === 'dead' || w.creative) return; if (atk.soft && p.state === 'dodge') return; if (KINDS[e.kind]?.cold && p.inv <= 0) p.chill = 2.2; if (p.inv > 0) { if (p.state === 'dodge') emit(w, 'evade', { x: p.x, y: p.y, z: p.z }); return; }
  const c = w.char, d = flat(p, e) || 1, wall = c.gear[4], face = p.blocking && wall && Math.abs(angDiff(Math.atan2(e.x - p.x, e.z - p.z), p.a)) < 1.25 && atk.name !== 'spikes' && !atk.soft; let raw = atk.dmg * w.level.dmg * (1 - Math.min(.82, guardOf(c.gear))) * (1 - perkOf(c, 'guard')) * (1 - sk(w, 'skin') * .04) * (bf(w, 'guard') ? .8 : 1);
  if (face && p.blockT < .24) { p.inv = .35; gainXp(w, 2); deed(w, 'parry'); p.st = Math.min(p.maxSt, p.st + 15); if (e.state && !KINDS[e.kind].boss) { e.state = 'stagger'; e.t = -.9; e.dash = false; } return emit(w, 'parry', { x: p.x, y: p.y, z: p.z }); }
  if (face && p.st > 5) { spend(p, Math.min(p.st, raw * .8)); raw *= 1 - Math.min(.98, ITEMS[wall.id].block + (wall.up || 0) * .015); wall.d = Math.min(usesOf(wall), wall.d ?? usesOf(wall)) - 1; if (wall.d <= 0) { c.gear[4] = null; emit(w, 'broke', { id: wall.id }); } emit(w, 'blocked', { x: p.x, z: p.z, iron: ITEMS[wall.id].shield !== 'wood' }); }
  if (p.mount) { const h = p.mount, share = raw * .55; raw -= share; h.hp -= share * (1 - (h.rec?.armour ? ITEMS[h.rec.armour].guard : 0)); emit(w, 'animal', { kind: 'horse', x: h.x, z: h.z, hurt: true }); if (h.hp <= 0) { getOff(w, true); h.state = 'graze'; kill(w, h, 0, 0); } } // the horse shares the blow
  if (p.ward > 0) { const n = Math.min(p.ward, raw); p.ward -= n; raw -= n; emit(w, 'blocked', { x: p.x, z: p.z }); if (raw < 1) { p.inv = .3; return; } }
  const dmg = Math.max(1, Math.round(raw)); c.hp = Math.max(0, c.hp - dmg); p.safeT = 0; p.dx = (p.x - e.x) / d; p.dz = (p.z - e.z) / d; p.buf = null; w.hitstop = atk.soft ? 0 : .09; const worn = [c.gear[1], c.gear[0], c.gear[2]].find(Boolean); emit(w, 'hurt', { x: p.x, y: p.y, z: p.z, dmg, armour: worn && ITEMS[worn.id].set }); c.gear.forEach((s, i) => { if (!s || !/^[0125]$/.test(i) || Math.random() < sk(w, 'care') * .12) return; s.d = (s.d ?? usesOf(s)) - 1; if (s.d <= 0) { c.gear[i] = null; emit(w, 'broke', { id: s.id }); } });
  if (c.hp > 0) { if (face || p.mount) p.inv = .4; else if (atk.soft) p.inv = .6; else { enter(p, 'hurt'); p.inv = .5; } return; }
  if (p.mount) getOff(w); enter(p, 'dead'); p.killer = atk.soft ? atk.name : `${KINDS[e.kind].name}, ${atk.name}`; let lost = '';
  const rank = w.save.rank; if (rank === 'Peasant') lost = 'You keep everything you carried.'; else if (rank === 'Blacksmith') { const n = Math.floor(c.coins / 2); c.coins -= n; lost = n ? `You dropped ${klips(n)}.` : ''; }
  else if (rank === 'Knight') { const items = [...c.bag, ...c.gear, ...c.vanity].filter(Boolean); if (items.length || c.coins) { w.save.packs.push({ x: p.x, y: p.y, z: p.z, items, coins: c.coins, k: 1, owner: c.id, dim: w.dim }); c.bag = Array(36).fill(null); c.gear = newGear(); c.vanity = newGear(); c.coins = 0; lost = 'Everything you carried lies where you fell.'; } }
  else { w.save.gone = true; lost = 'One life was all this world allowed. It ends here.'; }
  emit(w, 'death', { x: p.x, y: p.y, z: p.z, lost });
}
export function respawn(w) { const s = w.player.spawn, foe = w.enemies.find(e => KINDS[e.kind].boss && e.state !== 'dead' && !e.egg); if (w.dim) shift(w, true); w.char.hp = w.char.maxHp; w.char.food = Math.max(60, w.char.food); w.roots = []; w.rocks = []; w.shots = []; w.enemies = w.enemies.filter(e => KINDS[e.kind].passive); w.calm = 12; wake(w, { spawn: s }); if (foe) { gain(w, foe.kind === 'king' ? 'sigil' : 'effigy', 1); emit(w, 'note', { text: foe.kind === 'king' ? 'The sigil has returned to you' : 'The effigy has returned to you' }); } emit(w, 'respawn'); }

/* ---- blocks ---- */
function inReach(p, t) { return Math.hypot(t.x + .5 - p.x, t.y + .5 - p.y - .9, t.z + .5 - p.z) < REACH; }
function plant(w, p, t) { const crop = ITEMS[holds(w)].plant, id = w.t.get(t.x, t.y, t.z), low = BLOCKS[id].weed ? t.y - 1 : t.y, soil = w.t.get(t.x, low, t.z), over = w.t.get(t.x, low + 1, t.z); if (w.placeT > 0 || !inReach(p, t) || !(WILD.has(soil) || soil === ID.dirt || soil === ID.farm) || (over && !(BLOCKS[over].weed && !BLOCKS[over].plant))) return 1; w.placeT = .2; w.t.set(t.x, low, t.z, ID.farm); w.t.set(t.x, low + 1, t.z, ID.sprout); w.save.crops[`${t.x},${low + 1},${t.z}`] = { t: w.save.day * DAY + w.save.clock, k: crop }; deed(w, 'plant'); take1(w); emit(w, 'place', { x: t.x, y: low, z: t.z, key: 'farm' }); return 1; }
function feedCrop(w, p, t) { // bone meal: a third of the way to ripe
  const c = w.save.crops[`${t.x},${t.y},${t.z}`]; if (w.placeT > 0 || !inReach(p, t) || !c || w.t.get(t.x, t.y, t.z) !== ID.sprout) return 1; w.placeT = .3; w.save.crops[`${t.x},${t.y},${t.z}`] = typeof c === 'number' ? { t: c - 330, k: 'wheat' } : { ...c, t: c.t - 330 }; w.cropT = 0; take1(w); emit(w, 'place', { x: t.x, y: t.y, z: t.z, key: 'leaves' }); return 1;
}
function useItem(w, p, inp, dt) {
  const it = ITEMS[held(w)?.id], t = inp.target; if (!t || !(inp.use || (it?.plant && inp.right))) return 1;
  if (it?.kind !== 'block') {
    if (it && it.kind !== 'tool' && it.kind) return it.kind === 'seed' || (it.plant && inp.right) ? plant(w, p, t) : it.kind === 'meal' ? feedCrop(w, p, t) : it.kind === 'sail' && w.placeT <= 0 && w.t.get(t.x, t.y, t.z) === ID.millrod ? (w.placeT = .3, hang(w, t.x, t.y, t.z), 1) : 1; if (!canDig(w, t, inp.aim)) return 1; const b = BLOCKS[w.t.get(t.x, t.y, t.z)], cls = clsOf(w), fits = b.tool === cls, T = it?.cls ? TIERS[it.tier] : null, ok = !b.needs || w.creative || (cls === 'pick' && T.level >= b.needs); if (!ok && b.needs === 5) { if (w.placeT <= 0) { w.placeT = 1.2; emit(w, 'deny', { text: `Only a blightight pickaxe can break ${b.name.toLowerCase()}` }); } return 1; } if (w.creative) { if (w.placeT > 0 || t.y < 1) return 1; w.placeT = .16; p.a = Math.atan2(t.x + .5 - p.x, t.z + .5 - p.z); breakBlock(w, t.x, t.y, t.z, true); return 1; }
    const rate = (1 + sk(w, 'quarry') * .12) * (b.tool ? (fits ? T.speed : .5) * (ok ? 1 : .3) : T ? 1.2 : .7); p.digging = true; p.cls = cls; p.a = Math.atan2(t.x + .5 - p.x, t.z + .5 - p.z);
    if (!p.dig || p.dig.x !== t.x || p.dig.y !== t.y || p.dig.z !== t.z) p.dig = { x: t.x, y: t.y, z: t.z, k: 0, tick: .1 };
    p.dig.k += dt * rate / b.hard; if ((p.dig.tick -= dt) <= 0) { p.dig.tick = .34; emit(w, 'dig', { x: t.x, y: t.y, z: t.z, key: b.key, cls, tier: it?.tier }); }
    if (p.dig.k >= 1) { breakBlock(w, t.x, t.y, t.z, !ok); p.dig = null; if (!ok) emit(w, 'deny', { text: ['', 'Needs a pickaxe', 'Needs a stone pickaxe or better', 'Needs a rustiron pickaxe or better', 'Needs an iron pickaxe', 'Needs a blightight pickaxe'][b.needs] }); if (b.hard >= .1) useUp(w, 1); } return .55;
  }
  if (it.kind === 'block' && w.placeT <= 0) {
    const soft = BLOCKS[w.t.get(t.x, t.y, t.z)].weed, x = t.x + (soft ? 0 : t.nx), y = t.y + (soft ? 0 : t.ny), z = t.z + (soft ? 0 : t.nz), now = w.t.get(x, y, z); w.placeT = .17;
    if ((now && !BLOCKS[now].weed && !BLOCKS[now].fluid) || !inReach(p, { x, y, z }) || y >= H || y < 1) return 1; const b = BLOCKS[it.block], tall = it.block === ID.door;
    if (tall && w.t.get(x, y + 1, z)) return 1; if (it.block === ID.cane) { if (w.t.get(x, y - 1, z) !== ID.cane && !canCane(w, x, y - 1, z)) { emit(w, 'deny', { text: 'Sugarcane needs soil right beside water' }); return 1; } w.save.crops[`${x},${y},${z}`] ||= { t: w.save.day * DAY + w.save.clock, k: 'cane' }; } else if (b.prop && !b.hang && !w.t.solid(x, y - 1, z)) return 1; const part = isMill(it.block) ? layOut(w, x, y, z, it.block, soft ? [0, 1, 0] : [t.nx, t.ny, t.nz]) : 0; if (part === null) { w.placeT = .6; emit(w, 'deny', { text: 'The centre rod goes on the side of a gearbox' }); return 1; }
    if (b.solid) for (const o of [p, ...w.enemies]) if (o.state !== 'dead' && x < o.x + o.r && x + 1 > o.x - o.r && z < o.z + o.r && z + 1 > o.z - o.r && y < o.y + o.h && y + (tall ? 2 : 1) > o.y + .02) return 1;
    if (OVENS[b.key]) (w.t.turned ||= {})[`${x},${y},${z}`] = p.x - x > p.z - z ? 0 : 4; // the mouth faces you, on a side you can see
    if (w.t.set(x, y, z, it.block)) { if (part) placed(w, x, y, z, part); if (tall) w.t.set(x, y + 1, z, it.block); take1(w); p.a = Math.atan2(x + .5 - p.x, z + .5 - p.z); emit(w, 'place', { x, y, z, key: b.key }); }
  }
  return 1;
}
const canCane = (w, x, y, z) => { const g = w.t.get(x, y, z); return (WILD.has(g) || g === ID.dirt || g === ID.sand || g === ID.farm) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => w.t.get(x + a, y, z + b) === ID.water); };
/* ---- buckets, rods and flint ---- */
const caulKey = (w, q) => (w.dim ? 'u' : '') + `${q.x},${q.y},${q.z}`;
export const waterIn = (w, q) => w.save.caul[caulKey(w, q)] || 0;
export function fillCauldron(w, q) { w.save.caul[caulKey(w, q)] = 3; w.t.set(q.x, q.y, q.z, ID.cauldron); }
function quench(w, x, y, z, r) { let n = 0; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let k = -1; k <= 1; k++) if (w.t.get(x + a, y + k, z + b) === ID.lava) { w.t.set(x + a, y + k, z + b, ID.obsidian); n++; } if (n) { deed(w, 'quench', n); emit(w, 'quench', { x, y, z }); } return n; }
function handle(w, p, it, inp) {
  const at = inp.pool, t = inp.target, id = holds(w), hb = held(w), swap = to => { if (w.creative) return; const d = Math.min(usesOf(hb), hb.d ?? usesOf(hb)) - 1, up = hb.up; if (d <= 0) { take1(w); return emit(w, 'broke', { id: it.empty, tier: it.metal }); } if (hb.n > 1) { take1(w); gain(w, to, 1, { d, up }); } else w.char.bag[w.char.sel] = { id: to, n: 1, d, ...(up ? { up } : {}) }; }, full = k => it.empty.replace('bucket', k + '_bucket'), near1 = q => q && inReach(p, q);
  if (it.kind === 'bucket') {
    if (it.holds === 'water' && near1(t) && w.t.get(t.x, t.y, t.z) === ID.cauldron) { fillCauldron(w, t); swap(it.empty); return emit(w, 'splash', { x: t.x + .5, y: t.y + .9, z: t.z + .5 }); }
    if (!it.holds) { if (!near1(at)) return; const f = w.t.get(at.x, at.y, at.z); if (f === ID.brine) return emit(w, 'deny', { text: 'It would freeze the bucket solid' }); if (f === ID.lava && it.metal === 'wood' && !w.creative) { take1(w); emit(w, 'burnt', { x: at.x + .5, y: at.y + 1, z: at.z + .5 }); return emit(w, 'deny', { text: 'The wooden bucket burns away' }); } const wide = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => w.t.get(at.x + a, at.y, at.z + b) === f).length; if (f === ID.lava || wide < 2) w.t.set(at.x, at.y, at.z, 0); swap(full(f === ID.lava ? 'lava' : 'water')); return emit(w, 'splash', { x: at.x + .5, y: at.y + .5, z: at.z + .5, lava: f === ID.lava }); }
    const wet = it.holds === 'water'; if (near1(at) && wet && w.t.get(at.x, at.y, at.z) === ID.lava) { quench(w, at.x, at.y, at.z, 1); return swap(it.empty); } if (!near1(t)) return; const soft = BLOCKS[w.t.get(t.x, t.y, t.z)].weed, x = t.x + (soft ? 0 : t.nx), y = t.y + (soft ? 0 : t.ny), z = t.z + (soft ? 0 : t.nz), now = BLOCKS[w.t.get(x, y, z)]; if ((now.key !== 'air' && !now.weed) || y < 1 || y >= H) return; if (w.dim && wet) return emit(w, 'deny', { text: 'The water freezes and shatters' });
    w.t.set(x, y, z, wet ? ID.water : ID.lava); swap(it.empty); emit(w, 'splash', { x: x + .5, y: y + .5, z: z + .5, lava: !wet }); if (wet) quench(w, x, y, z, 1); else if ([[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]].some(([a, b, c]) => w.t.get(x + a, y + b, z + c) === ID.water)) quench(w, x, y, z, 0); return;
  }
  if (it.kind === 'rod') {
    if (w.cast) { const c = w.cast; w.cast = null; if (c.nibble > 0) { deed(w, 'catch'); gainXp(w, 5); const q = Math.random(); gain(w, q < .84 ? 'fish' : q < .9 ? 'leather' : q < .95 ? 'bone' : q < .985 ? 'cane' : 'goldcoin', 1); emit(w, 'pickup', { id: 'fish', n: 0, silent: true }); emit(w, 'splash', { x: c.x, y: c.y, z: c.z }); useUp(w, 1); } else emit(w, 'reel'); return; }
    if (!at || w.t.get(at.x, at.y, at.z) !== ID.water || Math.hypot(at.x + .5 - p.x, at.z + .5 - p.z) > 9) return emit(w, 'deny', { text: 'Cast it into water' }); p.a = Math.atan2(at.x + .5 - p.x, at.z + .5 - p.z); w.cast = { x: at.x + .5, y: at.y + 1, z: at.z + .5, t: 0, bite: 2.5 + Math.random() * 5, nibble: 0 }; return emit(w, 'cast', { x: at.x + .5, y: at.y + 1, z: at.z + .5 });
  }
  if (it.kind === 'lighter') { if (!near1(t)) return; useUp(w, 1); for (const [x, y, z] of [[t.x + t.nx, t.y + t.ny, t.z + t.nz], [t.x, t.y + 1, t.z], [t.x + 1, t.y, t.z], [t.x - 1, t.y, t.z], [t.x, t.y, t.z + 1], [t.x, t.y, t.z - 1]]) if (openGate(w, x, y, z)) return; emit(w, 'spark', { x: t.x + .5 + t.nx * .6, y: t.y + .5 + t.ny * .6, z: t.z + .5 + t.nz * .6 }); }
}
function casting(w, p, dt) { const c = w.cast; if (!c) return; c.t += dt; if (holds(w) !== 'rod' || p.state === 'dead' || flat(c, p) > 11 || p.moving && flat(c, p) > 9.5) { w.cast = null; return; } if (c.nibble > 0) { if ((c.nibble -= dt) <= 0) c.bite = c.t + 2 + Math.random() * 5; } else if (c.t > c.bite) { c.nibble = 1.5; emit(w, 'nibble', { x: c.x, y: c.y, z: c.z }); } }
/* ---- the gate to the Underworld ---- */
export function openGate(w, x, y, z) { // the hole must be a clean rectangle with obsidian on all four sides
  const get = (a, b, c) => w.t.get(a, b, c); if (get(x, y, z)) return false;
  for (const [u, v] of [[1, 0], [0, 1]]) { let l = 0, r = 0, b = 0, t = 0; while (l < 7 && !get(x - u * (l + 1), y, z - v * (l + 1))) l++; while (r < 7 && !get(x + u * (r + 1), y, z + v * (r + 1))) r++; while (b < 7 && y - b > 1 && !get(x, y - b - 1, z)) b++; while (t < 7 && !get(x, y + t + 1, z)) t++; const W = l + r + 1, T = b + t + 1; if (W < 2 || T < 3 || W > 7 || T > 7) continue; let ok = true;
    for (let i = -l - 1; i <= r + 1 && ok; i++) for (let k = -b - 1; k <= t + 1 && ok; k++) { const ex = i === -l - 1 || i === r + 1, ey = k === -b - 1 || k === t + 1; if (ex && ey) continue; const g = get(x + u * i, y + k, z + v * i); if (ex || ey ? g !== ID.obsidian : g !== 0) ok = false; } if (!ok) continue;
    for (let i = -l; i <= r; i++) for (let k = -b; k <= t; k++) w.t.set(x + u * i, y + k, z + v * i, ID.portal); w.save.gates.push({ dim: w.dim, x: x - u * l, y: y - b, z: z - v * l, u, v }); emit(w, 'gateopen', { x: x + .5, y: y + 1, z: z + .5 }); return true; }
  return false;
}
function gate(w, p, dt) { const here = w.t.get(Math.floor(p.x), Math.floor(p.y + .5), Math.floor(p.z)) === ID.portal; if (!here) { p.through = false; p.gateT = 0; return; } if (p.through || p.state === 'dead') return; if (!p.gateT) emit(w, 'gatehum'); if ((p.gateT = (p.gateT || 0) + dt) > 1.7) { p.gateT = 0; shift(w); } }
export function shift(w, home) { // step into the other world. A gate is raised there if none stands nearby
  const p = w.player; if (p.mount) getOff(w); w.dim = 1 - w.dim; w.t = w.land(w.dim); for (const e of w.enemies) if (isPet(e) && !e.rec.sit) e.rec.dim = w.dim; w.enemies = []; w.drops = []; w.shots = []; w.rocks = []; w.roots = []; w.cast = null; w.set = []; w.sprung = new Map(); w.loose = new Map(); w.placeCheck = 0; w.calm = 8; w.spawnT = 4; p.prey = null; p.wet = null; p.fly = false; if (home) { emit(w, 'dim', { dim: w.dim }); return; }
  let g = null, best = 60; for (const q of w.save.gates) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (q.dim === w.dim && d < best && w.t.get(q.x, q.y, q.z) === ID.portal) { best = d; g = q; } }
  if (!g) { const L = w.t.half - 12, cx = clamp(Math.round(p.x), -L, L), cz = clamp(Math.round(p.z), -L, L), low = w.dim ? BRINE : w.t.base + SEA; let at = null; for (let r = 0; r < 60 && !at; r += 2) for (let i = 0; i < 16 && !at; i++) { const a = i / 16 * 6.283, x = Math.round(cx + Math.sin(a) * r), z = Math.round(cz + Math.cos(a) * r), h = w.t.height(x, z); if (h > low && h < H - 14 && !w.t.sitesNear(x, z, 1).some(s => Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) < s.R + 5) && [[3, 0], [-3, 0], [0, 3], [0, -3]].every(([b, c]) => Math.abs(w.t.height(x + b, z + c) - h) < 3)) at = [x, h, z]; }
    const [x, h, z] = at || [cx, Math.max(low + 1, Math.min(H - 14, w.t.height(cx, cz))), cz]; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { for (let k = 1; k < 8; k++) if (w.t.get(x + a, h + k, z + b)) w.t.set(x + a, h + k, z + b, 0); if (!w.t.solid(x + a, h, z + b)) w.t.set(x + a, h, z + b, w.dim ? ID.packedice : ID.stone); }
    for (let i = -1; i <= 2; i++) for (let k = 1; k <= 5; k++) w.t.set(x + i, h + k, z, i === -1 || i === 2 || k === 1 || k === 5 ? ID.obsidian : ID.portal); g = { dim: w.dim, x, y: h + 2, z, u: 1, v: 0 }; w.save.gates.push(g); }
  p.x = g.x + .5 + g.v * 1; p.z = g.z + .5 + g.u * 1; p.y = g.y; let n = 0; while (blocked(w, p, p.x, p.y, p.z) && n++ < 6) p.y++; p.gy = p.y; p.vy = 0; p.through = true; if (w.dim) deed(w, 'gate'); emit(w, 'dim', { dim: w.dim, arrive: true });
}
export const chestKey = (x, y, z) => `${x},${y},${z}`;
export function chestAt(w, x, y, z) {
  const k = (w.dim ? 'u' : '') + chestKey(x, y, z); if (w.save.chests[k]) return w.save.chests[k]; const c = w.save.chests[k] = Array(18).fill(null);
  if (w.t.edits[(x >> 4) + ',' + (z >> 4)]?.[y * 256 + (z & 15) * 16 + (x & 15)] === undefined) { const r = n => w.t.h(x, z, 90 + n), much = w.level?.loot || 1, luck = (n, k) => r(n) < k * much, put = (id, a, b, chance = 1) => { if (r(id.length + a * 7 + b) < (chance < 1 ? chance * much : 1)) give(c, id, Math.max(1, Math.round((a + Math.floor(r(id.length * 3 + b) * (b - a + 1))) * Math.min(1.1, .4 + much * .6)))); }, gear = (tiers, n) => { const t = tiers[Math.floor(r(n) * tiers.length)], q = `${t}_${['sword', 'axe', 'pick', 'claymore', 'spear', 'mace', 'halberd', 'dagger'][Math.floor(r(n + 1) * 8)]}`; const z2 = q.replace('_sword', '_katana'), z3 = z2 !== q && ITEMS[z2] && r(n + 3) < .3 ? z2 : q; give(c, z3, 1, Math.floor(ITEMS[z3].uses * (.4 + r(n + 2) * .6))); };
    const place = w.t.sitesNear(x, z, 1).find(s => Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) <= s.R + 1)?.kind || (w.t.gen > 2 && !w.dim && w.t.height(x, z) - y > 9 ? 'cave' : null);
    if (place === 'keep') { put('blight', 1, 3, .8); put('iron', 2, 5); put('goldcoin', 1, 2, .7); put('cooked_beef', 1, 4); put('heart', 1, 1, .55); put('arrow', 6, 14); put('dust', 1, 4); if (luck(23, .7)) gear(['iron', 'iron', 'blight'], 20); if (luck(24, .22)) give(c, 'blightplate_' + Math.floor(r(25) * 4), 1); if (luck(29, .42)) give(c, 'scroll_' + ['nova', 'step', 'icicles', 'star'][Math.floor(r(30) * 4)], 1); if (luck(31, .2)) give(c, ['ring_rime', 'neck_heart', 'ear_ice'][Math.floor(r(32) * 3)], 1); }
    else if (place === 'cave') { put('iron', 1, 4, .8); put('ironore', 2, 5, .75); put('lump', 3, 8); put('arrow', 4, 10); put('heart', 1, 1, .6); if (luck(23, .5)) gear(['rust', 'iron'], 20); if (luck(24, .28)) give(c, 'ironplate_' + Math.floor(r(25) * 3), 1); if (luck(26, .16)) give(c, 'crossbow', 1); }
    else if (place === 'temple') { put('goldcoin', 1, 1, .5); put('petals', 1, 4, .5); put('iron', 1, 4, .8); put('bar', 2, 5, .8); put('heart', 1, 1, .55); put('cooked_beef', 1, 3); if (luck(23, .7)) gear(['iron', 'rust', 'rust'], 20); if (luck(24, .42)) give(c, (r(28) < .25 ? 'ironplate_' : 'rustplate_') + Math.floor(r(25) * 4), 1); if (luck(29, .36)) give(c, 'scroll_' + ['boulder', 'ward', 'chain', 'mend', 'siphon'][Math.floor(r(30) * 5)], 1); if (luck(31, .24)) give(c, ['neck_tear', 'neck_sun', 'ear_swift', 'ear_gold', 'ring_owl'][Math.floor(r(32) * 5)], 1); }
    else if (place === 'outpost') { put('nugget', 1, 2, .5); put('bar', 1, 3, .75); put('ore', 2, 5, .75); put('arrow', 3, 8); if (luck(27, .24)) give(c, 'bow', 1); put('bread', 1, 3); put('leather', 1, 3, .6); if (luck(23, .6)) gear(['copper', 'copper', 'rust'], 20); if (luck(29, .16)) give(c, 'scroll_' + ['firebolt', 'gust', 'storm'][Math.floor(r(30) * 3)], 1); put('heart', 1, 1, .18); if (luck(24, .28)) give(c, 'leather_' + Math.floor(r(25) * 3), 1); }
    else if (place === 'village') { put('seeds', 1, 4); put('beetseeds', 1, 3, .5); put('carrot', 1, 3, .5); put('potato', 1, 3, .5); put('onion', 1, 2, .4); put('bread', 1, 2); put('wheat', 1, 5); put('planks', 2, 7); put('wool', 1, 2, .5); put('feather', 1, 3, .5); if (luck(24, .25)) gear(['wood', 'stone'], 20); }
    else { put('nugget', 1, 2, .3); put('torch', 2, 5); put('bar', 1, 2, .35); put(w.t.gen > 4 && r(22) < .5 ? 'copperore' : 'ore', 2, 5, .8); put('bone', 1, 3, .5); if (luck(7, .32)) gear(['stone', 'stone', 'copper'], 20); put('heart', 1, 1, .32); } }
  return c;
}
function breakBlock(w, x, y, z, wasted) {
  const id = w.t.get(x, y, z), b = BLOCKS[id]; if (isMill(id)) broken(w, x, y, z); if (OVENS[b.key]) { const k = ovenKey(w, x, y, z), o = w.save.ovens?.[k]; if (o) { for (const s of o.s) if (s) drop(w, s.id, s.n, x + .5, y + .5, z + .5, undefined, metaOf(s)); delete w.save.ovens[k]; } delete w.t.turned?.[`${x},${y},${z}`]; } if (id === ID.chest) { for (const s of chestAt(w, x, y, z)) if (s) drop(w, s.id, s.n, x + .5, y + .5, z + .5, undefined, metaOf(s)); delete w.save.chests[(w.dim ? 'u' : '') + chestKey(x, y, z)]; }
  w.t.set(x, y, z, 0); if (id === ID.obsidian) { const list = [[x, y, z]]; while (list.length) { const [a, c, d] = list.pop(); for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (w.t.get(a + i, c + j, d + k) === ID.portal) { w.t.set(a + i, c + j, d + k, 0); list.push([a + i, c + j, d + k]); } } } if (!w.creative) deed(w, 'break:' + b.key); if (b.drop === 'door') for (const d of [-1, 1]) if (BLOCKS[w.t.get(x, y + d, z)].drop === 'door') w.t.set(x, y + d, z, 0);
  const ore = { coal: 2, ore: 3, ironore: 5, goldore: 9, blightore: 12, obsidian: 4, copperore: 3, icecoal: 3, iceiron: 6, dustore: 9, log: 1, sprucelog: 1 }[b.key]; if (ore && !wasted) { gainXp(w, ore); if (ore > 1 && Math.random() < sk(w, 'fortune') * .1) drop(w, b.drop, 1, x + .5, y + .4, z + .5); } const at = [x + .5, y + .4, z + .5], grass = /^(herb|tuft|fern)$/.test(b.key); if (!wasted && b.key === 'crop' && Math.random() < .9) drop(w, 'seeds', 1 + (Math.random() < .5), ...at); if (!wasted && b.key === 'beets') drop(w, 'beetseeds', 1 + (Math.random() < .5), ...at); if (!wasted && /^(carrots|potatoes|onions)$/.test(b.key)) drop(w, b.drop, 1 + (Math.random() < .5), ...at);
  if (!wasted && grass) { const q = Math.random(); if (q < .26) drop(w, 'shortgrass', 1, ...at); else if (q < .44) drop(w, 'seeds', 1, ...at); else if (q < .8) drop(w, 'fibre', 1, ...at); emit(w, 'break', { x, y, z, key: b.key }); return; }
  if (id === ID.dustore && !wasted) { drop(w, 'dust', 1 + Math.floor(Math.random() * 4), ...at); wasted = true; } if (id === ID.cauldron) delete w.save.caul[caulKey(w, { x, y, z })]; if (id === ID.gravel && !wasted && Math.random() < .28) { drop(w, 'flint', 1, ...at); wasted = true; } if (id === ID.sprout) { const k = `${x},${y},${z}`, q = w.save.crops[k]; delete w.save.crops[k]; if (!wasted) drop(w, CROPS[q?.k]?.seed || (q?.k in CROPS ? q.k : 'seeds'), 1, ...at); emit(w, 'break', { x, y, z, key: b.key }); return; } if (id === ID.cane && w.t.get(x, y - 1, z) === ID.cane) { let q = y - 1; while (w.t.get(x, q - 1, z) === ID.cane) q--; w.save.crops[`${x},${q},${z}`] = { t: w.save.day * DAY + w.save.clock, k: 'cane' }; }
  if (!wasted && b.drop && (b.drop !== 'fibre' || Math.random() < .7)) drop(w, b.drop, 1, x + .5, y + .4, z + .5); emit(w, 'break', { x, y, z, key: b.key });
  const up = BLOCKS[w.t.get(x, y + 1, z)]; if (up.prop && !up.hang && up.key !== 'portal') breakBlock(w, x, y + 1, z, w.creative);
}
export function usable(w, at) {
  const p = w.player, X = Math.floor(p.x), Y = Math.floor(p.y + .01), Z = Math.floor(p.z); let best = 2.4, out = null;
  if (p.mount) return { horse: p.mount, text: 'Get off' }; if (at?.folk) { const e = w.enemies.find(q => q.id === at.folk); if (e?.kind === 'horse') return flat(e, p) < 3.4 ? { horse: e } : null; if (/wolf|cat/.test(e?.kind)) return flat(e, p) < 3.4 && petText(w, e) ? { pet: e } : null; return e && e.job && flat(e, p) < 3.2 ? { folk: e } : null; } if (at) { const id = w.t.get(at.x, at.y, at.z), text = useText(w, id, at.x, at.y, at.z); return text && Math.hypot(at.x + .5 - p.x, at.y + .5 - p.y - .9, at.z + .5 - p.z) < (id === ID.millrod ? REACHROD : 4) ? { id, x: at.x, y: at.y, z: at.z, text } : null; }
  for (const k of w.save.packs) { const d = flat(k, p); if ((k.dim || 0) === w.dim && k.owner === w.char.id && d < best && near(k, p, 2)) { best = d; out = { pack: k, text: 'Recover your pack' }; } }
  for (const e of w.enemies) if (e.kind === 'villager' && e.state !== 'dead' && e.state !== 'flee' && near(e, p)) { const d = flat(e, p); if (d < best) { best = d; out = { folk: e, text: e.job === 'Barber' ? 'Visit the barber' : `Trade with the ${e.job.toLowerCase()}` }; } }
  for (const e of w.enemies) if (e.kind === 'horse' && e.state !== 'dead' && e.state !== 'flee' && near(e, p)) { const d = flat(e, p) - .3, id = held(w)?.id; if (d < best) { best = d; out = { horse: e, text: ITEMS[id]?.kind === 'horse' ? `Put on the ${ITEMS[id].name.toLowerCase()}` : /^(wheat|bread)$/.test(id) ? 'Feed the horse' : e.tame ? 'Ride' : 'Climb on and tame it' }; } }
  for (const e of w.enemies) if (/wolf|cat/.test(e.kind) && e.state !== 'dead' && near(e, p)) { const d = flat(e, p) + (isPet(e) ? .5 : 0), text = d < best && petText(w, e); if (text) { best = d; out = { pet: e, text }; } }
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let k = -1; k <= 1; k++) { const id = w.t.get(X + a, Y + k, Z + b), u = BLOCKS[id].use && useText(w, id, X + a, Y + k, Z + b); if (!u) continue; const d = Math.hypot(X + a + .5 - p.x, Z + b + .5 - p.z) + (k ? .3 : 0); if (d < best) { best = d; out = { id, x: X + a, y: Y + k, z: Z + b, text: u }; } }
  return out;
}
function interact(w, at) {
  const u = usable(w, at), p = w.player, c = w.char; if (!u) return; const foes = r => w.enemies.some(e => hostile(e) && flat(e, p) < r);
  if (u.pet) return pet(w, u.pet); if (u.horse) return tend(w, u.horse); if (u.folk) return emit(w, 'trade', { id: u.folk.id });
  if (u.pack) { for (const s of u.pack.items) { const n = give(c.bag, s.id, s.n, metaOf(s)); if (n) drop(w, s.id, n, p.x, p.y + .5, p.z, undefined, metaOf(s)); } c.coins += u.pack.coins; w.save.packs.splice(w.save.packs.indexOf(u.pack), 1); return emit(w, 'pickup', { text: 'Pack recovered' }); }
  if (isMill(u.id) && useMill(w, u)) return; if (u.id === ID.board) return emit(w, 'open', { panel: 'board', seed: Math.abs(u.x * 31 + u.z) }); if (u.id === ID.shrine) { if (c.prayed === w.save.day) return emit(w, 'deny', { text: 'The shrine is silent until tomorrow' }); c.prayed = w.save.day; deed(w, 'pray'); const k = Object.keys(BUFFS)[Math.floor(Math.random() * 3)]; c.buffs[k] = 300; gainXp(w, 10); return emit(w, 'blessed', { k, shrine: true }); }
  if (u.id === ID.workbench) return emit(w, 'open', { panel: 'table' }); if (/^(furnace|blastfurnace|ironblast|smoker|ironsmoker|anvil|cauldron)$/.test(BLOCKS[u.id].key)) return emit(w, 'open', { panel: BLOCKS[u.id].key, at: { x: u.x, y: u.y, z: u.z } }); if (u.id === ID.runestone) { const k = `${u.x},${u.z}`, seen = (w.save.runes ||= {}), fresh1 = !seen[k], i = Math.floor(w.t.h(u.x, u.z, 163) * RUNES.length); seen[k] = 1; if (fresh1) { gainXp(w, 15 + c.level * 4); deed(w, 'rune'); } return emit(w, 'rune', { text: RUNES[i], fresh: fresh1 }); } if (u.id === ID.altar) { emit(w, 'gatehum'); return emit(w, 'note', { text: 'It is cold, and very old. Something underneath is not ready to wake' }); }
  if (u.id === ID.chest) return emit(w, 'chest', { x: u.x, y: u.y, z: u.z });
  if (u.id === ID.door || u.id === ID.dooropen) { const to = u.id === ID.door ? ID.dooropen : ID.door; if (to === ID.door && [p, ...w.enemies].some(o => o.state !== 'dead' && Math.abs(o.x - u.x - .5) < .5 + o.r && Math.abs(o.z - u.z - .5) < .5 + o.r)) return emit(w, 'deny', { text: 'Something is in the way' }); for (const d of [-1, 0, 1]) if (w.t.get(u.x, u.y + d, u.z) === u.id) w.t.set(u.x, u.y + d, u.z, to); return emit(w, 'door'); }
  if (foes(11)) return emit(w, 'deny', { text: 'Enemies are near' });
  if (u.id === ID.bed && w.dim) return emit(w, 'deny', { text: 'You cannot sleep in this cold' }); c.hp = c.maxHp; p.st = p.maxSt;
  if (u.id === ID.bed) { p.spawn = { x: u.x + .5, y: u.y, z: u.z + .5 }; if (isNight(w.save)) { w.save.clock = 0; w.save.day++; deed(w, 'sleep'); morning(w, false); w.enemies = w.enemies.filter(e => KINDS[e.kind].passive); return emit(w, 'slept', { day: w.save.day }); } return emit(w, 'rest', { text: 'You will wake here' }); }
  emit(w, 'rest', { text: 'Rested. Your health is restored' }); if (c.bag.some(s => s && (ITEMS['cooked_' + s.id] || s.id === 'petals'))) emit(w, 'open', { panel: 'campfire' });
}
/* ---- ovens ---- Three places: what goes in, what burns, what comes out. They work on their own, one thing after another */
const ovenKey = (w, x, y, z) => (w.dim ? 'u' : '') + chestKey(x, y, z);
export const ovenAt = (w, q) => MACH[BLOCKS[w.t.get(q.x, q.y, q.z)].key] ? millOven(w, q) : (w.save.ovens ||= {})[ovenKey(w, q.x, q.y, q.z)] ||= { at: BLOCKS[w.t.get(q.x, q.y, q.z)].key, s: [null, null, null], burn: 0, full: 1, cook: 0 };
export const ovenTime = at => OVENS[at].cost * 2; // seconds for one batch
export function stepOvens(w, dt) {
  for (const k in w.save.ovens || {}) { const o = w.save.ovens[k], [inn, , out] = o.s, r = inn && ovenRecipe(o.at, inn.id), room = () => !o.s[2] || o.s[2].id === r.out && o.s[2].n + r.n <= stackOf(r.out), can = r && inn.n >= r.need[inn.id] && room(); if (o.burn > 0) o.burn = Math.max(0, o.burn - dt);
    if (can && o.burn <= 0) { const f = o.s[1]; if (f && FUEL[f.id]) { o.burn = o.full = FUEL[f.id] * 2; if (!--f.n) o.s[1] = null; } else if (f && ITEMS[f.id].holds === 'lava') { o.burn = o.full = LAVA_HEAT * 2; const d = (f.d ?? usesOf(f)) - 1; o.s[1] = d > 0 ? { ...f, id: ITEMS[f.id].empty, n: 1, d } : null; } }
    if (can && o.burn > 0) { o.cook += dt * ((k[0] === 'u') === !!w.dim && w.t.mill ? heated(w, ...k.replace('u', '').split(',').map(Number)) : 1); if (o.cook >= ovenTime(o.at)) { o.cook = 0; for (let i = 0; i < OVENS[o.at].batch && inn.n >= r.need[inn.id] && room(); i++) { inn.n -= r.need[inn.id]; if (o.s[2]) o.s[2].n += r.n; else o.s[2] = { id: r.out, n: r.n }; } if (inn.n <= 0) o.s[0] = null; } } else o.cook = Math.max(0, o.cook - dt * 2);
    if (!o.burn && !o.cook && !o.s.some(Boolean)) delete w.save.ovens[k]; }
}
// Heat is kept between smelts. Coal, charcoal and logs burn first, a bucket of lava only when nothing else is left
const lavaOf = w => w.char.bag.findIndex(s => ITEMS[s?.id]?.holds === 'lava');
export function heatOf(w, less = {}) { let n = w.char.heat || 0; for (const k in FUEL) n += Math.max(0, count(w.char.bag, k) - (less[k] || 0)) * FUEL[k]; return n + (lavaOf(w) >= 0 ? LAVA_HEAT : 0); }
export const smeltCost = (r, at) => at === 'campfire' || at === 'cauldron' ? 0 : OVENS[at]?.cost ?? 1;
export function canSmelt(w, r, at, spot) { for (const [k, n] of Object.entries(r.need)) if (k === 'water' ? !w.creative && (!spot || waterIn(w, spot) < n) : count(w.char.bag, k) < n) return false; return heatOf(w, r.need) >= smeltCost(r, at); }
export function smelt(w, r, at, spot) {
  let made = 0; const c = w.char; for (let i = 0; i < (OVENS[at]?.batch || 1) && canSmelt(w, r, at, spot); i++) { for (const k in r.need) if (k === 'water') { if (!w.creative) w.save.caul[caulKey(w, spot)] = waterIn(w, spot) - r.need[k]; } else take(c.bag, k, r.need[k]);
    let need = i ? 0 : smeltCost(r, at); while ((c.heat || 0) < need) { const k = Object.keys(FUEL).find(k => count(c.bag, k)); if (k) { take(c.bag, k, 1); c.heat = (c.heat || 0) + FUEL[k]; } else { const j = lavaOf(w), s = c.bag[j]; if (!s) break; c.heat = (c.heat || 0) + LAVA_HEAT; const d = (s.d ?? usesOf(s)) - 1; c.bag[j] = d > 0 ? { ...s, id: ITEMS[s.id].empty, n: 1, d } : null; } } c.heat -= need; gain(w, r.out, r.n); made++; }
  if (made) { emit(w, 'craft', { id: r.out }); if (at === 'cauldron') deed(w, 'brew'); } return made > 0;
}
/* ---- the anvil ---- */
export function forge(w, s, mend) { // mend: one ingot for a full repair. Otherwise one step stronger
  if (!canForge(s)) return 'It cannot be worked here'; const c = w.char, q = forgeCost(s), n = mend ? 1 : q.n; if (!mend && (s.up || 0) >= MAXUP) return 'It is as strong as it can be'; if (mend && (s.d ?? usesOf(s)) >= usesOf(s)) return 'It is not worn'; if (!w.creative) { if (count(c.bag, q.mat) < n) return `Needs ${n} ${ITEMS[q.mat].name}`; if (!mend && c.coins < q.klips) return `Needs ${klips(q.klips)}`; take(c.bag, q.mat, n); if (!mend) c.coins -= q.klips; }
  if (!mend) { s.up = (s.up || 0) + 1; deed(w, 'forge'); if (s.up === MAXUP) deed(w, 'forgemax'); } delete s.d; emit(w, 'forged', { id: s.id, tier: ITEMS[s.id].tier }); return '';
}
/* ---- maps for sale ---- */
export const CHARTS = [['village', 30, 0, 'A village'], ['outpost', 30, 0, 'An enemy outpost'], ['cave', 40, 0, 'A great cavern'], ['temple', 50, 0, 'An old temple'], ['keep', 65, 1, 'A frozen keep, in the Underworld'], ['shrine', 80, 1, 'The Shrine of the Unborn, in the Underworld']];
export function chartFor(w, kind, dim) { const t = w.land(dim), p = w.player, off = s => s && s.kind === kind && !(w.save.sites[s.key]?.found) && !w.save.marks.some(m => m.key === s.key && m.dim === dim); if (kind === 'shrine') { const s = shrineOf(t, p.x, p.z); return off(s) ? s : null; } for (const r of [1, 3, 6, 10]) { const l = (kind === 'cave' ? r > 3 ? [] : [[0, 0], [170, 0], [-170, 0], [0, 170], [0, -170]].flatMap(([a, b]) => t.cavesNear(p.x + a * r, p.z + b * r)) : t.sitesNear(p.x, p.z, r)).filter(off).sort((a, b) => flat(a, p) - flat(b, p)); if (l[0]) return l[0]; } return null; }
export function buyChart(w, i) { const [kind, gold, dim] = CHARTS[i], n = gold * 10000; if (!w.creative && w.char.coins < n) return 'You cannot afford that'; const s = chartFor(w, kind, dim); if (!s) return 'I have none of those left to sell'; if (!w.creative) w.char.coins -= n; w.save.marks.push({ key: s.key, kind, name: s.name || 'Great cavern', x: s.x, z: s.z, dim }); deed(w, 'chart'); emit(w, 'coin'); return ''; }
export function gain(w, id, n, d) { const left = give(w.char.bag, id, n, d), p = w.player; if (left) drop(w, id, left, p.x, p.y + 1, p.z, undefined, d); }
/* ---- villagers buy and sell for coins: [give, how many, get, how many] ---- */
export const OFFERS = {
  Farmer: [['coin', 300, 'bread', 3], ['coin', 420, 'wool', 3], ['coin', 180, 'feather', 2], ['coin', 240, 'carrot', 3], ['coin', 240, 'potato', 3], ['coin', 240, 'onion', 3], ['coin', 180, 'beetseeds', 3], ['coin', 360, 'cane', 3], ['coin', 200, 'flour', 3], ['coin', 200, 'bonemeal', 4], ['wheat', 8, 'coin', 360], ['flour', 6, 'coin', 330], ['leather', 3, 'coin', 360], ['fish', 2, 'coin', 420]],
  Smith: [['coin', 720, 'stone_sword', 1], ['coin', 2040, 'rust_sword', 1], ['coin', 2280, 'rust_pick', 1], ['coin', 1560, 'leather_1', 1], ['coin', 360, 'arrow', 8], ['coin', 540, 'flint', 1], ['coin', 150, 'cog', 2], ['copperore', 5, 'coin', 260], ['coin', 400, 'wood_bucket', 1], ['coin', 1200, 'rust_bucket', 1], ['coin', 900, 'copperbar', 3], ['coin', 1800, 'bow', 1], ['ore', 5, 'coin', 420], ['bar', 1, 'coin', 360]],
  Trader: [['coin', 20000, 'saddle', 1], ['coin', 20000, 'horse_leather', 1], ['coin', 60000, 'horse_iron', 1], ['coin', 70000, 'stamember', 1], ['coin', 70000, 'heart', 1], ['coin', 20000, 'cape_forest', 1], ['coin', 30000, 'cape_crimson', 1], ['coin', 30000, 'cape_night', 1], ['coin', 50000, 'cape_royal', 1], ['coin', 40000, 'shield_iron', 1], ['coin', 50000, 'iron_claymore', 1], ['coin', 50000, 'crossbow', 1], ['coin', 70000, 'ironplate_1', 1]],
  Healer: [['coin', 840, 'tonic_might', 1], ['coin', 840, 'tonic_haste', 1], ['coin', 480, 'cooked_beef', 2], ['coin', 6600, 'heart', 1], ['coin', 700, 'paper', 3], ['coin', 9000, 'scroll_firebolt', 1], ['coin', 12000, 'scroll_mend', 1], ['bone', 4, 'coin', 360], ['mutton', 3, 'coin', 360], ['beef', 3, 'coin', 360]],
};
const stock = (w, id) => id === 'coin' ? w.char.coins : count(w.char.bag, id);
export const canTrade = (w, o) => stock(w, o[0]) >= o[1];
export function trade(w, o) { if (!canTrade(w, o)) return false; if (o[0] === 'coin') w.char.coins -= o[1]; else take(w.char.bag, o[0], o[1]); if (o[2] === 'coin') w.char.coins += o[3]; else gain(w, o[2], o[3]); emit(w, 'coin'); return true; }

/* ---- places: found names, guards and villagers ---- */
export const POSTS = { outpost: ['archer', 'ashling', 'husk', 'ashling'], temple: ['cairn', 'cairn', 'archer'], keep: ['frozen', 'wisp', 'frozen', 'rime', 'slime'], village: ['Farmer', 'Smith', 'Healer', 'Trader', 'Barber', 'Farmer', 'Cartographer'] };
function places(w, p, dt) {
  if ((w.placeCheck = (w.placeCheck || 0) - dt) > 0) return; w.placeCheck = .5; explore(w, p);
  for (const h of w.dim ? [] : w.save.horses) if (!w.enemies.some(e => e.rec === h) && Math.hypot(h.x - p.x, h.z - p.z) < (w.view || 24) + 16) { const e = summon(w, 'horse', h.x, h.z); Object.assign(e, { y: h.y, rec: h, tame: true, coat: h.coat, state: 'graze', home: { x: h.x, z: h.z } }); }
  for (const s of [...w.t.sitesNear(p.x, p.z, 1), ...w.t.cavesNear(p.x, p.z)]) {
    const d = Math.max(Math.abs(s.x - p.x), Math.abs(s.z - p.z)), list = POSTS[s.kind], rec = w.save.sites[s.key]; if (d < s.R + 3 && !rec?.found) { (w.save.sites[s.key] ||= {}).found = true; emit(w, 'found', { name: s.name, kind: s.kind }); } if (d < s.R + 3 && !w.char.did['found:' + s.kind]) deed(w, 'found:' + s.kind);
    if (!list || d > s.R + (w.view || 24) + 6 || w.enemies.some(e => e.site === s.key)) continue; const q = w.save.sites[s.key] ||= {}; q.left ??= list.length; q.left = Math.min(q.left, list.length); if (s.kind !== 'village' && !q.left && w.save.day - (q.cleared ?? -9) >= 3 && d > s.R + 8) q.left = list.length; if (s.kind === 'village' && !q.seven) { q.left = q.left > 0 ? Math.min(7, q.left + (q.six ? 1 : 3)) : 0; q.six = q.seven = true; }
    for (let i = 0; i < q.left; i++) { const folk = s.kind === 'village', a = i / list.length * 6.28 + .5, r = s.kind === 'temple' ? 0 : folk ? 4 : 4.5, turn = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]][s.rot], la = s.kind === 'temple' ? [-3.5, 3.5, 0][i] : Math.sin(a) * r, lb = s.kind === 'temple' ? [-2, -2, 1.6][i] : Math.cos(a) * r, e = summon(w, folk ? 'villager' : list[i], s.x + .5 + la * turn[0] + lb * turn[1], s.z + .5 + la * turn[2] + lb * turn[3]);
      e.y = s.y + w.t.base + 1; let n = 0; while (blocked(w, e, e.x, e.y, e.z) && n++ < 6) e.y++; e.site = s.key; e.home = { x: e.x, z: e.z }; e.state = folk ? 'graze' : 'chase'; if (folk) { e.job = list[i]; e.wait = 0; } if (s.kind === 'outpost') e.hp = e.maxHp = Math.round(e.hp * .7); if (!folk) wizard(w, e, .16); } // a level 10 traveller should manage
  }
}
function explore(w, p) { const m = w.dim ? w.save.map2 ||= {} : w.save.map ||= {}, X = Math.floor(p.x / 16), Z = Math.floor(p.z / 16); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.abs(a) + Math.abs(b) < 4) m[(X + a) + ',' + (Z + b)] = 1; }
/* ---- booby traps and arrows ---- */
function shot(w, x, y, z, dx, dz, dmg, name, kind) { (w.shots ||= []).push({ x, y, z, dx, dz, dmg, name, kind, t: 0 }); emit(w, 'shoot', { x, z }); }
function traps(w, p, dt) {
  const X = Math.floor(p.x), Y = Math.floor(p.y + .01), Z = Math.floor(p.z), on = w.t.get(X, Y, Z); w.sprung ||= new Map(); w.loose ||= new Map(); w.set ||= [];
  for (const [k, t] of w.sprung) if (t < w.time) w.sprung.delete(k);
  if (p.state !== 'dead' && on === ID.plate && !w.sprung.has(X + ',' + Z)) { w.sprung.set(X + ',' + Z, w.time + 1.6); emit(w, 'click', { x: X, z: Z });
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 1; i < 8; i++) { const lane = [0, 1].find(k => w.t.get(X + a * i, Y + k, Z + b * i) === ID.darter); if (lane !== undefined) { w.set.push({ t: .3, x: X + a * i + .5 - a * .7, y: Y + lane + .45, z: Z + b * i + .5 - b * .7, dx: -a, dz: -b }); break; } if (w.t.solid(X + a * i, Y, Z + b * i)) break; } }
  for (const s of w.set) if ((s.t -= dt) <= 0) shot(w, s.x, s.y, s.z, s.dx, s.dz, 18, 'dart', 'trap'); w.set = w.set.filter(s => s.t > 0);
  if (on === ID.spikes && p.state !== 'dead' && p.state !== 'dodge') hurt(w, p, { x: p.x + .01, z: p.z, kind: 'trap' }, { dmg: 16, name: 'spikes' });
  if (p.ground && w.t.get(X, Y - 1, Z) === ID.crumble) { const k = X + ',' + (Y - 1) + ',' + Z; if (!w.loose.has(k)) { w.loose.set(k, { t: .55, x: X, y: Y - 1, z: Z }); emit(w, 'creak', { x: X, z: Z }); } }
  for (const [k, c] of w.loose) if ((c.t -= dt) <= 0) { w.loose.delete(k); if (w.t.get(c.x, c.y, c.z) === ID.crumble) { w.t.set(c.x, c.y, c.z, 0); emit(w, 'break', { x: c.x, y: c.y, z: c.z, key: 'crumble' }); } }
  for (const s of w.shots ||= []) for (let i = 0; i < 3 && !s.gone; i++) { const v = (s.v || 15) * dt / 3; s.x += s.dx * v; s.z += s.dz * v; s.y += (s.vy || 0) * dt / 3; s.t += dt / 3; if (s.mine) { const e = w.enemies.find(e => e.state !== 'dead' && e.state !== 'rise' && !mine(w, e) && Math.hypot(s.x - e.x, s.z - e.z) < e.r + .28 && s.y > e.y - .1 && s.y < e.y + e.h + .25); if (e) { s.gone = true; const fit = KINDS[e.kind].weak?.[s.cls] ?? 1; const was = e.hp; wound(w, e, s.dx, s.dz, s.strong ? 5 : 2.5, Math.max(1, Math.round(s.dmg * fit)), fit, s.strong, s.cls, 'iron'); if (was > 0 && e.hp <= 0) deed(w, 'arrowkill'); if (Math.random() < .35) drop(w, 'arrow', 1, e.x, e.y + .6, e.z); continue; } } if (s.t > 1.4 || w.t.solid(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z))) { s.gone = true; emit(w, 'stick', { x: s.x, y: s.y, z: s.z }); if (s.mine && s.t < 1.4 && Math.random() < .65) drop(w, 'arrow', 1, s.x - s.dx * .4, s.y, s.z - s.dz * .4); } else if (!s.mine && Math.hypot(s.x - p.x, s.z - p.z) < .5 && s.y > p.y && s.y < p.y + 1.9 && p.state !== 'dead') { if (p.inv <= 0) s.gone = true; hurt(w, p, { x: s.x - s.dx, z: s.z - s.dz, kind: s.kind }, { dmg: s.dmg, name: s.name }); } }
  w.shots = w.shots.filter(s => !s.gone);
}

/* ---- things on the ground ---- */
export function drop(w, id, n, x, y, z, a, wearLeft) { if (!n) return; const s = a === undefined ? 1.2 : 4; a ??= Math.random() * 6.28; w.drops.push({ id, n, d: wearLeft, x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: 3, t: s > 2 ? -1 : 0 }); if (w.drops.length > 160) w.drops.shift(); }
function drops(w, p, dt) {
  for (const d of w.drops) { d.t += dt; const dx = p.x - d.x, dy = p.y + .7 - d.y, dz = p.z - d.z, r = Math.hypot(dx, dy, dz);
    if (d.t > .35 && r < 2.8 && p.state !== 'dead') { d.x += dx / r * 9 * dt; d.y += dy / r * 9 * dt; d.z += dz / r * 9 * dt; if (r < .6) { if (d.id === 'coin') { w.char.coins += d.n; emit(w, 'purse', { n: d.n }); d.n = 0; } else { const l = give(w.char.bag, d.id, d.n, d.d); if (l < d.n) emit(w, 'pickup', { id: d.id, n: d.n - l }); d.n = l; if (l) d.t = -2; } if (!d.n) { d.gone = true; if (d.id === 'coin') emit(w, 'coin'); } } continue; }
    if (w.t.fluid(d.x, d.y + .25, d.z) === 'water') { d.vy += (1.3 - d.vy) * Math.min(1, dt * 5); d.vx *= .96; d.vz *= .96; } else d.vy -= 18 * dt; const nx = d.x + d.vx * dt, nz = d.z + d.vz * dt; if (!w.t.solid(Math.floor(nx), Math.floor(d.y), Math.floor(d.z))) d.x = nx; if (!w.t.solid(Math.floor(d.x), Math.floor(d.y), Math.floor(nz))) d.z = nz; const ny = d.y + d.vy * dt; if (w.t.solid(Math.floor(d.x), Math.floor(ny - .15), Math.floor(d.z))) { d.vy = 0; d.vx *= .8; d.vz *= .8; } else d.y = ny; }
  w.drops = w.drops.filter(d => !d.gone && d.t < 240);
}

/* ---- enemies ---- */
export const isUnder = w => { const p = w.player; return w.t.gen > 2 && !w.dim && w.t.height(Math.floor(p.x), Math.floor(p.z)) - p.y > 5; };
function footing(w, x, z, y) { x = Math.floor(x); z = Math.floor(z); for (const k of [0, -1, 1, -2, 2, -3, 3, -4]) if (w.t.solid(x, Math.floor(y) + k - 1, z) && !w.t.solid(x, Math.floor(y) + k, z) && !w.t.solid(x, Math.floor(y) + k + 1, z) && !w.t.solid(x, Math.floor(y) + k + 2, z)) return Math.floor(y) + k; return null; }
function lit(w, x, z, y) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of w.t.chunk((Math.floor(x) >> 4) + a, (Math.floor(z) >> 4) + b).props) if (BLOCKS[q.id].light && q.id !== ID.crystal && q.id !== ID.portal && Math.abs(q.y - y) < 7 && Math.hypot(q.x + .5 - x, q.z + .5 - z) < 8) return true; return false; }
export function summon(w, kind, x, z) { const K = KINDS[kind], hp = Math.round(K.hp * (K.passive ? 1 : w.level.hp)); const e = { id: w.ids++, kind, x, z, y: groundAt(w, x, z), vy: 0, r: K.r, h: K.h, a: 0, hp, maxHp: hp, state: 'rise', t: 0, cool: .5 + Math.random(), blind: 0, tx: 0, tz: 0, kx: 0, kz: 0, move: 0, strafe: Math.random() < .5 ? 1 : -1, slide: 0 }; w.enemies.push(e); return e; }
export function wizard(w, e, chance) { if (!canWiz(e.kind) || Math.random() > chance) return; e.wiz = true; e.hp = e.maxHp = Math.round(e.hp * 1.3); e.wc = 1.5 + Math.random() * 2; }
function herd(w, a, b, want) { // a few animals of one kind on open turf
  const p = w.player, q = Math.random() * 6.28, d = a + Math.random() * (b - a), x = p.x + Math.sin(q) * d, z = p.z + Math.cos(q) * d, wild = w.t.biome(Math.floor(x), Math.floor(z)), odd = Math.random(), kind = want || (wild !== 'plains' && odd < (wild === 'plains' ? 0 : .3) ? 'wolf' : odd > .86 && wild !== 'ash' ? 'cat' : Math.random() < .16 ? 'horse' : ['cow', 'sheep', 'chicken'][Math.floor(Math.random() * 3)]); let made = 0;
  for (let i = 0; i < (kind === 'cat' ? 1 : 2 + (Math.random() < .5)); i++) { const X = x + (i % 2) * 1.6 + Math.random(), Z = z + (i >> 1) * 1.6 + Math.random(); if (!w.t.inside(Math.floor(X), Math.floor(Z))) continue; const y = groundAt(w, X, Z); if (!WILD.has(w.t.get(Math.floor(X), y - 1, Math.floor(Z))) || blocked(w, { r: .45, h: 1.5 }, X, y, Z)) continue; const e = summon(w, kind, X, Z); if (/horse|wolf|cat/.test(kind)) { e.coat = Math.floor(Math.random() * 5); e.temper = 0; } e.state = 'graze'; e.a = Math.random() * 6.28; e.cool = Math.random() * 5; made++; } return made;
}
function stepAnimal(w, e, p, dt) {
  const K = KINDS[e.kind]; e.t += dt; if (e.rider) return 0; if (e.rec) { Object.assign(e.rec, { x: e.x, y: e.y, z: e.z }); e.hp = Math.min(e.maxHp, e.hp + dt * 1.5); } e.move = 0; fall(w, e, dt); if (e.kx || e.kz) { move(w, e, e.kx * dt, e.kz * dt); const f = Math.exp(-9 * dt); e.kx *= f; e.kz *= f; if (Math.abs(e.kx) + Math.abs(e.kz) < .05) e.kx = e.kz = 0; } if (e.state === 'dead') return 0;
  if ((e.cool -= dt) <= 0) { e.cool = 7 + Math.random() * 12; if (flat(e, p) < 15) emit(w, 'animal', { kind: e.kind, x: e.x, z: e.z }); }
  if (e.state === 'graze') { if (e.t > (e.wait ||= 2 + Math.random() * 5)) { e.state = 'walk'; e.t = 0; e.wait = 1 + Math.random() * 3; e.a += (Math.random() - .5) * 3; if (e.home && Math.hypot(e.home.x - e.x, e.home.z - e.z) > 8) e.a = Math.atan2(e.home.x - e.x, e.home.z - e.z); } if (e.job && flat(e, p) < 3.5) e.a += angDiff(Math.atan2(p.x - e.x, p.z - e.z), e.a) * Math.min(1, dt * 6); return 0; }
  const s = e.state === 'flee' ? K.speed * 3.4 : K.speed; if (e.state === 'flee' && Math.random() < dt * 2) e.a += (Math.random() - .5) * 1.4;
  const drop1 = groundAt(w, e.x + Math.sin(e.a) * .9, e.z + Math.cos(e.a) * .9, e.y + 1.2) < e.y - 2, got = drop1 ? 0 : move(w, e, Math.sin(e.a) * s * dt, Math.cos(e.a) * s * dt); e.move = s; if (got < s * dt * .5) e.a += 1.2 + Math.random(); if (e.t > (e.state === 'flee' ? 4 : e.wait)) { e.state = 'graze'; e.t = 0; e.wait = 0; } return 0;
}
function rocks(w, p, dt) { // rocks thrown by Cairns
  for (const r of w.rocks ||= []) { r.t += dt; const k = Math.min(1, r.t / HURL.time); r.x = r.fx + (r.tx - r.fx) * k; r.z = r.fz + (r.tz - r.fz) * k; r.y = r.fy + (r.ty - r.fy) * k + Math.sin(k * 3.14) * 2; if (k >= 1) { r.gone = true; emit(w, 'slam', { x: r.tx, y: r.ty, z: r.tz, small: true }); const e = { x: r.fx, z: r.fz, kind: r.kind || 'cairn' }; if (Math.hypot(r.tx - p.x, r.tz - p.z) < HURL.r + .15 && Math.abs(r.ty - p.y) < 1.7) hurt(w, p, e, HURL); } } w.rocks = w.rocks.filter(r => !r.gone);
}
function spawns(w, p, dt) {
  if ((w.herdT -= dt) <= 0) { w.herdT = 14; if (!w.dim && !isNight(w.save) && !isUnder(w) && w.enemies.filter(e => KINDS[e.kind].passive && !KINDS[e.kind].swims && !e.site && !isPet(e)).length < (w.t.biome(Math.floor(p.x), Math.floor(p.z)) === 'plains' ? 10 : 6)) herd(w, (w.view || 24) + 3, (w.view || 24) + 14); }
  if (w.creative) return; if (w.calm > 0) { w.calm -= dt; return; } const before = w.enemies.length; brood(w, p, dt); for (const e of w.enemies.slice(before)) wizard(w, e, .12);
}
function brood(w, p, dt) {
  if (w.dim) return coldSpawns(w, p, dt); if ((w.spawnT -= dt) > 0 || p.state === 'dead') return; const under = isUnder(w), night = isNight(w.save) || under, alive = w.enemies.filter(e => hostile(e) && !e.site).length, wild = w.t.biome(Math.floor(p.x), Math.floor(p.z)); if (w.t.sitesNear(p.x, p.z, 0).some(s => s.kind === 'village' && Math.max(Math.abs(s.x - p.x), Math.abs(s.z - p.z)) < s.R + 4)) return;
  const red = night && !under && bloodMoon(w.save.day, w.moon); w.spawnT = red ? 2.2 : under ? 7 : night ? 4.5 : wild === 'ash' ? 14 : wild === 'plains' ? 40 : 24; if (alive >= (red ? 9 : under ? 4 : night ? 6 : 2)) return;
  for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, d = (under ? 15 : (w.view || 24) + 2) + Math.random() * 7, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!w.t.inside(Math.floor(x), Math.floor(z)) || lit(w, x, z, p.y)) continue; const y = under ? footing(w, x, z, p.y) : groundAt(w, x, z); if (y === null || Math.abs(y - p.y) > (under ? 4 : 7) || w.t.fluid(x, y - .5, z) || w.t.fluid(x, y, z) || blocked(w, { r: .4, h: 2.2 }, x, y, z)) continue;
    const q = Math.random(), had = w.enemies.length; if (night && !under && q > .34) { if (q < .72) for (let k = 0; k < 2 + (red ? 1 : 0); k++) summon(w, 'zombie', x + k * .8, z); else summon(w, 'skeleton', x, z); return; } if (q < (under ? .3 : night ? .16 : .3)) summon(w, 'cairn', x, z); else if (q < (night ? .5 : .48)) summon(w, 'husk', x, z); else if (night && q < .66) summon(w, 'archer', x, z); else for (let k = 0; k < (night ? 2 : 1); k++) summon(w, 'ashling', x + k * (under ? .1 : .9), z); if (under) for (const e of w.enemies.slice(had)) e.y = y; return; }
}
function coldSpawns(w, p, dt) {
  if ((w.spawnT -= dt) > 0 || p.state === 'dead') return; w.spawnT = 5.5; if (w.enemies.filter(e => hostile(e) && !e.site).length >= 5) return;
  for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, d = (w.view || 24) + 2 + Math.random() * 7, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!w.t.inside(Math.floor(x), Math.floor(z)) || lit(w, x, z, p.y)) continue; const y = groundAt(w, x, z); if (Math.abs(y - p.y) > 8 || w.t.fluid(x, y, z) || blocked(w, { r: .45, h: 2.3 }, x, y, z)) continue; const q = Math.random(); if (q < .42) for (let k = 0; k < 2; k++) summon(w, 'frozen', x + k * .8, z); else summon(w, q < .68 ? 'slime' : q < .9 ? 'wisp' : 'rime', x, z); return; }
}
function stepWisp(w, e, p, dt, busy) { // drifts just off the ground, keeps its distance and throws icicles
  const K = KINDS.wisp; e.t += dt; e.cool -= dt; e.move = 0; if (e.state === 'dead') { e.y = Math.max(groundAt(w, e.x, e.z, e.y + .5), e.y - 5 * dt); return 0; } if (e.state === 'rise') { if (e.t > .8) { e.state = 'chase'; e.t = 0; } return 0; }
  const to = Math.atan2(p.x - e.x, p.z - e.z), d = flat(e, p), want = Math.max(groundAt(w, e.x, e.z, e.y + 1), p.y - 1) + 1.15 + Math.sin(w.time * 2.2 + e.id) * .2; const ny = e.y + clamp(want - e.y, -3 * dt, 3 * dt); if (!blocked(w, e, e.x, ny, e.z)) e.y = ny; if (e.kx || e.kz) { move(w, e, e.kx * dt, e.kz * dt); const f = Math.exp(-6 * dt); e.kx *= f; e.kz *= f; } e.a += angDiff(to, e.a) * Math.min(1, dt * 7);
  if (e.state === 'stagger') { if (e.t > .5) { e.state = 'chase'; e.t = 0; } } else if (e.state === 'shoot') { if (e.t >= SHOOT.wind) { for (const o of [-.16, 0, .16]) shot(w, e.x + Math.sin(e.a) * .5, e.y + .3, e.z + Math.cos(e.a) * .5, Math.sin(e.a + o), Math.cos(e.a + o), 15, 'icicles', 'wisp'); e.state = 'chase'; e.t = 0; e.cool = 2.2 + Math.random() * 1.2; } }
  else if (p.state !== 'dead') { const keep = e.cool > 0 ? 6 : 5, s = K.speed * dt, f = d > keep + .6 ? 1 : d < keep - 1.6 ? -.45 : 0; move(w, e, Math.sin(to) * s * f + Math.cos(to) * e.strafe * s * .4, Math.cos(to) * s * f - Math.sin(to) * e.strafe * s * .4); e.move = 2; if (e.cool <= 0 && d < 10 && busy < 2) { e.state = 'shoot'; e.t = 0; emit(w, 'warn', { kind: 'shoot', foe: 'wisp' }); return 1; } } return 0;
}
function stepEnemy(w, e, p, dt, busy) {
  const K = KINDS[e.kind], ash = /ashling|slime/.test(e.kind), zed = /zombie|frozen/.test(e.kind), rock = KINDS[e.kind].body === 'stone', bow = /archer|skeleton/.test(e.kind); e.t += dt; if (e.wet && e.wet !== 'water' && !K.cold && e.state !== 'dead') { e.hp -= 24 * dt; if (e.hp <= 0) { e.state = 'dead'; e.t = 0; emit(w, 'burnt', { x: e.x, y: e.y, z: e.z }); } } if (K.night && !e.egg && !isNight(w.save) && e.state !== 'dead' && !isUnder(w)) { e.burn = true; e.hp -= 16 * dt; if (e.hp <= 0) { e.state = 'dead'; e.t = 0; emit(w, 'burnt', { x: e.x, y: e.y, z: e.z }); } } e.blind = Math.max(0, e.blind - dt); e.cool -= dt; e.move = 0; if (e.state !== 'rise' && !(e.dash && ash)) fall(w, e, dt);
  if (e.kx || e.kz) { move(w, e, e.kx * dt, e.kz * dt); const f = Math.exp(-9 * dt); e.kx *= f; e.kz *= f; if (Math.abs(e.kx) + Math.abs(e.kz) < .05) e.kx = e.kz = 0; }
  if (e.state === 'dead') return 0; if (e.state === 'rise') { if (e.t > 1.1) { e.state = 'chase'; e.t = 0; } return 0; }
  if (e.blind <= 0) { e.tx = p.x; e.tz = p.z; } const to = Math.atan2(e.tx - e.x, e.tz - e.z), d = Math.hypot(e.tx - e.x, e.tz - e.z), turn = r => { e.a += angDiff(to, e.a) * Math.min(1, dt * r); }, go = (s, wait) => { e.state = s; e.t = 0; if (wait !== undefined) e.cool = wait; };
  if (e.state === 'stagger') { if (e.t > (ash ? .4 : .55)) go('chase', .35); }
  else if (e.state === 'rest') { if (e.t > e.rest) go('chase', .25 + Math.random() * .6); }
  else if (e.state === 'chase') {
    if (p.state === 'dead') return 0; if (e.home && (flat(e, p) > 14 || Math.hypot(e.home.x - p.x, e.home.z - p.z) > 19)) { const hd = Math.hypot(e.home.x - e.x, e.home.z - e.z); if (hd > 1.5) { const q = Math.atan2(e.home.x - e.x, e.home.z - e.z); e.a = q; move(w, e, Math.sin(q) * K.speed * dt, Math.cos(q) * K.speed * dt); e.move = K.speed; } return 0; } turn(8); if (e.blind > 0 && d < .8) { e.tx = e.x + (Math.random() - .5) * 7; e.tz = e.z + (Math.random() - .5) * 7; }
    if (e.wiz && (e.wc -= dt) <= 0 && d < 11 && d > 1.6 && busy < 3 && near(e, p, 4) && e.blind <= 0) { e.state = 'cast'; e.t = 0; emit(w, 'incant', { x: e.x, y: e.y, z: e.z }); return 1; } const ready = e.cool <= 0 && busy < 2 && near(e, p, 2.2), start = (s, k) => { e.state = s; e.t = 0; e.fired = false; e.dash = false; emit(w, 'warn', { kind: s, foe: e.kind }); return 1; };
    if (ready && ash && d < 3.4) return start('leap'); if (ready && bow && d < 10 && Math.random() < 2.5 * dt) return start('shoot'); if (ready && !ash && !bow && d < (zed ? 1.9 : 2.5)) return start('slam'); if (ready && rock && d > 4 && d < 10 && Math.random() < 1.4 * dt) return start('hurl'); if (ready && e.kind === 'husk' && d > 3.4 && d < 6 && Math.random() < 2.2 * dt) return start('lunge');
    const hold = bow || e.wiz ? 6.5 : busy >= 2 || e.cool > 0 ? 3 : ash || zed ? 1.2 : 1.8, s = K.speed * (e.blind > 0 ? .6 : 1); let vx = 0, vz = 0;
    if (d > hold) { vx = Math.sin(to) * s; vz = Math.cos(to) * s; } else if (d < hold - .8) { vx = -Math.sin(to) * s * .5; vz = -Math.cos(to) * s * .5; } if (hold === 3 && d < 5) { vx += Math.cos(to) * e.strafe * 1.1; vz -= Math.sin(to) * e.strafe * 1.1; }
    if (e.slide > 0) { e.slide -= dt; const q = to + e.strafe * 1.45; vx = Math.sin(q) * s; vz = Math.cos(q) * s; }
    if (d > 15 && !e.home) { vx *= 1.5; vz *= 1.5; } const want = Math.hypot(vx, vz) * dt, got = move(w, e, vx * dt, vz * dt); e.move = Math.hypot(vx, vz); e.stuck = got < want * .4 && d > hold ? (e.stuck || 0) + dt : 0; if (e.stuck > .2) { if (e.slide > 0) e.strafe *= -1; e.slide = .5 + Math.random() * .9; e.stuck = 0; } // feel along walls
  } else if (e.state === 'cast') { turn(6); if (e.t >= CAST.wind) { foeCast(w, e, p); go('rest'); e.rest = .9; e.from = 'cast'; e.wc = 4 + Math.random() * 2.5; }
  } else if (e.state === 'slam') {
    const Z = slamOf(e), wind = Z.wind * TUNE.windup; if (e.t < wind * .6) turn(9); if (e.t >= wind) { const c = { x: e.x + Math.sin(e.a) * Z.ahead, y: e.y, z: e.z + Math.cos(e.a) * Z.ahead }; emit(w, Z === CLAW ? 'claw' : 'slam', c); go('rest'); e.rest = Z.rest; e.from = 'slam'; if (flat(c, p) < Z.r + .15 && near(e, p)) hurt(w, p, e, Z); }
  } else if (e.state === 'lunge') {
    const wind = LUNGE.wind * TUNE.windup; if (e.t < wind * .65) turn(9);
    if (e.t >= wind) { if (!e.dash) { e.dash = true; emit(w, 'lunge'); } const v = LUNGE.len / LUNGE.time * dt; move(w, e, Math.sin(e.a) * v, Math.cos(e.a) * v); if (!e.fired && flat(e, p) < LUNGE.half + .25 && near(e, p)) { e.fired = true; hurt(w, p, e, LUNGE); } if (e.t >= wind + LUNGE.time) { go('rest'); e.rest = LUNGE.rest; e.dash = false; e.from = 'lunge'; } }
  } else if (e.state === 'shoot') {
    if (e.t < SHOOT.wind * .75) turn(8); if (e.t >= SHOOT.wind) { shot(w, e.x + Math.sin(e.a) * .6, e.y + 1.1, e.z + Math.cos(e.a) * .6, Math.sin(e.a), Math.cos(e.a), SHOOT.dmg, SHOOT.name, e.kind); go('rest'); e.rest = SHOOT.rest; e.from = 'shoot'; }
  } else if (e.state === 'hurl') {
    if (e.t < HURL.wind * .7) { turn(9); e.lx = e.tx; e.lz = e.tz; e.ly = groundAt(w, e.lx, e.lz, e.ty === undefined ? p.y + 1.2 : e.ty); } if (e.t >= HURL.wind) { (w.rocks ||= []).push({ kind: e.kind, fx: e.x, fy: e.y + 2.2, fz: e.z, tx: e.lx, ty: e.ly, tz: e.lz, x: e.x, y: e.y + 2.2, z: e.z, t: 0 }); emit(w, 'hurl'); go('rest'); e.rest = HURL.rest; e.from = 'slam'; }
  } else if (e.state === 'leap') {
    const wind = LEAP.wind * TUNE.windup; if (e.t < wind * .6) { turn(12); const q = Math.min(d, 3.4); e.lx = e.x + Math.sin(e.a) * q; e.lz = e.z + Math.cos(e.a) * q; e.ly = groundAt(w, e.lx, e.lz, e.y + 1.2); }
    if (e.t >= wind) { if (!e.dash) { e.dash = true; e.fx = e.x; e.fy = e.y; e.fz = e.z; emit(w, 'lunge'); } const k = Math.min(1, (e.t - wind) / LEAP.time); move(w, e, e.fx + (e.lx - e.fx) * k - e.x, e.fz + (e.lz - e.fz) * k - e.z); e.y = Math.max(e.fy + (e.ly - e.fy) * k + Math.sin(k * 3.14) * .9, groundAt(w, e.x, e.z, e.y + 1.1)); if (k >= 1) { if (flat(e, p) < LEAP.r + .15 && near(e, p)) hurt(w, p, e, LEAP); emit(w, 'thud', { x: e.x, y: e.y, z: e.z }); go('rest'); e.rest = LEAP.rest; e.dash = false; e.from = 'leap'; e.vy = 0; } }
  }
  if (!e.dash && p.state !== 'dodge' && !p.marks && p.state !== 'dead' && near(e, p)) { const q = flat(e, p), m = e.r + .42; if (q < m && q > .01) move(w, p, (p.x - e.x) / q * (m - q), (p.z - e.z) / q * (m - q)); }
  return 0;
}

/* ---- the Hollow Stag ---- */
function stepStag(w, e, p, dt) {
  const K = KINDS.stag, late = e.hp < e.maxHp * .5, quick = late ? .78 : 1; e.t += dt; e.cool -= dt; e.move = 0; if (e.state !== 'rise') fall(w, e, dt); if (e.state === 'dead') return 0;
  if (e.state === 'rise') { if (e.t > 2) { e.state = 'chase'; e.t = 0; } return 0; } const to = Math.atan2(p.x - e.x, p.z - e.z), d = flat(e, p), turn = r => { e.a += angDiff(to, e.a) * Math.min(1, dt * r); }, go = s => { e.state = s; e.t = 0; };
  if (late && !e.late) { e.late = true; const n = Math.round(w.char.maxHp * .4); w.char.hp = Math.min(w.char.maxHp, w.char.hp + n); emit(w, 'heal', { x: p.x, y: p.y, z: p.z, n }); emit(w, 'enrage', { x: e.x, y: e.y, z: e.z }); for (const k of [-3, 3]) { const m = summon(w, 'ashling', e.x + k, e.z + 1); m.state = 'rise'; } }
  if (e.state === 'chase') {
    if (p.state === 'dead') return 0; turn(5); if (d > 4) { move(w, e, Math.sin(to) * K.speed * dt, Math.cos(to) * K.speed * dt); e.move = K.speed; } else { move(w, e, Math.cos(to) * e.strafe * 1.8 * dt, -Math.sin(to) * e.strafe * 1.8 * dt); e.move = 1.8; }
    if (e.cool <= 0) { const q = Math.random(); if (d < 3.6 && q < .6) go('stomp'); else if (late && q < .35) { go('call'); } else if (d > 3) { go('charge'); e.hits = 0; e.dash = false; } else return 0; e.fired = false; emit(w, 'warn', { kind: e.state, foe: 'stag' }); return 1; }
  } else if (e.state === 'stomp') { if (e.t >= STOMP.wind * quick) { emit(w, 'slam', { x: e.x, y: e.y, z: e.z }); if (d < STOMP.r + .1 && Math.abs(p.y - e.y) < .75) hurt(w, p, e, STOMP); go('rest'); e.rest = .8 * quick; } } // jump to clear the shockwave
  else if (e.state === 'charge') {
    const wind = CHARGE.wind * quick; if (e.t < wind * .7) turn(10); if (e.t >= wind) { if (!e.dash) { e.dash = true; emit(w, 'lunge'); } const v = CHARGE.speed * dt, got = move(w, e, Math.sin(e.a) * v, Math.cos(e.a) * v); if (!e.fired && d < CHARGE.half + .5 && near(e, p, 2)) { e.fired = true; hurt(w, p, e, CHARGE); }
      if (got < v * .75) { e.dash = false; go('stun'); emit(w, 'crash', { x: e.x, y: e.y, z: e.z }); } else if (e.t >= wind + CHARGE.len / CHARGE.speed) { e.dash = false; if (late && !e.hits++) { go('charge'); e.t = wind * .35; e.fired = false; } else { go('rest'); e.rest = .9; } } }
  } else if (e.state === 'call') { if (!e.fired && e.t > .5) { e.fired = true; for (let i = 0; i < 6; i++) { const a = i * 2.4, q = i ? 1 + i * .75 : 0, x = p.x + Math.sin(a) * q, z = p.z + Math.cos(a) * q; (w.roots ||= []).push({ x, z, y: groundAt(w, x, z, p.gy + 1.5), t: -i * .16 }); } } if (e.t > 1.7) { go('rest'); e.rest = .5; } }
  else if (e.state === 'stun') { if (e.t > 2.8) go('chase'); } else if (e.state === 'rest' && e.t > e.rest) { go('chase'); e.cool = (.5 + Math.random() * 1.1) * quick; if (Math.random() < .4) e.strafe *= -1; } return 0;
}
function roots(w, p, dt) { for (const r of w.roots ||= []) { const wind = r.wind || ROOT.wind, R = r.r || ROOT.r; r.t += dt; if (r.t >= wind && !r.done) { r.done = true; emit(w, 'root', { x: r.x, y: r.y, z: r.z, blade: r.blade }); if (Math.hypot(r.x - p.x, r.z - p.z) < R + .1 && Math.abs(r.y - p.y) < 1.4) hurt(w, p, { x: r.x + .01, z: r.z, kind: r.by || 'stag' }, r.by ? r : ROOT); } } w.roots = w.roots.filter(r => r.t < (r.wind || ROOT.wind) + .6); }

/* ---- weather and crops ---- */
function nature(w, p, dt) {
  if (w.dim) return; const s = w.save, q = season(s.day), sky = s.sky; if ((sky.t -= dt) <= 0) { if (sky.kind !== 'clear') { sky.kind = 'clear'; sky.t = 180 + Math.random() * 320; } else { let n = Math.random(); sky.kind = 'clear'; for (const k in SKIES[q.i]) { if (n < SKIES[q.i][k]) { sky.kind = k; break; } n -= SKIES[q.i][k]; } sky.t = 110 + Math.random() * 200; if (sky.kind !== 'clear') emit(w, 'weather', { kind: sky.kind }); } } if (sky.kind === 'snow' && q.i !== 3) sky.kind = 'rain'; if (sky.kind === 'rain' && q.i === 3) sky.kind = 'snow';
  if ((w.cropT = (w.cropT || 0) - dt) > 0) return; w.cropT = 3; if (q.i === 3) return; const now = s.day * DAY + s.clock; for (const k in s.crops) { const [x, y, z] = k.split(',').map(Number); if (Math.hypot(x - p.x, z - p.z) > 60) continue; const c = typeof s.crops[k] === 'number' ? { t: s.crops[k], k: 'wheat' } : s.crops[k]; if (c.k === 'cane') { if (w.t.get(x, y, z) !== ID.cane) { delete s.crops[k]; continue; } if (now - c.t < 420) continue; let top = y; while (w.t.get(x, top + 1, z) === ID.cane) top++; if (top - y >= 2 || w.t.get(x, top + 1, z)) delete s.crops[k]; else { w.t.set(x, top + 1, z, ID.cane); s.crops[k] = { ...c, t: now }; } continue; } if (w.t.get(x, y, z) !== ID.sprout) delete s.crops[k]; else if (now - c.t > [1000, 850, 700][q.i] * (sky.kind === 'rain' ? .8 : 1)) { w.t.set(x, y, z, CROPS[c.k]?.ripe || ID.crop); delete s.crops[k]; } }
}
/* ---- bounties and the old roads ---- */
export const offersOn = (w, seed) => bounties(seed, w.save.day, w.char.level);
export function takeBounty(w, b) { w.char.bounty = { ...b, have: 0 }; }
export function claimBounty(w) { const b = w.char.bounty; if (!b || b.have < b.n) return false; const pay = Math.round(b.pay * (1 + sk(w, 'haggle') * .1)); w.char.coins += pay; (w.char.done ||= []).push(b.key); w.char.done = w.char.done.slice(-12); w.char.bounty = null; deed(w, 'bounty'); gainXp(w, b.xp); emit(w, 'coin'); return pay; }
export function travel(w, s) { // walk a known road to a village you have found
  const p = w.player; if (p.state !== 'free' || p.mount) return 'Stand still, on foot'; if (w.dim) return 'No road leads out of the Underworld'; if (isUnder(w)) return 'You must be above ground'; if (w.enemies.some(e => hostile(e) && flat(e, p) < 14)) return 'Enemies are near'; p.x = s.x + 2.5; p.z = s.z + 2.5; p.y = s.y + w.t.base + 1; let n = 0; while (blocked(w, p, p.x, p.y, p.z) && n++ < 8) p.y++; p.gy = p.y; p.vy = 0; w.enemies = w.enemies.filter(isPet); w.placeCheck = 0; w.save.clock = Math.min(DAY - 1, w.save.clock + 60); return '';
}
