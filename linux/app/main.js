// The desktop shell of Travellers Rune. It opens one window and hands it the game from this folder. The game itself never goes online; only the update check does.
const { app, BrowserWindow, Menu, protocol, session, screen, dialog } = require('electron');
const fs = require('node:fs'), path = require('node:path');
const updater = require('./update.js'), conf = require('./package.json');
const GAME = path.join(__dirname, 'game'), HOME = 'rune://game/', TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2' };

app.setName('travellers-rune');
// Saves live here for good. Never change this folder or the rune://game address, or saved worlds go missing.
app.setPath('userData', path.join(app.getPath('appData'), 'travellers-rune'));
app.setDesktopName?.('travellers-rune.desktop');
for (const [k, v] of [['force_high_performance_gpu'], ['ignore-gpu-blocklist'], ['enable-gpu-rasterization'], ['autoplay-policy', 'no-user-gesture-required'], ['disable-renderer-backgrounding']]) app.commandLine.appendSwitch(k, v);
protocol.registerSchemesAsPrivileged([{ scheme: 'rune', privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true } }]);

const stateFile = () => path.join(app.getPath('userData'), 'window.json');
const readState = () => { try { return { full: true, ...JSON.parse(fs.readFileSync(stateFile(), 'utf8')) }; } catch { return { full: true }; } };
let win = null, up = null, busy = true, readyT = null, fine1 = false; // fine1: this version has reached its title screen
const WAIT = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Travellers Rune</title><style>html,body{margin:0;height:100%;background:#1f1e1d;color:#d2c8b2;display:grid;place-items:center;font:22px Georgia,serif;cursor:default}div{text-align:center}h1{font-weight:400;font-size:52px;letter-spacing:.06em;margin:0 0 18px}s{color:#c4554a;text-decoration-color:#d2c8b2}p{margin:0;color:#a39e95}</style></head><body><div><h1>TRAVELLERS <s>RUNE</s></h1><p id="say">Looking for updates</p></div></body></html>`;

async function serve(request) {
  const url = new URL(request.url); if (url.host !== 'game') return new Response('', { status: 404 });
  if (url.pathname === '/quit') { if (request.method === 'POST') setTimeout(() => app.quit(), 60); return new Response(null, { status: 204 }); }
  if (url.pathname === '/ready') { if (request.method === 'POST') { clearTimeout(readyT); fine1 = true; up?.ready(); } return new Response(null, { status: 204 }); }
  if (busy && url.pathname === '/wait') return new Response(WAIT, { headers: { 'content-type': TYPES['.html'], 'cache-control': 'no-store' } });
  const name = path.normalize(decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)), root = up?.dir || GAME; let file = path.join(root, name); if (!file.startsWith(root + path.sep)) return new Response('', { status: 403 }); if (root !== GAME && !fs.existsSync(file)) file = path.join(GAME, name); // the lettering stays where the installer put it
  try {
    let data = await fs.promises.readFile(file); if (path.basename(file) === 'index.html') { let t = data.toString('utf8').replace('<head>', "<head><script>window.DESKTOP='electron';window.BUILD=" + JSON.stringify(up?.info || {}).replace(/</g, '\\u003c') + '</script>').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, fs.existsSync(path.join(GAME, 'fonts.css')) ? '<link rel="stylesheet" href="fonts.css">' : ''); data = Buffer.from(t); }
    return new Response(data, { headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' } });
  } catch { return new Response('', { status: 404 }); }
}

function open() {
  const state = readState(), area = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({ width: Math.min(1600, area.width), height: Math.min(900, area.height), minWidth: 640, minHeight: 400, title: 'Travellers Rune', icon: path.join(__dirname, 'icon.png'), backgroundColor: '#1f1e1d', fullscreen: state.full, show: false, autoHideMenuBar: true, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false, devTools: !!process.env.TR_DEBUG } });
  const show = () => { if (win && !win.isVisible()) win.show(); }; win.once('ready-to-show', show); setTimeout(show, 4000);
  win.on('page-title-updated', e => e.preventDefault());
  const keep = full => { try { fs.writeFileSync(stateFile(), JSON.stringify({ full })); } catch {} }; win.on('enter-full-screen', () => keep(true)); win.on('leave-full-screen', () => keep(false));
  const page = win.webContents; page.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && !k.isAutoRepeat && (k.key === 'F11' || k.alt && k.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  page.setWindowOpenHandler(() => ({ action: 'deny' })); page.on('will-navigate', (e, to) => { if (!(e.url || to || '').startsWith(HOME)) e.preventDefault(); });
  page.on('render-process-gone', (e, d) => { if (d.reason === 'clean-exit') return; const again = dialog.showMessageBoxSync({ type: 'error', title: 'Travellers Rune', message: 'The game stopped unexpectedly.', detail: `Your world was saved up to a few seconds ago. (${d.reason})`, buttons: ['Start again', 'Close'] }); if (again === 0 && win) { if (!fine1) up.broke(); play(); } else app.quit(); });
  win.on('closed', () => { win = null; }); win.loadURL(HOME + 'wait'); if (process.env.TR_DEBUG) page.openDevTools({ mode: 'detach' });
}

async function begin() { // look for a newer version for a moment, then play whichever is best
  await up.check(n => win?.webContents.executeJavaScript(`document.getElementById('say').textContent = 'Updating, ${Number(n)}%'`).catch(() => {})); play();
}
function play() { if (!win) return; busy = false; fine1 = false; up.starting(); clearTimeout(readyT); readyT = setTimeout(() => { if (win && up.broke()) play(); }, 45000); win.loadURL(HOME); } // no title screen after 45 seconds: go back a version

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); protocol.handle('rune', serve); const s = session.defaultSession, fine = new Set(['fullscreen', 'pointerLock', 'clipboard-sanitized-write']);
    s.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (q, done) => done({ cancel: true }));
    s.setPermissionRequestHandler((w, what, done) => done(fine.has(what))); s.setPermissionCheckHandler((w, what) => fine.has(what)); up = updater({ bundled: GAME, home: app.getPath('userData'), base: process.env.TR_UPDATES || conf.updates || '' }); open(); begin();
  });
}
module.exports = { serve };
