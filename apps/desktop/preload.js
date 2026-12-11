// 게임 페이지에 앱 정보만 넘긴다 (Node 기능은 넘기지 않음)
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('koopDesktop', {
  version: process.env.KOOP_APP_VERSION || '',
  platform: process.platform,
  toggleFullscreen: () => ipcRenderer.send('koop:fullscreen'),
});
