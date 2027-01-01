// Start and finish of a site in this group, wood palettes, and a tool that keeps only part of what a kit function draws.
import { latLonToXZ } from '../../../lib/heritage-park-kit.mjs';
import { finishSite, groundAt, toWorld } from '../../../lib/modern-kit.mjs';
import { Kit, C } from '../../gangwon/wonju-hanok.mjs';

export { C };
export const KHS = code => `Korea Heritage Service open API (https://www.khs.go.kr), record ${code}`;

// The Wonju kit takes bargeboards, eave boards and hip rafters from C. Each site runs in its own process, so it may tint them.
export const WOODS = {
  bare: { red: '#8a6a4a', redDark: '#6b4e36', green: '#80623f', greenHi: '#9a7a55', teal: '#80623f', ochre: '#a58660', timber: '#8a6a4a', timberDark: '#5d4430', board: '#7c5f43', soffit: '#a08a68' },
  dark: { red: '#5f4632', redDark: '#4a3526', green: '#5a4330', greenHi: '#6f543c', teal: '#5a4330', ochre: '#7d6146', timber: '#614733', timberDark: '#3f2d20', board: '#5d4532', soffit: '#8f7d61' },
  painted: { red: '#7d3428', redDark: '#54231b', green: '#356b5b', greenHi: '#5b9580', teal: '#34637a', ochre: '#c09a4c', timber: '#7d3428', timberDark: '#4e261d', board: '#6e4a35' },
};

export function start({ lat, lon, ry, seed = 1, wood = 'bare', tint = {} }) {
  Object.assign(C, WOODS[wood], tint);
  const [X, Z] = latLonToXZ(lat, lon), h0 = groundAt([[X, Z]], false)[0];
  // Raw ground at local x, z relative to the origin of the site.
  const ground = (x, z) => { const [a, c] = toWorld(x, z, ry); return groundAt([[X + a, Z + c]], false)[0] - h0; };
  return { k: new Kit({ seed, emissive: [0.6, 0.42, 0.2] }), ground };
}

export const finish = (k, site) => finishSite(k.b, { town: false, night: 0.9, ...site });

/** Runs draw() and drops every triangle whose centre fails test(x, y, z) in the frame of k. */
export function keep(k, test, draw) {
  const from = k.b.buckets.map(o => [o.pos.length / 3, o.idx.length]);
  draw();
  const [cx, cy, cz, r] = k.m, c = Math.cos(r), s = Math.sin(r);
  k.b.buckets.forEach((o, q) => {
    const [v0, i0] = from[q], idx = o.idx.splice(i0), old = { pos: o.pos.splice(v0 * 3), norm: o.norm.splice(v0 * 3), color: o.color.splice(v0 * 3) }, map = new Map();
    const put = i => {
      if (!map.has(i)) { map.set(i, o.pos.length / 3); for (const n of ['pos', 'norm', 'color']) o[n].push(...old[n].slice((i - v0) * 3, (i - v0) * 3 + 3)); }
      o.idx.push(map.get(i));
    };
    for (let t = 0; t < idx.length; t += 3) {
      const T = idx.slice(t, t + 3), m = [0, 1, 2].map(a => T.reduce((sum, i) => sum + old.pos[(i - v0) * 3 + a], 0) / 3), dx = m[0] - cx, dz = m[2] - cz;
      if (test(dx * c - dz * s, m[1] - cy, dx * s + dz * c)) T.forEach(put);
    }
  });
}

/** Runs draw() and moves every new vertex by fn(x, y, z) => [x, y, z] in the frame of k. */
export function warp(k, fn, draw) {
  const from = k.b.buckets.map(o => o.pos.length), [cx, cy, cz, r] = k.m, c = Math.cos(r), s = Math.sin(r);
  draw();
  k.b.buckets.forEach((o, q) => { for (let i = from[q]; i < o.pos.length; i += 3) { const dx = o.pos[i] - cx, dz = o.pos[i + 2] - cz; [o.pos[i], o.pos[i + 1], o.pos[i + 2]] = k.w(fn(dx * c - dz * s, o.pos[i + 1] - cy, dx * s + dz * c)); } });
}
/** For warp(): rounds the eave corners of a roof of half size EX, EZ with radius R. */
export const roundCorners = (EX, EZ, R) => (x, y, z) => {
  const u = Math.abs(x) - EX + R, v = Math.abs(z) - EZ + R; if (u <= 0 || v <= 0) return [x, y, z];
  const g = Math.max(u, v) / Math.hypot(u, v); return [Math.sign(x) * (EX - R + u * g), y, Math.sign(z) * (EZ - R + v * g)];
};

export const sum = a => a.reduce((s, v) => s + v, 0);
/** Column lines of bays centred on 0. */
export const lines = a => a.reduce((s, v) => [...s, s.at(-1) + v], [-sum(a) / 2]);
/** Flat rectangle in the plane z of frame f, facing +z. */
export const quad = (f, x0, x1, y0, y1, z, c, bucket = 0) => f.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, bucket);
/** Horizontal rectangle facing up. */
export const floor = (f, x0, x1, z0, z1, y, c) => f.poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], c);
