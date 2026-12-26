// Keeps the game up to date. Only the game's own files can change this way, never this program around them.
// Any problem at all (no internet, a bad file, a half-finished download) means: play what is already here.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const NAME = /^[a-z0-9_-]{1,40}\.(js|html|css|png|woff2|json)$/, SHELL = 1; // SHELL goes up when an update needs a newer installer
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
module.exports = function updater({ bundled, home, base }) {
  const dir = path.join(home, 'updates'), trial = path.join(home, 'trying.json'), badFile = path.join(home, 'bad.json'), bad = new Set(readJson(badFile) || []);
  { const t = readJson(trial); if (t && t.tries > 1) { bad.add(t.build); try { fs.writeFileSync(badFile, JSON.stringify([...bad])); fs.unlinkSync(trial); } catch {} } } // started twice and never reached the title screen
  const at = d => { const v = readJson(path.join(d, 'version.json')); return v && Number.isInteger(v.build) && fs.existsSync(path.join(d, 'index.html')) ? { ...v, dir: d } : null; };
  const here = () => { const all = [at(bundled)]; try { for (const n of fs.readdirSync(dir)) if (/^\d+$/.test(n) && !bad.has(+n)) all.push(at(path.join(dir, n))); } catch {} return all.filter(Boolean).sort((a, b) => b.build - a.build)[0] || { build: 0, name: '', dir: bundled }; };
  const get = async (url, ms, max) => { const r = await fetch(url, { signal: AbortSignal.timeout(ms), cache: 'no-store', redirect: 'error' }); if (!r.ok) throw new Error('HTTP ' + r.status); const b = Buffer.from(await r.arrayBuffer()); if (b.length > max) throw new Error('too large'); return b; };
  let cur = here(), needInstaller = false, updated = false;
  return {
    get dir() { return cur.dir; }, get info() { return { build: cur.build, name: cur.name || '', notes: cur.notes || [], updated, needInstaller }; },
    async check(say = () => {}) {
      if (!base) return false; try {
        const v = JSON.parse((await get(base + 'latest.json?t=' + Date.now(), 4000, 1e6)).toString('utf8')); if (!Number.isInteger(v.build) || v.build <= cur.build || bad.has(v.build)) return false; if ((v.shell || 1) > SHELL) { needInstaller = true; return false; }
        if (!Array.isArray(v.files) || !v.files.length || v.files.length > 200 || !v.files.some(f => f.name === 'index.html') || v.files.some(f => !NAME.test(f.name) || !/^[0-9a-f]{64}$/.test(f.sha256))) throw new Error('odd file list');
        const part = path.join(dir, v.build + '.part'), done = path.join(dir, String(v.build)); fs.rmSync(part, { recursive: true, force: true }); fs.mkdirSync(part, { recursive: true }); let n = 0;
        for (const f of v.files) { say(Math.round(n++ / v.files.length * 100)); let b = null; try { b = fs.readFileSync(path.join(cur.dir, f.name)); } catch {} const ok = x => x && crypto.createHash('sha256').update(x).digest('hex') === f.sha256; if (!ok(b)) { b = await get(`${base}versions/${v.build}/${f.name}`, 30000, 2e7); if (!ok(b)) throw new Error('checksum of ' + f.name); } fs.writeFileSync(path.join(part, f.name), b); }
        fs.writeFileSync(path.join(part, 'version.json'), JSON.stringify({ build: v.build, name: String(v.name || ''), notes: (v.notes || []).map(String).slice(0, 12) })); fs.rmSync(done, { recursive: true, force: true }); fs.renameSync(part, done); const old = cur.build; cur = here(); updated = cur.build > old; return updated;
      } catch (e) { console.error('Update skipped:', e.message); return false; }
    },
    starting() { if (cur.dir !== bundled) try { fs.writeFileSync(trial, JSON.stringify({ build: cur.build, tries: (readJson(trial)?.build === cur.build ? readJson(trial).tries || 0 : 0) + 1 })); } catch {} },
    ready() { try { fs.rmSync(trial, { force: true }); for (const n of fs.readdirSync(dir)) if (!/^\d+$/.test(n) || +n < cur.build - 1 && +n !== cur.build) fs.rmSync(path.join(dir, n), { recursive: true, force: true }); } catch {} }, // it runs: drop leftovers, keep the one before
    broke() { if (cur.dir === bundled) return false; bad.add(cur.build); try { fs.writeFileSync(badFile, JSON.stringify([...bad])); fs.rmSync(trial, { force: true }); } catch {} cur = here(); updated = false; return true; },
  };
};
