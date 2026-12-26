// The Demon King: three stages, slow and clearly marked blows, long pauses. Meant to be long, not cruel.
import { KINDS, move, fall, hurt, emit, groundAt, summon, angDiff } from './sim.js';
export const BLOW = { cleave: { wind: 1.15, r: 3.1, ahead: 2.3, dmg: 24, rest: 1.5, name: 'frozen cleave' }, dash: { wind: 1.25, len: 13, half: 1.25, speed: 27, dmg: 26, rest: 1.6, name: 'drawing cut' }, nova: { wind: 1.45, r: 5, dmg: 22, rest: 1.7, name: 'frost nova' }, blades: { wind: 1.3, r: 1.35, dmg: 17, rest: 1.2, name: 'falling icicle' }, waves: { wind: 1.1, dmg: 18, rest: 1.5, name: 'ice wave' } };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function stepKing(w, e, p, dt) {
  const K = KINDS.king, c = w.char; e.t += dt; e.cool -= dt; e.move = 0; e.tells = []; e.stage ||= 1; if (e.state !== 'rise') fall(w, e, dt); if (e.state === 'dead') return 0;
  const to = Math.atan2(p.x - e.x, p.z - e.z), d = flat(e, p), quick = [1, .92, .84][e.stage - 1], turn = r => { e.a += angDiff(to, e.a) * Math.min(1, dt * r); }, go = s => { e.state = s; e.t = 0; e.fired = false; };
  if (e.state === 'rise') { if (e.t > 3) go('chase'); return 0; }
  const floor = e.maxHp * (3 - e.stage) / 3; if (e.stage < 3 && e.hp <= floor && e.state !== 'kneel') { e.hp = floor; e.dash = false; go('kneel'); w.roots = []; const n = Math.round(c.maxHp * .4); c.hp = Math.min(c.maxHp, c.hp + n); emit(w, 'heal', { x: p.x, y: p.y, z: p.z, n }); emit(w, 'stage', { x: e.x, y: e.y, z: e.z, stage: e.stage + 1 }); }
  if (e.state === 'kneel') { e.hp = floor; if (e.t > 3.4) { e.stage++; go('chase'); e.cool = .8; emit(w, 'enrage', { x: e.x, y: e.y, z: e.z, king: true }); } return 0; }
  const s = Math.sin(e.a), q = Math.cos(e.a), B = BLOW[e.state], wind = B ? B.wind * quick : 0, k = B ? Math.min(1, e.t / wind) : 0, rest = () => { e.rest = B.rest * quick; go('rest'); };
  if (e.state === 'chase') {
    if (p.state === 'dead') return 0; turn(4); if (d > 3.2) { move(w, e, Math.sin(to) * K.speed * dt, Math.cos(to) * K.speed * dt); e.move = K.speed; }
    if (e.cool <= 0) { const bag = ['cleave', 'cleave', 'dash', ...(e.stage > 1 ? ['blades', 'nova'] : []), ...(e.stage > 2 ? ['waves', 'waves', 'dash'] : [])].filter(a => a !== e.last && (a === 'cleave' || a === 'nova' ? d < 5 : a === 'dash' ? d > 2.5 : true)); if (!bag.length) return 0; const a = bag[Math.floor(Math.random() * bag.length)]; e.last = a; e.again = a === 'dash' && e.stage === 3; go(a); emit(w, 'warn', { kind: a, foe: 'king' }); return 1; }
  } else if (e.state === 'cleave') { if (k < .6) turn(7); const x = e.x + s * B.ahead, z = e.z + q * B.ahead; e.tells.push({ x, y: e.y, z, r: B.r, k }); if (k >= 1) { emit(w, 'kingcut', { x, y: e.y, z, a: e.a }); if (Math.hypot(x - p.x, z - p.z) < B.r + .1 && Math.abs(p.y - e.y) < 2.2) hurt(w, p, e, B); rest(); } }
  else if (e.state === 'nova') { e.tells.push({ x: e.x, y: e.y, z: e.z, r: B.r, k }); if (k >= 1) { emit(w, 'slam', { x: e.x, y: e.y, z: e.z }); if (d < B.r && Math.abs(p.y - e.y) < .8) hurt(w, p, e, B); rest(); } } // a jump clears it
  else if (e.state === 'dash') {
    if (k < .7) turn(8); if (k < 1) e.tells.push({ x: e.x, y: e.y, z: e.z, a: e.a, len: B.len, half: B.half, k });
    else { if (!e.dash) { e.dash = true; emit(w, 'kingdash', { x: e.x, y: e.y, z: e.z }); } move(w, e, s * B.speed * dt, q * B.speed * dt); if (!e.fired && flat(e, p) < B.half + .7 && Math.abs(p.y - e.y) < 2) { e.fired = true; hurt(w, p, e, B); } if (e.t > wind + B.len / B.speed) { e.dash = false; if (e.again) { e.again = false; go('dash'); } else rest(); } }
  } else if (e.state === 'blades') { if (!e.fired && e.t > .4) { e.fired = true; const n = e.stage > 2 ? 8 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 1.2 + i * .8 : 0, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; (w.roots ||= []).push({ x, z, y: groundAt(w, x, z, p.gy + 1.5), t: -i * .2, wind: B.wind, r: B.r, dmg: B.dmg, name: B.name, by: 'king', blade: true }); } } if (e.t > 2.6) rest(); }
  else if (e.state === 'waves') { if (k < .75) turn(8); for (const o of [-.45, 0, .45]) if (k < 1) e.tells.push({ x: e.x, y: e.y, z: e.z, a: e.a + o, len: 11, half: .45, k }); if (k >= 1) { emit(w, 'kingcut', { x: e.x + s * 2, y: e.y, z: e.z + q * 2, a: e.a }); for (const o of [-.45, 0, .45]) (w.shots ||= []).push({ x: e.x + Math.sin(e.a + o), y: e.y + .9, z: e.z + Math.cos(e.a + o), dx: Math.sin(e.a + o), dz: Math.cos(e.a + o), v: 11, dmg: B.dmg, name: B.name, kind: 'king', wave: true, t: 0 }); rest(); } }
  else if (e.state === 'rest' && e.t > e.rest) { go('chase'); e.cool = .5 + Math.random() * .7; }
  if (!e.dash && p.state !== 'dodge' && !p.marks && p.state !== 'dead' && d < e.r + .4 && d > .01 && Math.abs(p.y - e.y) < 2) move(w, p, (p.x - e.x) / d * (e.r + .4 - d), (p.z - e.z) / d * (e.r + .4 - d));
  return 0;
}
