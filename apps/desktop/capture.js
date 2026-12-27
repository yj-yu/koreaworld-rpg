// Choose a fixed size before starting the encoder. A size change in
// the middle of a WebM can force a decoder reset during playback.
function captureSettings(gpu, threads, constrained) {
  const hardware = key => /^enabled/.test(gpu?.[key] || '');
  if (!hardware('gpu_compositing') && !hardware('webgl')) {
    return { width:960, height:540, fps:24, bitrate:1600000 };
  }
  if (constrained || threads <= 4 && !hardware('video_encode')) {
    return { width:1280, height:720, fps:30, bitrate:3000000 };
  }
  return { width:1920, height:1080, fps:30, bitrate:6000000 };
}
module.exports = { captureSettings };
