// Native menu only. No web or game IPC can start a check, download or install.
const fs = require('node:fs/promises');
const path = require('node:path');
const { download } = require('./download.js');
const { installerName } = require('./update-blocks.js');
const { releaseRequest, check, prepare, space, verified, tidy, interval } = require('./update-source.js');

function desktopUpdates({ app, dialog, shell, game, ko, changed, platform = process.platform,
  arch = process.arch, request = releaseRequest() }) {
  const current = app.getVersion();
  const supported = !!installerName(current, platform, arch);
  const dir = path.join(app.getPath('userData'), 'updates');
  const options = { dir, downloads:app.getPath('downloads'), current, platform, arch };
  const t = (kr, en) => ko ? kr : en;
  const mb = n => (Math.ceil(n / 10000) / 100).toLocaleString(ko ? 'ko' : 'en') + ' MB';
  const later = t('나중에', 'Later');
  const title = t('KO-OP 앱 업데이트', 'KO-OP app update');
  const win = () => {
    const w = game();
    if (w && !w.isDestroyed()) return w;
  };
  let state = 'idle', version, job, recording = false, closed = false, first, periodic;
  let background = false, requested = false;
  const set = next => {
    state = next;
    if (!closed && !recording) changed();
  };
  async function ask(message, detail, buttons = [t('확인', 'OK')]) {
    const w = win();
    if (!w || recording || closed) return -1;
    const result = await dialog.showMessageBox(w, { title, message, detail, buttons, type:'info',
      defaultId:buttons.length - 1, cancelId:buttons.length - 1, noLink:true });
    return w === win() && !recording && !closed ? result.response : -1;
  }
  async function install(file, setup, signal) {
    set('ready');
    const windows = platform === 'win32';
    const zip = platform === 'darwin' && setup.name.endsWith('.zip');
    const button = windows ? t('종료하고 설치', 'Quit and install') : t('설치 파일 열기', 'Open disk image');
    const reveal = zip ? t('Finder에서 보기', 'Show in Finder') : t('폴더에서 보기', 'Show in folder');
    const detail = zip ?
      t('Finder에서 ZIP을 열고 게임을 종료하세요. 압축을 푼 KO-OP을 응용 프로그램으로 옮겨 교체하세요. ZIP은 다음 업데이트에 다시 씁니다.',
        'Open the ZIP in Finder and quit the game. Move the extracted KO-OP into Applications and replace the old app. Keep the ZIP for the next update.') :
      windows ? t('진행 내용을 저장했는지 확인하세요. 설치를 시작하면 게임이 종료됩니다.',
        'Save your progress first. Starting setup closes the game.') :
        t('다운로드한 디스크 이미지를 열고 게임을 종료한 뒤 응용 프로그램의 KO-OP을 교체하세요.',
          'Open the disk image, quit the game and replace KO-OP in Applications.');
    const choice = await ask(t('설치 준비 완료', 'Ready to install') + '   ' + version, detail,
      zip ? [reveal, later] : [button, reveal, later]);
    if (choice !== 0 && (zip || choice !== 1)) return;
    if (!await verified(file, setup, signal)) throw Error('integrity');
    signal.throwIfAborted();
    if (recording || !win() || closed) return;
    if (zip || choice === 1) return shell.showItemInFolder(file);
    if (await shell.openPath(file)) throw Error('open');
    if (windows) app.quit();
  }

  async function offer(release, signal) {
    const { setup } = release;
    const zip = platform === 'darwin' && setup.name.endsWith('.zip');
    let chosen;
    while (true) {
      signal.throwIfAborted();
      const plan = await prepare(request, options, release, signal, chosen);
      signal.throwIfAborted();
      if (plan.ready) return install(plan.file, setup, signal);
      const size = mb(plan.receive);
      const details = [(zip ? 'Mac ZIP ' : t('설치 파일 ', 'Installer ')) + mb(setup.size)];
      if (plan.reuse) details.push(t('이전 파일에서 재사용 ', 'Reuse from disk ') + mb(plan.reuse));
      if (plan.offset) details.push(t('이미 준비됨 ', 'Already staged ') + mb(plan.offset));
      if (chosen === false) details.push(t('서버가 구간 요청을 지원하지 않아 전체 파일을 받아야 합니다.',
        'This server requires a full download.'));
      else if (plan.canChoose) details.push(t('이전 설치 파일을 선택하면 다운로드를 줄일 수 있습니다.',
        'Choose an earlier installer to reduce the download.'));
      details.push(t('게임 중에도 받을 수 있습니다. 설치할 때 다시 확인합니다.',
        'Keep playing while it downloads. Installation needs your confirmation.'));
      const buttons = [t('받기 ', 'Download ') + size];
      if (plan.canChoose) buttons.push(zip ? t('이전 Mac ZIP 선택', 'Choose old Mac ZIP') : t('이전 설치 파일 선택', 'Choose old installer'));
      buttons.push(later);
      const choice = await ask('KO-OP   ' + current + ' → ' + version, details.join('\n'), buttons);
      if (choice === 1 && plan.canChoose) {
        const result = await dialog.showOpenDialog(win(), { properties:['openFile'],
          filters:[{ name:'KO-OP', extensions:[path.extname(setup.name).slice(1)] }] });
        if (result.canceled || !result.filePaths[0]) return;
        chosen = result.filePaths[0];
        continue;
      }
      if (choice !== 0) return;
      signal.throwIfAborted();
      await tidy(options, plan.part);
      const missing = await space(dir, setup, plan, platform);
      if (missing) {
        await ask(t('저장 공간 부족', 'Low disk space'), t('필요한 추가 공간 ', 'Free up ') + mb(missing));
        return;
      }
      set('downloading');
      let percent = -1;
      try {
        await download(request, plan.file, setup, signal, n => {
          const value = Math.floor(n * 100 / setup.size);
          if (value !== percent) win()?.setProgressBar((percent = value) / 100);
        }, plan);
      } catch (error) {
        if (error.message !== 'range') throw error;
        chosen = false;
        set('checking');
        continue;
      } finally { win()?.setProgressBar(-1); }
      // No modal at the finish line. The player may still be driving.
      set('ready');
      return;
    }
  }

  async function run(automatic) {
    if (!supported || !win() || recording || closed) return;
    if (job) {
      if (!automatic && background) { requested = true; job.abort(); }
      else if (!automatic && state === 'downloading') job.abort();
      return;
    }
    background = automatic;
    const controller = job = new AbortController();
    const { signal } = controller;
    let locked = false;
    try {
      if (!automatic) {
        if (!app.hasSingleInstanceLock()) {
          locked = app.requestSingleInstanceLock();
          if (!locked) {
            await ask(title, t('다른 KO-OP 창에서 업데이트 중입니다.', 'Another KO-OP window is updating.'));
            return;
          }
        }
        set('checking');
      }
      await fs.mkdir(dir, { recursive:true, mode:0o700 });
      if (automatic) await tidy(options);
      const release = await check(request, options, signal, automatic);
      signal.throwIfAborted();
      if (automatic && version === release?.version) return;
      version = release?.version;
      if (!version) {
        set('idle');
        if (!automatic) await ask(t('새로 나온 정식 버전이 없습니다.', 'No newer stable release is available.'),
          t('설치된 버전 ', 'Installed version ') + current);
      } else if (automatic) set('available');
      else await offer(release, signal);
    } catch (error) {
      if (automatic || closed) return;
      if (signal.aborted) set(state === 'downloading' ? 'paused' : version ? 'available' : 'idle');
      else {
        set(version ? 'available' : 'idle');
        const detail = error.message === 'integrity' ? t('파일 검증 실패로 설치를 중단했습니다.', 'Verification failed. Installation stopped.') :
          error.message === 'open' ? t('설치 파일을 열지 못했습니다.', 'Could not open the installer.') :
          t('연결과 저장 공간을 확인한 뒤 다시 시도하세요. 받은 부분은 이어서 사용합니다.',
            'Check your connection and disk space, then retry. Saved progress can be resumed.');
        await ask(t('업데이트할 수 없습니다', 'Update unavailable'), detail);
      }
    } finally {
      if (locked) app.releaseSingleInstanceLock();
      job = null;
      if (state === 'checking') set(version ? 'available' : 'idle');
      if (requested) { requested = false; void run(false); }
    }
  }

  return {
    get badge() {
      if (state === 'available') return t('새 버전', 'Update available');
      if (state === 'ready') return t('설치 준비 완료', 'Ready to install');
      if (state === 'paused') return t('업데이트 일시 정지', 'Update paused');
      if (state === 'checking') return t('확인 중', 'Checking');
      return '';
    },
    get menu() {
      if (!supported) return [];
      const labels = {
        idle:t('앱 업데이트 확인...', 'Check for App Updates...'),
        available:t('앱 업데이트 ', 'App update ') + version + '...',
        checking:t('업데이트 확인 중...', 'Checking for updates...'),
        downloading:t('업데이트 일시 정지', 'Pause app update'),
        paused:t('업데이트 이어받기...', 'Resume app update...'),
        ready:t('업데이트 설치 ', 'Install update ') + version + '...',
      };
      return [{ id:'koop-update', label:labels[state], enabled:!recording && state !== 'checking', click:() => run(false) }];
    },
    start() {
      if (!supported || !app.isPackaged || process.env.KOOP_URL) return;
      first = setTimeout(() => {
        run(true);
        periodic = setInterval(() => run(true), interval);
      }, 30000);
    },
    recording(active) {
      recording = active;
      if (active) job?.abort();
      else if (!closed) changed();
    },
    close() {
      closed = true;
      clearTimeout(first);
      clearInterval(periodic);
      job?.abort();
    },
  };
}

module.exports = { desktopUpdates };
