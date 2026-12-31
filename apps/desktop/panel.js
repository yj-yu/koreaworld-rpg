// This window and its bridge are installed files. A page served by the
// game can supply scene descriptions, never install or start a model.
const { app, BrowserWindow, ipcMain } = require('electron');
const { readFileSync } = require('node:fs');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { localAi } = require('./local-ai.js');
const { sense } = require('./street.js');
const { scene, conversation } = require('./dialogue.js');
const file = path.join(__dirname, 'pc.html');
const url = pathToFileURL(file).href;

function desktopPanel(game, isGame, ko) {
  const settings = path.join(app.getPath('userData'), 'pc-options.json');
  const ai = localAi(path.join(app.getPath('userData'), 'ai'));
  let enabled = true, panel;
  try { enabled = JSON.parse(readFileSync(settings, 'utf8')).detail !== false; } catch {}
  const enough = () => os.totalmem() >= 7.5 * 1024 ** 3 && os.availableParallelism() >= 4 && os.freemem() > 1024 ** 3;
  function page() {
    const w = game();
    if (w && !w.isDestroyed() && isGame(w.webContents.getURL())) return w.webContents;
  }
  async function readScene(prompt = false) {
    const wc = page();
    if (!wc) return {};
    return wc.executeJavaScript('(' + scene + ')(' + (prompt ? sense : 'null') + ')').catch(() => ({}));
  }
  const chat = conversation(ai, readScene, ko);
  ipcMain.handle('koop:pc', async (e, action, id, value) => {
    if (e.sender !== panel?.webContents || e.senderFrame !== e.sender.mainFrame || e.senderFrame?.url !== url) return;
    if (action === 'state') {
      const [s, a] = await Promise.all([readScene(), ai.state()]);
      return { ko, enabled, scene:chat.sync(s), ai:a };
    }
    if (action === 'detail' && typeof id === 'boolean') {
      await fs.writeFile(settings, JSON.stringify({detail:id}), {mode:0o600});
      enabled = id;
      await page()?.executeJavaScript("window.dispatchEvent(new Event('koop:detail-" + (id ? 'on' : 'off') + "'))").catch(() => {});
      return;
    }
    if (action === 'cancel') { chat.cancel(); return; }
    if (action === 'reset') { chat.reset(); ai.unload(); return; }
    if (id !== 'small' && id !== 'large') return;
    if (action === 'prepare') { ai.prepare(id); return; }
    if (action === 'chat') return chat.ask(e.sender, id, value);
    if (action === 'install' || action === 'remove') { chat.reset(); await ai.run(action, id); }
  });
  function show() {
    const parent = game();
    if (!parent || parent.isDestroyed()) return;
    if (panel) { panel.show(); panel.focus(); return; }
    panel = new BrowserWindow({
      parent, width:870, height:630, minWidth:740, minHeight:540, show:false,
      backgroundColor:'#0b1019', title:ko ? 'KO-OP PC 설정' : 'KO-OP PC settings',
      webPreferences:{ preload:path.join(__dirname, 'panel-preload.js'), sandbox:true, contextIsolation:true, nodeIntegration:false },
    });
    panel.setMenu(null);
    panel.webContents.setWindowOpenHandler(() => ({action:'deny'}));
    panel.webContents.on('will-navigate', e => e.preventDefault());
    panel.once('ready-to-show', () => panel?.show());
    panel.once('closed', () => { chat.reset(); ai.unload(); panel = null; });
    panel.loadFile(file);
  }
  app.on('before-quit', () => ai.close());
  return {
    reset:chat.reset,
    menu:{ label:ko ? 'PC 설정 및 로컬 AI...' : 'PC settings and local AI...', accelerator:'F8', click:show },
    get detail() { return enabled; }, get enough() { return enough(); },
  };
}
module.exports = { desktopPanel };
