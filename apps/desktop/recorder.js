// Isolated local recorder window. Keep at most a few seconds pending
// and finalize the container before closing the file on the main side.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('captureGame', async () => {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video:{ width:{max:1920}, height:{max:1080}, frameRate:{max:30} }, audio:true,
  });
  const tracks = stream.getTracks();
  try {
    const recorder = new MediaRecorder(stream, { mimeType:'video/webm;codecs=vp8,opus', videoBitsPerSecond:6000000, audioBitsPerSecond:128000,
      videoKeyFrameIntervalDuration:2000 });
    let writes = Promise.resolve(), failed = false, slow = false, pending = 0;
    const end = () => { if (recorder.state !== 'inactive') recorder.stop(); };
    ipcRenderer.once('koop:video-stop', end);
    stream.getVideoTracks()[0].onended = end;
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
      for (const t of tracks) t.stop();
      await writes;
      ipcRenderer.send('koop:video-end', !failed, slow);
    };
    recorder.start(1000);
  } catch (e) {
    for (const t of tracks) t.stop();
    throw e;
  }
});
