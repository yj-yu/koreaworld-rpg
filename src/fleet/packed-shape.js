import { spent } from '../spent.js';
// The vehicle shapes come as small whole numbers (positions in half millimetres, normals in bytes, colours as one of 256 levels) and are
// unfolded to 32 bit floats for the graphics card. Once a shape is finished its floats are only read again when the card first draws it,
// after a lost graphics context, or when a car is taken apart, so memory keeps the whole numbers and unfolds them on demand. The unfolded
// array is held weakly: the browser takes it back when it needs the room. Every value comes back exactly, or the attribute stays as it is.
// Do not write into a packed attribute: clone the geometry first.
const CODES = {
  position: { A: Int16Array, to: v => v * 2000, back: () => q => q * 5e-4 },
  normal: { A: Int8Array, to: v => v * 127, back: () => q => q / 127 },
  // a wheel's blue is written as -blue - .001 (public/traffic-ext/sign-wheel.js), here as -1 - level
  color: { A: Int16Array, to: v => v < 0 ? -1 - Math.round(255 * Math.max(0, -v - .001) ** (1 / 2.2)) : 255 * v ** (1 / 2.2), back: lut => q => q < 0 ? -lut[-1 - q] - .001 : lut[q] },
};
const fold = (a, { A, to, back }, lut) => {
  const n = a.length, q = new A(n), get = back(lut), f = Math.fround, odd = [], limit = n * .02;
  for (let i = 0; i < n; i++) {
    const k = q[i] = Math.round(to(a[i]));
    if (f(get(k)) !== a[i]) { odd.push(i, a[i]); if (odd.length > limit) return null; }
  }
  return () => {
    const o = new Float32Array(n);
    for (let i = 0; i < n; i++) o[i] = get(q[i]);
    for (let i = 0; i < odd.length; i += 2) o[odd[i]] = odd[i + 1];
    return o;
  };
};
const done = new WeakSet();
// lut: the 256 colour levels of the pack (src/fleet/models.js)
export function packShape(geometry, lut) {
  for (const name in CODES) {
    const at = geometry?.attributes[name];
    if (!at || done.has(at) || !(at.array instanceof Float32Array)) continue;
    done.add(at);
    const unfold = fold(at.array, CODES[name], lut);
    if (!unfold) continue;
    spent(at.array); // the shape is finished and its floats belong to it alone
    let ref = null, sent = false;
    at.onUpload?.(() => { sent = true; });
    // For a reader that empties the floats itself when it has read them (public/app-ext/car-draw.js): an array of its own each time
    at.fresh = unfold;
    Object.defineProperty(at, 'array', {
      configurable: true, enumerable: true,
      get() {
        let a = ref?.deref();
        if (a) return a;
        ref = new WeakRef(a = unfold()); sent = false;
        // Unfolded for the graphics card alone: empty it when this frame's work is done
        queueMicrotask(() => { const b = sent && ref?.deref(); if (b) { ref = null; spent(b); } });
        return a;
      },
      set(value) { delete at.fresh; Object.defineProperty(at, 'array', { configurable: true, enumerable: true, writable: true, value }); },
    });
    if (at._a) at._a = null; // the game's build of three keeps the numbers there (scripts/vite-three-lean.mjs)
  }
}
