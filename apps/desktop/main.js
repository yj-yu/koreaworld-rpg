// KO-OP 맥/PC 앱. 게임은 웹과 같은 주소로 열지만 파일은 이 컴퓨터에 둔 것을 먼저 쓴다 (files.js). 주소가 같으므로 서버와 저장 기록도 웹과 같다.
// 새 버전이 배포되면 바뀐 파일만 받고, 인터넷이 없으면 받아 둔 버전으로 연다.
// 설치판의 그래픽, 내 PC에서 실행하는 대화와 게임 영상 녹화는 앱에만 포함한다.
const { app, BrowserWindow, shell, ipcMain, Menu, session, net, dialog } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { desktopFiles } = require('./play.js');
const { desktopPicture, startScript } = require('./picture.js');
const { desktopDetail } = require('./detail.js');
const { streetScript } = require('./street.js');
const { desktopPanel } = require('./panel.js');
const { videos } = require('./video.js');
const { desktopUpdates } = require('./updates.js');

const GAME = process.env.KOOP_URL || 'https://yj-yu.github.io/koreaworld-rpg/';
const ORIGIN = new URL(GAME).origin, BASE = new URL('./', GAME).href;
const PACKS_PAGE = path.join(__dirname, 'ui', 'packs.html');
process.env.KOOP_APP_VERSION = app.getVersion();

app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('disk-cache-size', String(1024 ** 3));
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// 그래픽 드라이버가 몇 번 죽어도 이 게임의 3D를 막지 않는다. 막히면 화면이 멈춘 채 돌아오지 않는다.
app.disableDomainBlockingFor3DAPIs();
app.commandLine.appendSwitch('disable-gpu-process-crash-limit');

// 게임 파일. 게임이 도는 동안은 갱신을 천천히 받아 화면이 끊기지 않게 한다.
let files = null, play = null;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', mp3: 'audio/mpeg', ogg: 'audio/ogg', wasm: 'application/wasm', woff2: 'font/woff2', glb: 'model/gltf-binary', txt: 'text/plain; charset=utf-8' };
const direct = (input, init) => net.fetch(input, { ...init, bypassCustomProtocolHandlers: true });
function serveFiles() {
  play = desktopFiles({
    dir: path.join(app.getPath('userData'), 'game'), base: BASE, log: process.env.KOOP_LOG ? console.log : undefined,
    request: async url => { const r = await direct(url, { cache: 'no-store', signal: AbortSignal.timeout(/\.id\?/.test(url) ? 5000 : 60000) }); return { status: r.status, bytes: Buffer.from(await r.arrayBuffer()) }; },
  });
  files = play.files;
  if (process.env.KOOP_FILES === '0') return; // 비교 시험: 웹처럼 모두 주소에서 받는다
  if (files.chosen || process.env.KOOP_PLAY) play.prime();
  session.defaultSession.protocol.handle(new URL(GAME).protocol.slice(0, -1), async request => {
    const document = request.mode === 'navigate' || request.destination === 'document' || request.headers.get('sec-fetch-dest') === 'document';
    const got = request.method === 'GET' && await play.answer(request.url, document).catch(() => null);
    if (!got) return direct(request);
    let { status, bytes, name } = got;
    const headers = { 'content-type': TYPES[name.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes' };
    const range = status === 200 && /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') || '');
    if (range && +range[1] < bytes.length) {
      const all = bytes.length, end = Math.min(range[2] ? +range[2] : all - 1, all - 1);
      bytes = bytes.subarray(+range[1], end + 1); status = 206; headers['content-range'] = `bytes ${range[1]}-${end}/${all}`;
    }
    headers['content-length'] = String(bytes.length);
    return new Response(bytes, { status, headers });
  });
}
// 파일 화면(ui/packs.html)이 부르는 일. 게임 페이지에서 온 요청은 받지 않는다.
ipcMain.handle('koop:files', async (e, what, arg) => {
  if (e.senderFrame?.url !== pathToFileURL(PACKS_PAGE).href || e.senderFrame !== e.sender.mainFrame) return null;
  const playing = e.sender === manager?.webContents;
  if (what === 'state') { await files.ready; if (!files.list) await files.refresh(); }
  else if (what === 'get') { await files.pause(); await files.choose(String(arg)); files.sync(playing ? play.lanes : 16); }
  else if (what === 'choose') await files.choose(String(arg));
  else if (what === 'pause') await files.pause();
  else if (what === 'remove') await files.remove(arg);
  else if (what === 'play' || what === 'country') {
    if (what === 'country') {
      if (!files.list) return null;
      await files.country();
    }
    if (!files.chosen) await files.choose([]);
    if (playing) {
      if (what === 'country') files.sync(play.lanes);
      manager?.close();
    } else win.loadURL(GAME);
    return null;
  }
  await files.prepareProgress();
  return { ...files.state(), app: 'desktop', playing };
});
// Opening the file manager during a trip must not navigate away from the
// player's canvas, rebuild the city or lose an unfinished transaction.
let manager = null;
function showPacks() {
  if (!win || win.isDestroyed()) return;
  if (manager) { manager.focus(); return; }
  if (!win.webContents.getURL().startsWith(BASE)) return win.loadFile(PACKS_PAGE);
  manager = new BrowserWindow({
    parent: win, width: 980, height: 670, minWidth: 860, minHeight: 500,
    backgroundColor: '#080b10', title: 'KO-OP', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  manager.setMenu(null);
  manager.webContents.setWindowOpenHandler(() => ({ action:'deny' }));
  manager.webContents.on('will-navigate', e => e.preventDefault());
  manager.on('closed', () => { manager = null; });
  manager.loadFile(PACKS_PAGE);
}

let win = null, recorder, panel;
function isGame(url) {
  const page = url.split(/[?#]/, 1)[0];
  return page === BASE || page === BASE + 'index.html';
}
function open() {
  win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 540,
    backgroundColor: '#080b10', title: 'KO-OP', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      additionalArguments: ['--koop-game=' + BASE],
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      backgroundThrottling: false, spellcheck: false, v8CacheOptions: 'bypassHeatCheck',
    },
  });
  win.once('ready-to-show', () => win.show());
  recorder.attach(win);
  const ua = `${win.webContents.getUserAgent().replace(/ Electron\/\S+| koop-desktop\/\S+/g, '')} KOOPApp/${app.getVersion()} (desktop; ${process.platform})`;
  win.webContents.setUserAgent(ua);
  // 다른 사이트 링크는 기본 브라우저로 연다
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('file:')) return;
    if (new URL(url).origin !== ORIGIN) { e.preventDefault(); shell.openExternal(url); }
  });
  // 인터넷이 없거나 서버가 안 열리면 안내 화면, 다시 시도 버튼은 게임 주소로 돌아간다
  win.webContents.on('did-fail-load', (_e, code, _d, url, main) => {
    if (main && code !== -3) win.loadFile(path.join(__dirname, 'offline.html'), { query: { u: GAME } });
  });
  win.webContents.on('did-start-navigation', ({url, isMainFrame, isSameDocument}) => {
    if (isMainFrame && !isSameDocument) panel?.reset();
    if (isMainFrame && !isSameDocument && url.startsWith(BASE) && process.env.KOOP_FILES !== '0') play.prime();
  });
  win.webContents.on('did-finish-load', () => {
    const contents = win.webContents;
    if (!isGame(contents.getURL())) return;
    play.background();
    // Fixed app source only, no values from a URL or IPC. Import the same
    // module as ui/menu.js in Chromium, never in the privileged process.
    const enough = panel.enough;
    contents.executeJavaScript(`(() => {
      let street;
      try { street = ${streetScript(enough)}; } catch {}
      try { ${startScript(app.getGPUFeatureStatus().webgl)} } catch {}
      return import(new URL('lib/frame-guard.js', location.href).href)
        .then(({frameGuard}) => {
          if (typeof frameGuard === 'function') (${desktopPicture})(frameGuard, window, (${desktopDetail})(window, ${panel.detail}, ${enough}), street);
        });
    })()`)
      .catch(error => { if (process.env.KOOP_LOG) console.warn('Desktop graphics:', error.message); });
  });
  // 메모리가 모자라 게임 화면이 죽으면 빈 창만 남았다. 다시 불러오면 게임이 있던 자리에서 잇는다(index.html의 koop.run).
  // 10분 안에 네 번째면 고리를 끊고 안내 화면에서 기다린다.
  let deaths = [];
  win.webContents.on('render-process-gone', (_e, { reason }) => {
    if (reason === 'clean-exit' || !win || win.isDestroyed()) return;
    const now = Date.now();
    deaths = [...deaths.filter(t => now - t < 6e5), now];
    if (deaths.length > 3) win.loadFile(path.join(__dirname, 'offline.html'), { query: { u: GAME, why: 'closed' } });
    else win.webContents.reload();
  });
  // 처음에는 파일 화면, 그다음부터는 바로 게임. 바뀐 파일은 뒤에서 받는다.
  if (files.chosen || process.env.KOOP_PLAY) win.loadURL(GAME); else showPacks();
}

ipcMain.on('koop:fullscreen', () => win && win.setFullScreen(!win.isFullScreen()));
ipcMain.on('koop:street', (event, shown) => {
  if (event.sender !== win?.webContents || event.senderFrame !== event.sender.mainFrame ||
      !event.senderFrame?.url.startsWith(BASE)) return;
  if (shown === 'stall') play.stall();
  else if (shown === 'busy') play.busy();
  else if (shown) play.shown(); else play.street();
});

const T = { ko: ['보기', '전체 화면', '다시 불러오기', '개발자 도구', '종료', '게임 파일...'], en: ['View', 'Toggle Full Screen', 'Reload', 'Developer Tools', 'Quit', 'Game Files...'] };
app.whenReady().then(() => {
  const L = T[app.getLocale().startsWith('ko') ? 'ko' : 'en'];
  const updates = desktopUpdates({ app, dialog, shell, game:() => win, ko:L === T.ko, changed:() => menu() });
  recorder = videos(() => win, isGame, L === T.ko, active => {
    play?.recording(active);
    updates.recording(active);
    const update = Menu.getApplicationMenu()?.getMenuItemById('koop-update');
    if (active && update) update.enabled = false;
    if (win && !win.isDestroyed() && isGame(win.webContents.getURL())) win.webContents.send('koop:recording', active);
  }, () => play?.busy());
  panel = desktopPanel(() => win, isGame, L === T.ko);
  const menu = () => Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { role: 'editMenu' },
    { label: L[0] + (updates.badge ? ' (' + updates.badge + ')' : ''), submenu: [
      { label: L[1], accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11', click: () => win && win.setFullScreen(!win.isFullScreen()) },
      { label: L[2], accelerator: 'CmdOrCtrl+R', click: () => win && win.loadURL(GAME) },
      { label: L[5], click: showPacks },
      ...updates.menu,
      panel.menu,
      ...recorder.menu,
      { label: L[3], accelerator: 'CmdOrCtrl+Alt+I', click: () => win && win.webContents.toggleDevTools() },
      ...(process.platform === 'darwin' ? [] : [{ type: 'separator' }, { label: L[4], role: 'quit' }]),
    ] },
  ]));
  menu();
  // 게임이 쓰는 권한만 허용 (마이크, 카메라, 위치는 쓰지 않음)
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(['fullscreen', 'pointerLock', 'clipboard-sanitized-write'].includes(perm) && wc.getURL().startsWith(ORIGIN)));
  serveFiles();
  open();
  updates.start();
  app.on('before-quit', () => updates.close());
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) open(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
