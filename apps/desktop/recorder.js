// Isolated recorder view. A VideoFrame goes straight from the tab track to
// WebCodecs. Only compressed data ever crosses IPC. No canvas or readback.
const { contextBridge, ipcRenderer } = require('electron');

const constraints = ({ width, height, fps }) => ({
  width:{max:width}, height:{max:height}, frameRate:{ideal:fps, max:fps},
});
async function deadline(task, ms) {
  let timer;
  try {
    return await Promise.race([task, new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('Encoder timed out')), ms);
    })]);
  } finally { clearTimeout(timer); }
}
function packet(chunk, ms, kind) {
  const bytes = new Uint8Array(chunk.byteLength);
  chunk.copyTo(bytes);
  return { bytes, ms, kind };
}

// A graphics status bit alone does not guarantee that this GPU can encode
// this codec and size. Require a real keyframe before creating a 60 FPS file.
async function hardware(video, audio, choices, fail) {
  if (!choices.length || !audio || typeof VideoEncoder !== 'function' ||
      typeof AudioEncoder !== 'function' || typeof MediaStreamTrackProcessor !== 'function') return;
  const {channelCount:channels, sampleRate} = audio.getSettings();
  // The tab mix can be 44.1 or 48 kHz. WebCodecs handles resampling for
  // Opus when it accepts the native mixer rate.
  if (![1, 2].includes(channels) || !Number.isInteger(sampleRate)) return;
  const sound = {codec:'opus', sampleRate, numberOfChannels:channels, bitrate:128000};
  let images, samples, first, audioEncoder, opened = false, selected;
  try {
    if (!(await AudioEncoder.isConfigSupported(sound)).supported) return;
    images = new MediaStreamTrackProcessor({track:video, maxBufferSize:1}).readable.getReader();
    first = (await deadline(images.read(), 1500)).value;
    if (!first) return;
    const until = performance.now() + 2500;
    for (const mode of choices) {
      const high = mode.fps === 60;
      if (high && !(video.getSettings().frameRate >= 57)) continue;
      const scale = Math.min(1, mode.width / first.displayWidth, mode.height / first.displayHeight);
      const width = 2 * Math.floor(first.displayWidth * scale / 2);
      const height = 2 * Math.floor(first.displayHeight * scale / 2);
      const codecs = [high ? 'avc1.4D002A' : 'avc1.4D0028', high ? 'avc1.42002A' : 'avc1.420028',
        high ? 'vp09.00.41.08' : 'vp09.00.40.08', 'vp8'];
      for (const codec of codecs) {
        if (performance.now() > until) return;
        const avc = codec.startsWith('avc1');
        const config = {codec, width, height, framerate:mode.fps, bitrate:mode.bitrate,
          latencyMode:'realtime', hardwareAcceleration:'prefer-hardware'};
        if (avc) config.avc = {format:'avc'};
        let encoder, key, description, broken = false;
        try {
          if (!(await VideoEncoder.isConfigSupported(config)).supported) continue;
          encoder = new VideoEncoder({
            error:() => { broken = true; if (opened && selected?.encoder === encoder) fail(); },
            output:(chunk, meta) => {
              if (opened) return selected.output(chunk);
              if (chunk.type !== 'key') return;
              key = packet(chunk, 0, 'key');
              if (avc) description = new Uint8Array(meta.decoderConfig?.description);
            },
          });
          encoder.configure(config);
          encoder.encode(first, {keyFrame:true});
          await deadline(encoder.flush(), 1250);
          if (broken || !key || avc && description?.[0] !== 1) continue;
          selected = { encoder, key, mode, config:{codec:avc ? 'h264' : codec === 'vp8' ? 'vp8' : 'vp9',
            width, height, channels, sampleRate, fps:mode.fps, description} };
          break;
        } catch { /* Try a lower rate or another available hardware codec. */ }
        finally { if (encoder && encoder !== selected?.encoder && encoder.state !== 'closed') encoder.close(); }
      }
      if (selected) break;
    }
    if (!selected) return;
    samples = new MediaStreamTrackProcessor({track:audio, maxBufferSize:24}).readable.getReader();
    audioEncoder = new AudioEncoder({ output:chunk => selected.sound(chunk), error:fail });
    audioEncoder.configure(sound);
    opened = true;
    return { selected, images, samples, sound:audioEncoder };
  } catch { /* The original MediaRecorder can still use both live tracks. */ }
  finally {
    first?.close();
    if (!opened) {
      for (const reader of [images, samples]) await reader?.cancel().catch(() => {});
      for (const e of [selected?.encoder, audioEncoder]) if (e && e.state !== 'closed') e.close();
    }
  }
}

function encode(gpu, write, done, fail, pressure) {
  const { selected, images, samples, sound } = gpu, { encoder } = selected;
  const start = performance.now(), elapsed = () => performance.now() - start;
  let stopped = false, packets = [selected.key], size = selected.key.bytes.length;
  let lastKey = 0, lastFrame = -Infinity, fps = selected.mode.fps, late = 0;
  // Video and audio can have unrelated timestamp origins. Map the first
  // input on each clock to the same monotonic timeline. Preserve real
  // gaps and re-anchor only on a clock discontinuity after a device reset.
  const picture = { stamps:new Map() }, voice = { input:0, spans:[], next:0 };
  function output(chunk, kind, ms) {
    packets.push(packet(chunk, Math.max(0, Math.round(ms)), kind));
    size += chunk.byteLength;
    if (size >= 4 * 1024 * 1024 || packets.length >= 256) flush(true);
  }
  selected.output = chunk => {
    // Keep the capture time even when a clock reset occurred with a
    // frame still in flight. Real-time encoders may discard older input.
    const ms = picture.stamps.get(chunk.timestamp) ?? chunk.timestamp / 1000 - picture.origin;
    for (const stamp of picture.stamps.keys()) {
      if (stamp > chunk.timestamp) break;
      picture.stamps.delete(stamp);
    }
    late = elapsed() - ms > 120 ? late + 1 : 0;
    if (late >= 3) { pressure(); late = 0; }
    output(chunk, chunk.type, ms);
  };
  // Opus timestamps count submitted samples, even if the source dropped
  // an audio buffer. Map each packet back to its actual capture time so
  // a stall does not leave sound permanently ahead of the picture.
  selected.sound = chunk => {
    voice.first ??= chunk.timestamp;
    const at = (chunk.timestamp - voice.first) / 1000;
    while (voice.spans.length > 1 && voice.spans[1].at <= at) voice.spans.shift();
    const span = voice.spans[0];
    const ms = Math.max(voice.next, span.ms + at - span.at);
    voice.next = ms + (chunk.duration || 20000) / 1000;
    output(chunk, 'audio', ms);
  };
  function flush(all) {
    // Leave a short interleave window for asynchronous encoder callbacks.
    const cutoff = all ? Infinity : elapsed() - 180;
    packets.sort((a,b) => a.ms - b.ms);
    let count = 0;
    while (count < packets.length && packets[count].ms <= cutoff) size -= packets[count++].bytes.length;
    if (count) write(packets.splice(0, count));
  }
  const timer = setInterval(() => flush(false), 250);
  async function pump(reader, target, clock) {
    let dropped = 0;
    try {
      while (!stopped) {
        const { done:ended, value:frame } = await reader.read();
        if (ended) { if (!stopped) fail(); break; }
        try {
          if (stopped) break;
          const now = elapsed();
          const raw = frame.timestamp / 1000;
          if (clock.origin === undefined || raw - clock.origin > now + 80 || raw - clock.origin < now - 500)
            clock.origin = raw - now;
          if (target === sound) {
            if (target.encodeQueueSize >= 24) pressure();
            if (target.encodeQueueSize >= 100 || voice.spans.length >= 150) throw Error('Audio encoder stalled');
            voice.spans.push({at:voice.input, ms:raw - clock.origin});
            voice.input += frame.numberOfFrames * 1000 / frame.sampleRate;
            target.encode(frame);
          } else {
            if (picture.stamps.size >= 120) throw Error('Video encoder stalled');
            if (target.encodeQueueSize >= 2) {
              if (++dropped >= 3) { pressure(); dropped = 0; }
              continue;
            }
            if (fps < selected.mode.fps && frame.timestamp >= lastFrame &&
                frame.timestamp - lastFrame < 1e6 / fps - 2500) continue;
            lastFrame = frame.timestamp;
            const keyFrame = now - lastKey >= 2000;
            if (keyFrame) lastKey = now;
            picture.stamps.set(frame.timestamp, raw - picture.origin);
            target.encode(frame, {keyFrame});
          }
        } finally { frame.close(); }
      }
    } catch { if (!stopped) fail(); }
  }
  pump(images, encoder, picture);
  pump(samples, sound, voice);
  return {
    rate:n => { fps = n; },
    async stop() {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      try {
        await Promise.all([images.cancel(), samples.cancel()]);
        await deadline(Promise.all([encoder.flush(), sound.flush()]), 3500);
      } catch { fail(); }
      finally {
        for (const e of [encoder, sound]) if (e.state !== 'closed') e.close();
        flush(true);
        await done();
      }
    },
  };
}

contextBridge.exposeInMainWorld('captureGame', async ({choices, fallback}, ko) => {
  const initial = choices[0] || fallback;
  const stream = await navigator.mediaDevices.getDisplayMedia({video:constraints(initial),
    audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false, channelCount:{ideal:2}}});
  const tracks = stream.getTracks();
  try {
    const video = stream.getVideoTracks()[0];
    video.contentHint = 'motion';
    const button = document.querySelector('button'), clock = button.querySelector('time');
    document.documentElement.lang = ko ? 'ko' : 'en';
    const label = ko ? '녹화를 멈추고 저장하기' : 'Stop and save recording';
    button.setAttribute('aria-label', label);
    button.querySelector('span').textContent = ko ? 'F9 종료' : 'F9 Stop';
    let writes = Promise.resolve(), failed = false, slow = false, pending = 0, warned = -Infinity;
    let timer, control, ending = false;
    const end = () => { if (control && !ending) { ending = true; control.stop(); } };
    const fail = () => { failed = true; end(); };
    const pressure = () => {
      if (performance.now() - warned < 1750 || ending) return;
      warned = performance.now();
      ipcRenderer.send('koop:video-backlog');
    };
    const write = data => {
      // One lane on disk. Never accumulate an unbounded number of frames
      // in either renderer when storage cannot keep up.
      if (pending >= 12) { fail(); return; }
      writes = writes.then(async () => {
        const bytes = Array.isArray(data) ? data : new Uint8Array(await data.arrayBuffer());
        if (!await ipcRenderer.invoke('koop:video-part', bytes)) throw Error('write');
      }).catch(fail).finally(() => { pending--; });
      if (++pending >= 3) pressure();
      if (pending >= (gpu ? 9 : 5)) { slow = true; end(); }
    };
    const done = async () => {
      clearInterval(timer);
      button.disabled = true;
      for (const t of tracks) t.stop();
      await writes;
      ipcRenderer.send('koop:video-end', !failed, slow);
    };
    const gpu = await hardware(video, stream.getAudioTracks()[0], choices, fail);
    const mode = gpu?.selected.mode || fallback, config = gpu?.selected.config;
    if (mode !== initial) await video.applyConstraints(constraints(mode));
    if (failed || !await ipcRenderer.invoke('koop:video-open', config)) throw Error('Recording cancelled');
    if (gpu) control = encode(gpu, write, done, fail, pressure);
    else {
      const recorder = new MediaRecorder(stream, { mimeType:'video/webm;codecs=vp8,opus',
        videoBitsPerSecond:mode.bitrate, audioBitsPerSecond:128000, videoKeyFrameIntervalDuration:2000 });
      control = { stop:() => { if (recorder.state !== 'inactive') recorder.stop(); } };
      recorder.ondataavailable = ({data}) => { if (data?.size) write(data); };
      recorder.onerror = fail;
      recorder.onstop = done;
      recorder.start(1000);
    }
    const hint = fps => {
      const codec = config ? 'GPU ' + config.codec.toUpperCase() : 'VP8';
      button.title = label + ' | ' + codec + ' | ' + (ko ? '최대 ' : 'Up to ') + fps + ' FPS';
    };
    hint(mode.fps);
    ipcRenderer.on('koop:video-rate', async (_, fps) => {
      if (ending) return;
      control.rate?.(fps);
      try { await video.applyConstraints(constraints({ ...mode, fps })); hint(fps); }
      catch { if (gpu) hint(fps); }
    });
    ipcRenderer.once('koop:video-stop', end);
    video.onended = end;
    button.onclick = end;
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
