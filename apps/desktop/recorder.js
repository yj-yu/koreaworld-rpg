// Isolated local recorder view. Keep at most a few seconds pending
// and finalize the container before closing the file on the main side.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('captureGame', async ({width, height, fps, bitrate}, ko) => {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video:{ width:{max:width}, height:{max:height}, frameRate:{max:fps} }, audio:true,
  });
  const tracks = stream.getTracks();
  try {
    const video = stream.getVideoTracks()[0];
    video.contentHint = 'motion';
    const recorder = new MediaRecorder(stream, { mimeType:'video/webm;codecs=vp8,opus', videoBitsPerSecond:bitrate, audioBitsPerSecond:128000,
      videoKeyFrameIntervalDuration:2000 });
    let writes = Promise.resolve(), failed = false, slow = false, pending = 0;
    const button = document.querySelector('button'), clock = button.querySelector('time');
    document.documentElement.lang = ko ? 'ko' : 'en';
    button.title = ko ? '녹화를 멈추고 저장하기' : 'Stop and save recording';
    button.setAttribute('aria-label', button.title);
    button.querySelector('span').textContent = ko ? 'F9 종료' : 'F9 Stop';
    const end = () => { if (recorder.state !== 'inactive') recorder.stop(); };
    ipcRenderer.once('koop:video-stop', end);
    video.onended = end;
    button.onclick = end;
    let timer;
    recorder.ondataavailable = ({data}) => {
      if (!data?.size || failed) return;
      writes = writes.then(async () => {
        if (failed) return;
        if (!await ipcRenderer.invoke('koop:video-part', new Uint8Array(await data.arrayBuffer()))) throw Error('write');
      }).catch(() => { failed = true; end(); }).finally(() => { pending--; });
      if (++pending >= 5) { slow = true; end(); }
    };
    recorder.onerror = () => { failed = true; end(); };
    recorder.onstop = async () => {
      clearInterval(timer);
      button.disabled = true;
      for (const t of tracks) t.stop();
      await writes;
      ipcRenderer.send('koop:video-end', !failed, slow);
    };
    recorder.start(1000);
    button.disabled = false;
    const started = performance.now();
    const pad = n => String(n).padStart(2, '0');
    timer = setInterval(() => {
      const s = Math.floor((performance.now() - started) / 1000);
      clock.textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
    }, 1000);
  } catch (e) {
    for (const t of tracks) t.stop();
    throw e;
  }
});
