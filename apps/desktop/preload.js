// 게임 페이지에 앱 정보만 넘긴다 (Node 기능은 넘기지 않음)
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('koopDesktop', {
  version: process.env.KOOP_APP_VERSION || '',
  platform: process.platform,
  toggleFullscreen: () => ipcRenderer.send('koop:fullscreen'),
});
// 파일 화면에만: 받을 팩 고르기, 진행 상황
if (location.protocol === 'file:') contextBridge.exposeInMainWorld('koopFiles', { call: (what, arg) => ipcRenderer.invoke('koop:files', what, arg).then(JSON.stringify) });

let status, clear;
ipcRenderer.on('koop:video-status', (_e, text) => {
  clearTimeout(clear);
  status?.remove();
  if (!text || !document.body) return;
  status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;pointer-events:none;padding:6px 12px;border-radius:8px;background:#111925ef;color:white;font:600 14px/1.45 system-ui,sans-serif';
  status.textContent = text;
  document.body.append(status);
  clear = setTimeout(() => status.remove(), 4500);
});

// The title can stay up for minutes. Yield the pack queue again when the
// player actually enters the city. No polling, player data or new page API.
if (process.isMainFrame && /^https?:$/.test(location.protocol)) {
  // On a fast local restore traffic can capture its hooks before load.
  // Keep that object alive and neutral until the PC layer is ready.
  const prefix = '--koop-game=';
  const base = process.argv.find(value => value.startsWith(prefix))?.slice(prefix.length);
  const url = location.href.split(/[?#]/, 1)[0];
  if (base && (url === base || url === base + 'index.html')) {
    contextBridge.executeInMainWorld({ func:() => {
      globalThis.__koopDetail ??= {
        desktopPending:true, count:(_kind, n) => n, frame() {}, approach:(_car, speed) => speed,
      };
    } });
  }
  ipcRenderer.on('koop:recording', (_e, active) => dispatchEvent(new Event(active ? 'koop:recording-on' : 'koop:recording-off')));
  let lastBusy = -Infinity;
  let lastStall = -Infinity;
  addEventListener('koop:stall', () => {
    const now = performance.now();
    if (now - lastStall < 4000) return;
    lastStall = now;
    ipcRenderer.send('koop:street', 'stall');
  });
  addEventListener('koop:busy', () => {
    const now = performance.now();
    if (now - lastBusy < 1500) return;
    lastBusy = now;
    ipcRenderer.send('koop:street', 'busy');
  });
  addEventListener('DOMContentLoaded', () => {
    const cover = document.getElementById('loading');
    if (!cover || cover.style.display === 'none') return;
    const entering = () => ipcRenderer.send('koop:street', false);
    document.getElementById('start')?.addEventListener('click', entering, { once:true, capture:true });
    const observer = new MutationObserver(() => {
      if (cover.style.display === 'none') {
        observer.disconnect();
        ipcRenderer.send('koop:street', true);
      }
    });
    observer.observe(cover, { attributes:true, attributeFilter:['style'] });
  }, { once:true });
}
