// Only an explicit menu action creates the recorder. Its private session
// is allowed to see one game tab. No monitor, system mix or microphone.
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { webmWriter } = require('./webm.js');
const file = path.join(__dirname, 'recorder.html');
const local = pathToFileURL(file).href;
const reserve = 512 * 1024 * 1024;
const folder = () => path.join(app.getPath('videos'), 'KO-OP');
const space = async () => { const s = await fs.statfs(folder()); return s.bavail * s.bsize; };

function videos(game, isGame, ko) {
  const name = ko ? '게임 영상 녹화' : 'Record gameplay';
  const error = ko ? '녹화에 실패했습니다' : 'Recording failed';
  const low = ko ? '저장 공간이 부족합니다' : 'Low disk space';
  let job, item;
  function status(text) {
    const w = game();
    if (!w || w.isDestroyed()) return;
    w.setTitle(text ? 'KO-OP | ' + text : 'KO-OP');
    if (!w.webContents.isDestroyed()) w.webContents.send('koop:video-status', text, !!job);
  }
  async function finish(j, reason) {
    if (j.done) return j.finished;
    j.done = true;
    clearTimeout(j.watch);
    clearInterval(j.check);
    try {
      await j.tail;
      await j.writer?.finish(performance.now() - j.started);
      await j.out?.sync();
    } catch { reason = error; }
    finally {
      await j.out?.close().catch(() => { reason = error; });
      if (j.out && !j.bytes) await fs.unlink(j.path).catch(() => {});
      j.session?.setDisplayMediaRequestHandler(null);
      if (j.rec && !j.rec.isDestroyed()) j.rec.destroy();
      job = null;
      if (item) item.checked = false;
      const saved = j.bytes ? (ko ? '저장됨 ' : 'Saved ') + path.basename(j.path) : '';
      status([reason || j.reason, saved].filter(Boolean).join('  ') || error);
      j.release();
    }
  }
  function stop(reason) {
    const j = job;
    if (!j) return;
    if (!j.stopping && !j.done) {
      j.stopping = true;
      j.reason = reason;
      if (j.ready) j.rec.webContents.send('koop:video-stop');
      clearTimeout(j.watch);
      j.watch = setTimeout(() => finish(j, error), 10000);
    }
    return j.finished;
  }
  const trusted = (e, j) => j && !j.done && e.sender === j.rec?.webContents &&
    e.senderFrame === e.sender.mainFrame && e.senderFrame?.url === local;
  ipcMain.handle('koop:video-part', async (e, bytes) => {
    const j = job;
    if (!trusted(e, j) || !(bytes instanceof Uint8Array) || bytes.length > 16 * 1024 * 1024) return false;
    j.tail = j.tail.then(async () => { await j.writer.write(bytes); j.bytes += bytes.length; });
    try { await j.tail; return true; } catch { stop(error); return false; }
  });
  ipcMain.on('koop:video-end', (e, ok, slow) => {
    if (trusted(e, job)) void finish(job, !ok ? error : slow ? (ko ? '저장 속도가 느려 멈췄습니다' : 'Stopped due to slow disk') : '');
  });

  async function start(w) {
    const { promise, resolve } = Promise.withResolvers();
    const j = job = { finished:promise, release:resolve, bytes:0, tail:Promise.resolve() };
    const source = w.webContents.mainFrame;
    j.watch = setTimeout(() => finish(j, error), 20000);
    try {
      await fs.mkdir(folder(), {recursive:true});
      if (await space() < reserve) return finish(j, low);
      if (j.done || j.stopping) return finish(j);
      j.path = path.join(folder(), 'KO-OP-' + new Date().toISOString().replace(/[:.]/g, '-') + '.webm');
      j.out = await fs.open(j.path, 'wx');
      if (j.done) { await j.out.close(); await fs.unlink(j.path); return; }
      j.writer = webmWriter(j.out);
      if (j.stopping) return finish(j);
      const rec = j.rec = new BrowserWindow({ show:false, webPreferences:{
        partition:'koop-video', backgroundThrottling:false, sandbox:true, contextIsolation:true, nodeIntegration:false,
        preload:path.join(__dirname, 'recorder.js'),
      } });
      const wc = rec.webContents;
      j.session = wc.session;
      wc.setWindowOpenHandler(() => ({ action:'deny' }));
      wc.on('will-navigate', e => e.preventDefault());
      wc.on('render-process-gone', () => finish(j, error));
      let granted = false;
      wc.session.setDisplayMediaRequestHandler((request, grant) => {
        if (granted || job !== j || j.stopping || w.isDestroyed() || wc.isDestroyed() ||
            request.frame !== wc.mainFrame || wc.getURL() !== local || !request.videoRequested ||
            source !== w.webContents.mainFrame || !isGame(source.url)) return grant(null);
        granted = true;
        grant({ video:source, audio:source, enableLocalEcho:true });
      });
      await rec.loadFile(file);
      if (j.stopping || j.done) return finish(j);
      j.started = performance.now();
      await wc.executeJavaScript('window.captureGame()', true);
      if (j.done) return;
      j.ready = true;
      if (j.stopping) return wc.send('koop:video-stop');
      clearTimeout(j.watch);
      status(ko ? '녹화 중   F9 종료' : 'Recording   F9 to stop');
      j.check = setInterval(async () => {
        try { if (await space() < reserve && job === j) stop(low); }
        catch { if (job === j) stop(error); }
      }, 5000);
    } catch (e) {
      if (process.env.KOOP_LOG) console.error('Recorder', e.message);
      await finish(j, error);
    }
  }
  function attach(w) {
    w.on('close', event => {
      if (!job) return;
      event.preventDefault();
      stop().then(() => { if (!w.isDestroyed()) w.close(); });
    });
    w.webContents.on('did-start-navigation', ({isMainFrame, isSameDocument}) => {
      if (isMainFrame && !isSameDocument) stop();
    });
    w.webContents.on('render-process-gone', () => stop(error));
  }
  const menu = [
    { label:name, type:'checkbox', accelerator:'F9', click:entry => {
      item = entry;
      if (job) { stop(); return; }
      const w = game();
      if (!w || w.isDestroyed() || !isGame(w.webContents.getURL())) {
        item.checked = false;
        status(ko ? '게임을 먼저 시작해 주세요' : 'Start the game first');
        return;
      }
      void start(w);
    } },
    { label:ko ? '녹화 폴더 열기' : 'Open recordings', click:async () => {
      try { await fs.mkdir(folder(), { recursive:true }); if (await shell.openPath(folder())) status(error); }
      catch { status(error); }
    } },
  ];
  return { menu, attach };
}
module.exports = { videos };
