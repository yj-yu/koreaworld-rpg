const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pc', {
  call:(action, id, text) => ipcRenderer.invoke('koop:pc', action, id, text),
  onWords:fn => { ipcRenderer.on('koop:words', (_e, words) => fn(words)); },
});
