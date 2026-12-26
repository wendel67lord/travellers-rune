// Characters and worlds live in this browser's database. If it is blocked, play still works but nothing is kept.
const mem = { characters: new Map(), worlds: new Map() }; let db = null; export let kept = false;
export async function openSaves() {
  try { db = await new Promise((ok, no) => { const r = indexedDB.open('game-name', 1); r.onupgradeneeded = () => { for (const s of ['characters', 'worlds']) r.result.createObjectStore(s, { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); setTimeout(() => no(new Error('timeout')), 4000); }); kept = true; } catch (e) { console.warn('Saves unavailable', e); }
}
const ask = (store, mode, fn) => new Promise((ok, no) => { const t = db.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
export const all = async s => (db ? await ask(s, 'readonly', o => o.getAll()) : [...mem[s].values()]).sort((a, b) => (b.played || 0) - (a.played || 0));
export const put = async (s, v) => { if (!db) { mem[s].set(v.id, v); return; } await ask(s, 'readwrite', o => o.put(v)); };
export const del = async (s, id) => { if (!db) { mem[s].delete(id); return; } await ask(s, 'readwrite', o => o.delete(id)); };
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/* ---- carry everything to another copy of the game as text ---- */
const flow = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());
export async function pack() { const o = { game: 'travellers-rune', characters: await all('characters'), worlds: await all('worlds') }, z = await flow(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('gzip')); let t = ''; for (let i = 0; i < z.length; i += 32768) t += String.fromCharCode(...z.subarray(i, i + 32768)); return { text: 'TR1' + btoa(t), n: o.characters.length + o.worlds.length }; }
export async function unpack(text) { // things already here are never overwritten: a clash comes in as a copy, unless it is the very same save
  text = text.replace(/\s+/g, ''); if (!text.startsWith('TR1')) throw new Error('That is not a save from this game'); const o = JSON.parse(new TextDecoder().decode(await flow(Uint8Array.from(atob(text.slice(3)), c => c.charCodeAt(0)), new DecompressionStream('gzip')))); if (o?.game !== 'travellers-rune' || !Array.isArray(o.characters) || !Array.isArray(o.worlds)) throw new Error('That is not a save from this game');
  let n = 0; const renamed = {}; for (const kind of ['characters', 'worlds']) { const have = new Map((await all(kind)).map(v => [v.id, v])); for (const v of o[kind]) { if (!v || typeof v.id !== 'string') continue; const old = have.get(v.id); if (old && old.played === v.played) continue; if (old) { const id = newId(); if (kind === 'characters') renamed[v.id] = id; v.id = id; v.name = `${v.name} (copy)`.slice(0, 40); } if (kind === 'worlds') for (const a in renamed) { if (v.players?.[a]) { v.players[renamed[a]] = v.players[a]; delete v.players[a]; } for (const l of [v.horses, v.pets]) for (const q of l || []) if (q.owner === a) q.owner = renamed[a]; } await put(kind, v); n++; } } return n;
}
