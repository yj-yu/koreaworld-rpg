// True on a weak integrated graphics chip (Intel HD or UHD, not Iris or Arc). Used to open the game on Low there.
// The WebGPU renderer has no WebGL context to ask, and WebGPU itself only tells the maker and the generation, which UHD
// shares with Iris. So a small context is opened for the name and closed again. A computer with a second, stronger card
// draws WebGPU on that one: then the maker differs and the name of the first chip says nothing.
export const weakName = name => /intel/i.test(name) && /\bU?HD Graphics/i.test(name) && !/iris|arc/i.test(name);

export function chipName(renderer, own = null) {
  const gl = own || renderer?.getContext?.(), e = gl?.getExtension('WEBGL_debug_renderer_info');
  return String(gl ? gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : '');
}

export function weakChip(renderer, doc = globalThis.document) {
  if (renderer?.gpuName && !renderer.ownsPace) return weakName(renderer.gpuName); // asked by main.js while the card was idle
  let own = null;
  try {
    if (renderer?.ownsPace) {
      const maker = renderer.backend?.device?.adapterInfo?.vendor;
      if (maker && maker !== 'intel') return false;
      own = doc.createElement('canvas').getContext('webgl2');
    }
    return weakName(chipName(renderer, own));
  } catch { return false; } finally { own?.getExtension('WEBGL_lose_context')?.loseContext(); }
}
