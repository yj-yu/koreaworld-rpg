// This function also runs in the game window. Return a load class only.
// Reuse the PC frame sampler, including for games with no extra detail.
function captureLoad(page = globalThis) {
  const g = page.__game, d = g?.desktopView, samples = d?.samples;
  const low = page.__koopLean || page.__koopLeaner || page.__koopLite ||
    g?.mobile?.lowSpecActive || g?.env?.quality === 'low';
  if (page.document?.hidden) return 'slow';
  if (!g?.worldFrames || !Array.isArray(samples) || samples.length < 2 ||
      !Number.isFinite(d.sampleAt) || page.performance.now() - d.sampleAt > 2500) return low ? 'low' : 'unknown';
  const last = samples.slice(-2), work = g.workMs;
  if (last.every(n => n < 21)) return 'slow';
  if (low || last.every(n => n < 28)) return 'low';
  if (page.performance.now() < d.stallUntil || g.st?.fpsCap || work > 12 || last.every(n => n < 52) ||
      (g.renderer?.viewScale ?? 1) < .99 || g.frameGuard?.steps?.length) return 'busy';
  if (samples.length >= 4 && samples.slice(-4).every(n => n >= 57) &&
      work > 0 && work < 10 && !g.streamer?.pendingUploads) return 'fast';
  return 'normal';
}

const enabled = value => /^enabled(?:$|_on|_force)/.test(value || '');
const hardwareVideo = gpu => enabled(gpu?.video_encode) && enabled(gpu?.gpu_compositing);

// Only propose 60 to the isolated recorder. It must open an actual hardware
// encoder for this size and codec before accepting that rate.
function captureSettings(gpu, threads, constrained, fast = false) {
  if (!enabled(gpu?.gpu_compositing) && !enabled(gpu?.webgl)) {
    return { width:960, height:540, fps:24, bitrate:1600000 };
  }
  if (constrained || threads <= 4 && !hardwareVideo(gpu)) {
    return { width:1280, height:720, fps:30, bitrate:3000000 };
  }
  if (fast && threads >= 6 && hardwareVideo(gpu)) {
    return { width:1920, height:1080, fps:60, bitrate:12000000 };
  }
  return { width:1920, height:1080, fps:30, bitrate:6000000 };
}

function capturePlan(gpu, threads, load) {
  const limited = load === 'low' || load === 'slow';
  const fallback = captureSettings({ ...gpu, video_encode:'off' }, threads, limited);
  const choices = [];
  if (hardwareVideo(gpu)) {
    const best = captureSettings(gpu, threads, limited, load === 'fast');
    if (best.fps === 60) choices.push(best);
    choices.push(captureSettings(gpu, threads, limited));
  }
  return { choices, fallback };
}

// Called every two seconds. Overload can also interrupt between samples.
// Keep the coded dimensions fixed. Only the capture clock changes.
function capturePace(max) {
  let fps = max, healthy = 0, wait = 6;
  return load => {
    let ceiling = max;
    if (load === 'backlog') ceiling = fps > 30 ? 30 : fps > 24 ? 24 : 15;
    else if (load === 'slow') ceiling = 15;
    else if (load === 'low') ceiling = 24;
    else if (load === 'busy' || load === 'unknown') ceiling = 30;
    if (ceiling < fps) {
      fps = ceiling;
      healthy = 0;
    } else if (fps < max && (load === 'fast' || load === 'normal' && fps < 30)) {
      if (++healthy >= wait) {
        fps = Math.min(max, fps < 30 ? 30 : 60);
        healthy = 0;
        wait = Math.min(30, wait * 2);
      }
    } else healthy = 0;
    return fps;
  };
}
module.exports = { captureSettings, capturePlan, captureLoad, capturePace };
