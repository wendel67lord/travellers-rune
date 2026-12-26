// Runs on another processor core: shapes a piece of land, turns it into faces and plants it, then hands it all back.
import { Terrain } from './terrain.js';
import { Boxes, facesOf } from './render.js';
import { growChunk } from './flora.js';
import { setSeason } from './models.js';
let t = null, epoch = -1; const garden = new Boxes(5200), mine = new Set(); // mine: chunks here that carry something a player changed
self.onmessage = ({ data: j }) => {
  if (j.world) { t = new Terrain(j.world); t.seed = j.world.seed; epoch = j.epoch; mine.clear(); return; } if (j.epoch !== epoch) return;
  t.turned = j.turned || {}; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (j.cx + a) + ',' + (j.cz + b), e = j.edits[k]; if (!e && !mine.has(k)) continue; t.chunks.delete(t.key(j.cx + a, j.cz + b)); if (e) { t.edits[k] = e; mine.add(k); } else { delete t.edits[k]; mine.delete(k); } }
  const c = t.chunk(j.cx, j.cz), out = { epoch, id: j.id, d: c.d.slice(), cap: c.cap.slice(), props: c.props }; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.chunk(j.cx + a, j.cz + b);
  if (j.mesh) { setSeason(j.season); out.f = facesOf(t, c); out.wet = c.wet; garden.n = 0; growChunk(t, c, garden); out.g = garden.d.slice(0, garden.n * 18); }
  self.postMessage(out, [out.d.buffer, out.cap.buffer, ...(out.f ? [out.f.buffer, out.g.buffer] : [])]);
  if (t.chunks.size > 500) for (const [k, q] of t.chunks) if (Math.max(Math.abs(q.cx - j.cx), Math.abs(q.cz - j.cz)) > 9) t.chunks.delete(k);
};
self.postMessage({ hello: true });
