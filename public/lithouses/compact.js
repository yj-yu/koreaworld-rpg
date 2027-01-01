// Keep hard edges and differences in baked light when sharing corners.
import { hallMaterials } from '../museums/mesh.js';
export const SIDE = 448;
export function* compact(s, geo) {
  const seen = new Map(), count = s.p.length / 3, signs = geo.attributes;
  const index = new Uint16Array(count + geo.index.count);
  const words = ['n', 'c', 'l'].map(k => new Uint32Array(s[k].buffer));
  for (let i = 0; i < count; i++) {
    if (!(i % 2048)) yield;
    const j = 3 * i;
    const key = [s.p[j], s.p[j + 1], s.p[j + 2], words[0][i], words[1][i], words[2][i]].join(',');
    let at = seen.get(key);
    if (at === undefined) {
      at = seen.size;
      seen.set(key, at);
      s.p.copyWithin(3 * at, j, j + 3);
      for (const w of words) w[at] = w[i];
    }
    index[i] = at;
  }
  const start = seen.size, end = start + signs.position.count;
  if (end >= 65535 || end > count) throw new Error('House mesh exceeds capacity');
  s.p.set(signs.position.array, 3 * start);
  for (let i = 0; i < geo.index.count; i++) index[count + i] = start + geo.index.array[i];
  // Kind 15 uses the colour channels for UV and brightness. Store fractional
  // UV bytes in the two squared light channels so the base shader stays shared.
  for (let i = 0; i < signs.position.count; i++) {
    const j = 4 * (start + i);
    s.n.set([0, 127, 0, 0], j);
    for (let k = 0; k < 2; k++) {
      const v = signs.uv.array[2 * i + k] * 255;
      s.c[j + k] = Math.floor(v);
      s.l[j + k] = Math.round(127.5 * Math.sqrt(v - Math.floor(v)));
    }
    s.c[j + 2] = Math.round(255 * signs.color.getX(i));
    s.c[j + 3] = 255;
    s.l[j + 2] = 0;
    s.l[j + 3] = 240;
  }
  return { p: s.p.slice(0, end * 3), n: s.n.slice(0, end * 4), c: s.c.slice(0, end * 4), l: s.l.slice(0, end * 4), index };
}

export function houseMaterials(T, map) {
  const m = hallMaterials(T, 'if (vKind > 14.5) col = pow(texture2D(uSheet, vCol.rg + vLit.rg / 255.).rgb, vec3(2.2)) * vCol.b;');
  m.solid.fragmentShader = 'uniform sampler2D uSheet;\n' + m.solid.fragmentShader;
  m.solid.uniforms.uSheet = { value: map };
  m.glass.forceSinglePass = true;
  return m;
}

export function sheetMap(T, source) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, SIDE, SIDE);
  const pixels = ctx.getImageData(0, 0, SIDE, SIDE).data, data = new Uint16Array(SIDE * SIDE);
  for (let i = 0; i < data.length; i++) {
    const j = 4 * i;
    data[i] = (pixels[j] >> 4) << 12 | (pixels[j + 1] >> 4) << 8 | (pixels[j + 2] >> 4) << 4 | 15;
  }
  const map = new T.DataTexture(data, SIDE, SIDE, T.RGBAFormat, T.UnsignedShort4444Type);
  map.flipY = true;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
