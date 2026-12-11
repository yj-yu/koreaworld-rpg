// KO-OP 맥/PC 앱. 게임 본체는 웹 주소에서 불러오므로 main에 푸시하면 앱도 다음 실행에 같은 버전이 된다.
// 앱이 웹보다 나은 점: GPU 차단 목록 무시와 외장 GPU 우선, 큰 디스크 캐시(두 번째 실행부터 빨리 뜸),
// 최고화질 단계(UA의 KOOPApp 표시를 보고 게임이 켬), 전체 화면 창.
const { app, BrowserWindow, shell, ipcMain, Menu, session } = require('electron');
const path = require('node:path');

const GAME = process.env.KOOP_URL || 'https://yj-yu.github.io/koreaworld-rpg/';
const ORIGIN = new URL(GAME).origin;
process.env.KOOP_APP_VERSION = app.getVersion();

app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('disk-cache-size', String(4 * 1024 ** 3));
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let win = null;
function open() {
  win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 540,
    backgroundColor: '#080b10', title: 'KO-OP', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      backgroundThrottling: false, spellcheck: false,
    },
  });
  win.once('ready-to-show', () => win.show());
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
  win.loadURL(GAME);
}

ipcMain.on('koop:fullscreen', () => win && win.setFullScreen(!win.isFullScreen()));

const T = { ko: ['보기', '전체 화면', '다시 불러오기', '개발자 도구', '종료'], en: ['View', 'Toggle Full Screen', 'Reload', 'Developer Tools', 'Quit'] };
app.whenReady().then(() => {
  const L = T[app.getLocale().startsWith('ko') ? 'ko' : 'en'];
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { role: 'editMenu' },
    { label: L[0], submenu: [
      { label: L[1], accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11', click: () => win && win.setFullScreen(!win.isFullScreen()) },
      { label: L[2], accelerator: 'CmdOrCtrl+R', click: () => win && win.loadURL(GAME) },
      { label: L[3], accelerator: 'CmdOrCtrl+Alt+I', click: () => win && win.webContents.toggleDevTools() },
      ...(process.platform === 'darwin' ? [] : [{ type: 'separator' }, { label: L[4], role: 'quit' }]),
    ] },
  ]));
  // 게임이 쓰는 권한만 허용 (마이크, 카메라, 위치는 쓰지 않음)
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(['fullscreen', 'pointerLock', 'clipboard-sanitized-write'].includes(perm) && wc.getURL().startsWith(ORIGIN)));
  open();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) open(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
