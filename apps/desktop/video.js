// Only an explicit menu action creates the recorder. Its private session
// is allowed to see one game tab. No monitor, system mix or microphone.
const { app, WebContentsView, ipcMain, shell } = require('electron');
const { availableParallelism } = require('node:os');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { webmWriter, packetWriter } = require('./webm.js');
const { captureLoad, capturePlan, capturePace } = require('./capture.js');
const file = path.join(__dirname, 'recorder.html');
const local = pathToFileURL(file).href;
const reserve = 512 * 1024 * 1024;
const folder = () => path.join(app.getPath('videos'), 'KO-OP');
const space = async () => { const s = await fs.statfs(folder()); return s.bavail * s.bsize; };

async function load(j, w) {
  // Never queue probes behind a blocked game thread.
  if (j.sampling || w.isDestroyed() || w.webContents.isDestroyed()) return 'slow';
  j.sampling = true;
  let timeout;
  try {
    return await Promise.race([
      w.webContents.executeJavaScript('(' + captureLoad + ')()')
        .catch(() => 'slow').finally(() => { j.sampling = false; }),
      new Promise(resolve => { timeout = setTimeout(() => resolve('slow'), 350); }),
    ]);
  } finally { clearTimeout(timeout); }
}

// The timer lives in the recorder itself, above the game surface. Capturing
// the game's WebFrameMain excludes this control at every window size.
function placeRecorder(w, view) {
  view.setBackgroundColor('#00000000');
  view.setVisible(false);
  const resize = () => {
    const [width] = w.getContentSize();
    view.setBounds({ x:Math.max(0, Math.round((width - 154) / 2)), y:10, width:154, height:32 });
  };
  resize();
  w.contentView.addChildView(view);
  w.on('resize', resize);
  return () => {
    w.removeListener('resize', resize);
    if (!w.isDestroyed()) {
      w.contentView.removeChildView(view);
      if (w.isFocused() && !w.webContents.isDestroyed()) w.webContents.focus();
    }
    if (!view.webContents.isDestroyed()) view.webContents.close();
  };
}

function videos(game, isGame, ko, recording, busy) {
  const name = ko ? '게임 영상 녹화' : 'Record gameplay';
  const error = ko ? '녹화에 실패했습니다' : 'Recording failed';
  const low = ko ? '저장 공간이 부족합니다' : 'Low disk space';
  let job, item;
  function status(text) {
    const w = game();
    if (!w || w.isDestroyed()) return;
    w.setTitle(text ? 'KO-OP | ' + text : 'KO-OP');
    if (!w.webContents.isDestroyed()) w.webContents.send('koop:video-status', job ? '' : text);
  }
  async function finish(j, reason) {
    if (j.done) return j.finished;
    j.done = true;
    clearTimeout(j.watch);
    clearInterval(j.check);
    clearInterval(j.monitor);
    try {
      await j.tail;
      await j.writer?.finish(performance.now() - j.started);
      await j.out?.sync();
    } catch { reason = error; }
    finally {
      await j.out?.close().catch(() => { reason = error; });
      if (j.out && !j.bytes) await fs.unlink(j.path).catch(() => {});
      try {
        j.session?.setDisplayMediaRequestHandler(null);
        j.detach?.();
      } catch { reason = error; }
      recording(false);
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
      if (j.ready && !j.rec.webContents.isDestroyed()) j.rec.webContents.send('koop:video-stop');
      clearTimeout(j.watch);
      j.watch = setTimeout(() => finish(j, error), 10000);
    }
    return j.finished;
  }
  const trusted = (e, j) => j && !j.done && e.sender === j.rec?.webContents &&
    e.senderFrame === e.sender.mainFrame && e.senderFrame?.url === local;
  function adjust(j, state) {
    if (!j.ready || j.stopping || j.done || j.rec.webContents.isDestroyed()) return;
    const fps = j.pace(state);
    if (fps < j.fps || state === 'backlog' || state === 'slow') busy();
    if (fps === j.fps) return;
    j.fps = fps;
    j.rec.webContents.send('koop:video-rate', fps);
  }
  ipcMain.on('koop:video-backlog', e => {
    if (trusted(e, job)) adjust(job, 'backlog');
  });
  ipcMain.handle('koop:video-open', async (e, config) => {
    const j = job;
    if (!trusted(e, j) || j.path || j.stopping) return false;
    const mode = config ? j.plan.choices.find(c => c.fps === config.fps &&
      config.width <= c.width && config.height <= c.height) : j.plan.fallback;
    if (!mode) return false;
    const ext = config?.codec === 'h264' ? '.mkv' : '.webm';
    j.path = path.join(folder(), 'KO-OP-' + new Date().toISOString().replace(/[:.]/g, '-') + ext);
    j.tail = j.tail.then(async () => {
      j.out = await fs.open(j.path, 'wx');
      j.packets = !!config;
      j.writer = config ? packetWriter(j.out, config) : webmWriter(j.out, mode.fps);
      j.pace = capturePace(mode.fps);
      j.fps = mode.fps;
      j.started = performance.now();
    });
    await j.tail;
    return !j.done && !j.stopping;
  });
  ipcMain.handle('koop:video-part', async (e, bytes) => {
    const j = job;
    if (!trusted(e, j) || !j.writer) return false;
    const size = j.packets ? Array.isArray(bytes) && bytes.length <= 512 &&
      bytes.reduce((n, p) => n + p?.bytes?.byteLength, 0) : bytes instanceof Uint8Array && bytes.length;
    if (!(size > 0 && size <= 16 * 1024 * 1024)) return false;
    j.tail = j.tail.then(async () => { await j.writer.write(bytes); j.bytes += size; });
    try { await j.tail; return true; } catch { stop(error); return false; }
  });
  ipcMain.on('koop:video-end', (e, ok, slow) => {
    if (trusted(e, job)) void finish(job, !ok ? error : slow ? (ko ? '저장 속도가 느려 멈췄습니다' : 'Stopped due to slow disk') : '');
  });

  async function start(w) {
    const { promise, resolve } = Promise.withResolvers();
    const j = job = { finished:promise, release:resolve, bytes:0, tail:Promise.resolve() };
    recording(true);
    const source = w.webContents.mainFrame;
    j.watch = setTimeout(() => finish(j, error), 20000);
    try {
      const [state] = await Promise.all([load(j, w), fs.mkdir(folder(), {recursive:true})]);
      j.plan = capturePlan(app.getGPUFeatureStatus(), availableParallelism(), state);
      if (await space() < reserve) return finish(j, low);
      if (j.done || j.stopping) return finish(j);
      const rec = j.rec = new WebContentsView({ webPreferences:{
        partition:'koop-video', backgroundThrottling:false, sandbox:true, contextIsolation:true, nodeIntegration:false,
        preload:path.join(__dirname, 'recorder.js'),
      } });
      const wc = rec.webContents;
      j.detach = placeRecorder(w, rec);
      j.session = wc.session;
      wc.setWindowOpenHandler(() => ({ action:'deny' }));
      wc.on('will-navigate', e => e.preventDefault());
      wc.on('render-process-gone', () => finish(j, error));
      wc.once('destroyed', () => { if (!j.done) void finish(j, error); });
      let granted = false;
      wc.session.setDisplayMediaRequestHandler((request, grant) => {
        if (granted || job !== j || j.stopping || w.isDestroyed() || wc.isDestroyed() ||
            request.frame !== wc.mainFrame || wc.getURL() !== local || !request.videoRequested ||
            source !== w.webContents.mainFrame || !isGame(source.url)) return grant(null);
        granted = true;
        grant({ video:source, audio:source, enableLocalEcho:true });
      });
      await wc.loadFile(file);
      if (j.stopping || j.done) return finish(j);
      status('');
      await wc.executeJavaScript(`window.captureGame(${JSON.stringify(j.plan)}, ${!!ko})`, true);
      if (j.done) return;
      j.ready = true;
      if (j.stopping) return wc.send('koop:video-stop');
      clearTimeout(j.watch);
      rec.setVisible(true);
      status(ko ? '녹화 중   F9 종료' : 'Recording   F9 to stop');
      j.monitor = setInterval(async () => adjust(j, await load(j, w)), 2000);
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
