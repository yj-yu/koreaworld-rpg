// 게임 페이지에 앱 정보만 넘긴다 (Node 기능은 넘기지 않음)
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('koopDesktop', {
  version: process.env.KOOP_APP_VERSION || '',
  platform: process.platform,
  toggleFullscreen: () => ipcRenderer.send('koop:fullscreen'),
});
// 파일 화면에만: 받을 팩 고르기, 진행 상황
if (location.protocol === 'file:') contextBridge.exposeInMainWorld('koopFiles', { call: (what, arg) => ipcRenderer.invoke('koop:files', what, arg).then(JSON.stringify) });
