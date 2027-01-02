// The parts of a yard become one indexed geometry, a performer at a time. Corners that are alike are stored once: a third of the memory of loose triangles, and no
// single long frame at the end as when all shapes are finished together. Same attributes as shapes().finish() of visit/rig.js.
const WORDS = 9;          // of 32 bits for a corner: position 3, normal, colour 2, picture 2, bone and glow

export function createWelder(THREE, shapes) {
  const pieces = [], hue = new THREE.Color();
  let corners = 0, faces = 0, cast = 0, geometry = null;
  /** corners as [x, y, z, bone], all looking up and of thin stuff (visit/rig.js), and the triangles between them */
  function plain(list, index, hex) {
    const raw = new ArrayBuffer(list.length * WORDS * 4), f = new Float32Array(raw), u = new Uint32Array(raw), c = hue.setHex(hex), on = v => Math.round(v * 65535);
    list.forEach(([x, y, z, b], i) => { const w = i * WORDS; f[w] = x; f[w + 1] = y; f[w + 2] = z; u[w + 3] = 127 << 8; u[w + 4] = on(c.r) | on(c.g) << 16; u[w + 5] = on(c.b); f[w + 6] = -1; f[w + 7] = -2; u[w + 8] = b; });
    pieces.push({ words: raw, index: Uint32Array.from(index), first: corners, kept: list.length, shade: false });
    corners += list.length; faces += index.length;
  }
  return {
    /** triangles that are seen, and those that only throw the shadow */
    get triangles() { return faces / 3; },
    get shadow() { return cast / 3; },
    /** a flat band: bone b + i carries its cross line i, which runs from x -1 to 1 */
    band(b, segments, hex) {
      const list = [], index = [];
      for (let i = 0; i <= segments; i++) list.push([-1, 0, 0, b + i], [1, 0, 0, b + i]);
      for (let i = 0; i < segments; i++) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      plain(list, index, hex);
    },
    /** a rope as two bands that cross, along z from 0 to 1 */
    span: (b, hex, r) => plain([[-r, 0, 0, b], [r, 0, 0, b], [-r, 0, 1, b], [r, 0, 1, b], [0, -r, 0, b], [0, r, 0, b], [0, -r, 1, b], [0, r, 1, b]], [0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6], hex),
    get corners() { return corners; },
    /** draw(T) adds shapes; they are finished, welded and forgotten. shade: simple ones that are not seen and only throw the shadow */
    add(draw, shade = false) {
      const T = shapes(THREE), back = draw(T);
      if (!T.triangles) return back;
      const g = T.finish(true), a = g.attributes, n = a.position.count;
      const raw = new ArrayBuffer(n * WORDS * 4), f = new Float32Array(raw), u = new Uint32Array(raw), P = a.position.array, U = a.uv.array, N = a.normal.array, C = a.color.array, B = a.skinIndex.array, W = a.aWave.array, wave = W instanceof Int8Array ? 1 : 127;
      for (let i = 0; i < n; i++) {
        const w = i * WORDS;
        f[w] = P[i * 3]; f[w + 1] = P[i * 3 + 1]; f[w + 2] = P[i * 3 + 2];
        u[w + 3] = (N[i * 3] & 255) | (N[i * 3 + 1] & 255) << 8 | (N[i * 3 + 2] & 255) << 16;
        u[w + 4] = C[i * 3] | C[i * 3 + 1] << 16; u[w + 5] = C[i * 3 + 2];
        f[w + 6] = U[i * 2]; f[w + 7] = U[i * 2 + 1];
        u[w + 8] = B[i * 4] | (Math.round(W[i] * wave) & 255) << 16;
      }
      let size = 64;
      while (size < n * 2) size *= 2;
      const table = new Int32Array(size).fill(-1), index = new Uint32Array(n);
      let kept = 0;
      for (let i = 0; i < n; i++) {
        const w = i * WORDS;
        let h = 2166136261;
        for (let k = 0; k < WORDS; k++) h = Math.imul(h ^ u[w + k], 16777619) ^ h >>> 15;
        let slot = (h >>> 0) & size - 1;
        for (; ; slot = slot + 1 & size - 1) {
          const q = table[slot];
          if (q < 0) { table[slot] = kept; if (kept !== i) u.copyWithin(kept * WORDS, w, w + WORDS); index[i] = kept++; break; }
          let same = true;
          for (let k = 0; same && k < WORDS; k++) same = u[q * WORDS + k] === u[w + k];
          if (same) { index[i] = q; break; }
        }
      }
      pieces.push({ words: raw.slice(0, kept * WORDS * 4), index, first: corners, kept, shade });
      corners += kept;
      if (shade) cast += n; else faces += n;
      g.dispose();
      return back;
    },
    /** puts the pieces together, a few in each step. Then geometry holds the seen triangles first and those of the shadow after them */
    *join() {
      const position = new Float32Array(corners * 3), normal = new Int8Array(corners * 3), color = new Uint16Array(corners * 3), uv = new Float32Array(corners * 2), bone = new Uint16Array(corners * 4), weight = new Uint8Array(corners * 4), glow = new Int8Array(corners);
      const index = corners > 65535 ? new Uint32Array(faces + cast) : new Uint16Array(faces + cast);
      let seen = 0, dark = faces;
      for (const p of pieces) {
        const f = new Float32Array(p.words), u = new Uint32Array(p.words);
        for (let i = 0; i < p.kept; i++) {
          const w = i * WORDS, v = p.first + i, n = u[w + 3], c = u[w + 4], b = u[w + 8];
          for (let k = 0; k < 3; k++) { position[v * 3 + k] = f[w + k]; normal[v * 3 + k] = n >>> k * 8 & 255; }
          color[v * 3] = c & 65535; color[v * 3 + 1] = c >>> 16; color[v * 3 + 2] = u[w + 5];
          uv[v * 2] = f[w + 6]; uv[v * 2 + 1] = f[w + 7];
          bone[v * 4] = b & 65535; weight[v * 4] = 255; glow[v] = b >>> 16 & 255;
        }
        for (const i of p.index) index[p.shade ? dark++ : seen++] = p.first + i;
        yield;
      }
      pieces.length = 0;
      const g = new THREE.BufferGeometry(), put = (name, array, size, normalized) => g.setAttribute(name, new THREE.BufferAttribute(array, size, normalized));
      put('position', position, 3); put('normal', normal, 3, true); put('color', color, 3, true); put('uv', uv, 2);
      put('skinIndex', bone, 4); put('skinWeight', weight, 4, true);
      // one lone byte for a corner has no vertex format in WebGPU (visit/rig.js)
      if (globalThis.__game?.renderer?.isWebGPURenderer) put('aWave', Float32Array.from(glow, v => v / 127), 1); else put('aWave', glow, 1, true);
      g.setIndex(new THREE.BufferAttribute(index, 1));
      g.setDrawRange(0, faces);
      geometry = g;
    },
    finish: () => geometry,
    /** the shadow pass draws the simple shapes, the picture the others */
    split(mesh) {
      const g = mesh.geometry;
      mesh.onBeforeShadow = () => g.setDrawRange(faces, cast);
      mesh.onAfterShadow = () => g.setDrawRange(0, faces);
    },
  };
}
