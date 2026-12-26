// The other processor cores. Each one is a worker running land.js, fed the nearest missing piece of land first.
export function createCrew() {
  if (typeof Worker === 'undefined') return null; const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1)), men = []; let world = null, epoch = 0, id = 0, asked = [], done = []; const out = new Map(), since = new Map();
  const crew = { ready: false, get busy() { return out.size; }, built: 0,
    land(t, put) { // called once a frame: take in what is finished, but only a little at a time
      if (world !== t) { world = t; crew.forget(); } const t0 = performance.now(); let k = 0; while (done.length && (k++ < 1 || performance.now() - t0 < 1.6)) { const [j, r] = done.shift(); put(j, r); crew.built++; } asked = []; },
    slow: k => performance.now() - (since.get(k) ?? 1e12) > 700, // a core has been at this one for too long
    ask(k, cx, cz, d, stale, season) { if (!out.has(k) && !done.some(q => q[0].k === k)) asked.push({ k, cx, cz, d, stale, season }); },
    send(t) { if (!asked.length) return; asked.sort((a, b) => a.d - b.d); for (const j of asked) { const m = men.filter(q => q.ok && q.jobs < 2).sort((a, b) => a.jobs - b.jobs)[0]; if (!m) break; if (m.epoch !== epoch) { m.w.postMessage({ epoch, world: { seed: t.seed, size: t.half * 2, gen: t.gen } }); m.epoch = epoch; } const edits = {}; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = (j.cx + a) + ',' + (j.cz + b); if (t.edits[q]) edits[q] = t.edits[q]; } j.tick = t.tick; j.id = ++id; m.jobs++; out.set(j.k, j); since.set(j.k, performance.now()); m.w.postMessage({ epoch, id: j.id, cx: j.cx, cz: j.cz, edits, turned: t.turned, season: j.season, mesh: true }); } },
    forget() { epoch++; done = []; asked = []; out.clear(); since.clear(); } };
  for (let i = 0; i < n; i++) { let w; try { w = new Worker(new URL('./land.js', import.meta.url), { type: 'module' }); } catch { return null; } const m = { w, ok: false, jobs: 0, epoch: -1 }; men.push(m);
    w.onmessage = ({ data: r }) => { if (r.hello) { m.ok = true; crew.ready = true; return; } m.jobs = Math.max(0, m.jobs - 1); if (r.epoch !== epoch) return; for (const [k, j] of out) if (j.id === r.id) { out.delete(k); since.delete(k); done.push([j, r]); break; } };
    w.onerror = e => { console.warn('land worker', e.message || ''); m.ok = false; w.terminate(); crew.ready = men.some(q => q.ok); for (const k of out.keys()) { out.delete(k); since.delete(k); } }; }
  return crew;
}
