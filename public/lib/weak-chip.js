// True on a weak integrated graphics chip (Intel HD or UHD, not Iris or Arc). Used to open the game on Low there.
// The WebGPU renderer has no WebGL context to ask, and WebGPU itself only tells the maker and the generation, which UHD
// shares with Iris. So a small context is opened for the name and closed again. A computer with a second, stronger card
// draws WebGPU on that one: then the maker differs and the name of the first chip says nothing.
export const weakName = name => /intel/i.test(name) && /\bU?HD Graphics/i.test(name) && !/iris|arc/i.test(name);

// Installed PCs normally open on Ultra. With no hardware acceleration
// that can reset the graphics process before the frame guard even runs.
// The lowest WebGL preset uses Low lighting. Keep that lighting even
// if the preset cannot be loaded. A saved quality still wins.
export const softwareDesktop = (name, page = globalThis) => page.__koopApp === 'desktop' &&
  /swiftshader|llvmpipe|lavapipe|softpipe|microsoft basic render driver|software rasterizer/i.test(name);
export const startLow = name => weakName(name) || softwareDesktop(name);

export function chipName(renderer, own = null) {
  const gl = own || renderer?.getContext?.(), e = gl?.getExtension('WEBGL_debug_renderer_info');
  return String(gl ? gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : '');
}

export function weakChip(renderer, doc = globalThis.document) {
  if (renderer?.gpuName && !renderer.ownsPace) return startLow(renderer.gpuName); // asked by main.js while the card was idle
  let own = null;
  try {
    if (renderer?.ownsPace) {
      const info = renderer.backend?.device?.adapterInfo;
      if (globalThis.__koopApp === 'desktop' && info?.isFallbackAdapter) return true;
      const maker = info?.vendor;
      if (maker && maker !== 'intel') return false;
      own = doc.createElement('canvas').getContext('webgl2');
    }
    return startLow(chipName(renderer, own));
  } catch { return false; } finally { own?.getExtension('WEBGL_lose_context')?.loseContext(); }
}
