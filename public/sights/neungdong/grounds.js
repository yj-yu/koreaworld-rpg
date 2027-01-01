import { habitatFeatures, houses, facades } from './landscape.js';
import { surfaces, avenue } from './avenue.js';
import { outline, barriers, viewing } from './fence.js';
import { finish } from './finish.js';
import { compact } from './indexed.js';
// The viewing rail, enclosure, shelter, animal and sign all share the same local frame.
import { sculpt, hash, tint } from '../../nature/kit.js';
import { yards } from './plan.js';

const wood = [0.52, 0.34, 0.2],
  stone = [0.56, 0.54, 0.48],
  steel = [0.16, 0.26, 0.25];
const sand = [0.79, 0.68, 0.5],
  turf = [0.57, 0.66, 0.33],
  blue = [0.16, 0.58, 0.62],
  white = [1, 1, 1];
const { sin, cos, max, min } = Math;

function habitat(S, y, H, signs, paint) {
  const { kind, a, b, at, x, z, yaw } = y;
  const pool = kind === 'seal' || kind === 'otter';
  const grass = ['pony', 'alpaca', 'kangaroo', 'gibbon'].includes(kind);
  const rim = outline(y);
  const ground = (u, v) => H(...at(u, v));
  const start = S.tris * 3;
  // Grade a gentle terrace on the DEM. Keep the surface of pools level.
  const grad = (u, v) => (pool ? 0 : max(-0.13, min(0.13, (ground(u, v) - ground(-u, -v)) / (2 * (u + v)))));
  const du = grad(a, 0),
    dv = grad(0, b);
  const dx = cos(yaw) * du + sin(yaw) * dv,
    dz = cos(yaw) * dv - sin(yaw) * du;
  let base = ground(0, 0);
  for (const [u, v] of rim) base = max(base, ground(u, v) - u * du - v * dv);
  base += pool ? 0.38 : 0.09;
  const level = (X, Z) => base + (X - x) * dx + (Z - z) * dz;
  S.at(x, base, z, yaw);
  const floor = pool ? blue : grass ? turf : sand;
  S.slab(rim, -3, 0, stone, { top: floor });
  const topEnd = S.tris * 3;
  const fence = barriers(S, y, rim, paint);
  const end = S.tris * 3;
  const wall = viewing(S, y, rim, ground, base);
  // A strip of paving follows the terrain on the public side of the rail.
  for (let i = -5; i < 5; i++) {
    const u = a * i * 0.16,
      U = u + 0.16 * a - 0.02;
    const p = (x, z) => [x, ground(x, z) - base + 0.045, z];
    S.quad(p(u, b + 0.38), p(u, b + 3), p(U, b + 3), p(U, b + 0.38), tint([0.75, 0.71, 0.63], 0.93 + 0.09 * hash(i, x)));
  }
  const backStart = S.tris * 3;
  habitatFeatures(S, y, paint);
  // A two-colour species panel facing the visitor, with a numbered route.
  const backEnd = S.tris * 3;
  const [sx, sz] = y.sign,
    sy = H(sx, sz);
  S.at(sx + sin(yaw) * 0.164, sy + 0.09, sz + cos(yaw) * 0.164, yaw);
  // Offset the panel from the centre of the arrival point.
  S.box(-1.18, -0.28, -0.032, 0.12, 1.16, 0.11, steel);
  S.box(-1.18, 0.76, 0, 1.68, 0.68, 0.1, wood);
  signs.push(S.tris * 3);
  S.quad([-1.98, 0.8, 0.055], [-0.38, 0.8, 0.055], [-0.38, 1.4, 0.055], [-1.98, 1.4, 0.055], white);
  const pts = wall.flatMap((p) => at(...p));
  const xs = wall.map((p) => at(...p)[0]),
    zs = wall.map((p) => at(...p)[1]);
  return {
    ...y,
    base,
    level,
    dx,
    dz,
    topEnd,
    pool,
    grade: [
      [start, end],
      [backStart, backEnd],
    ],
    wall: {
      pts,
      x0: min(...xs),
      x1: max(...xs),
      z0: min(...zs),
      z1: max(...zs),
      top: base + fence + Math.abs(du * a) + Math.abs(dv * b),
    },
  };
}

export function grounds(ctx) {
  const S = sculpt(),
    H = (x, z) => ctx.G().heightAt(x, z),
    signs = [];
  const { paint, apply } = surfaces(S);
  const pens = yards.map((y) => habitat(S, y, H, signs, paint));
  avenue(S, H, paint, false);
  houses(S, paint);
  const labels = facades(S, paint, signs);
  const mesh = ctx.mesh(S, 'neungdong-yards');
  const pos = mesh.geometry.attributes.position;
  for (const pen of pens)
    for (const [from, to] of pen.grade)
      for (let i = from; i < to; i++) {
        pos.setY(i, pos.getY(i) + pen.level(pos.getX(i), pos.getZ(i)) - pen.base);
      }
  mesh.geometry.computeBoundingSphere();
  mesh.castShadow = false;
  const T = ctx.THREE,
    canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 154;
  const pen = canvas.getContext('2d'),
    uv = new Uint16Array(pos.count * 2);
  pen.scale(0.25, 154 / 1408);
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, 1024, 1408);
  [...pens.map((y) => y.name), ...labels].forEach((name, i) => {
    const row = (i % 7) * 192,
      col = i < 7 ? 0 : 512;
    pen.fillStyle = '#154b44';
    pen.fillRect(col, row, 512, 192);
    if (i < pens.length) {
      pen.fillStyle = '#ffc858';
      pen.fillRect(col + 8, row + 14, 104, 164);
      pen.fillStyle = '#183f35';
      pen.font = 'bold 48px sans-serif';
      pen.fillText(String(i + 1).padStart(2, '0'), col + 25, row + 111);
    }
    pen.fillStyle = '#fffbe5';
    pen.font = 'bold 87px sans-serif';
    if (i < pens.length) pen.fillText(name, col + 126, row + 131, 364);
    else {
      pen.textAlign = 'center';
      pen.fillText(name, col + 256, row + 130, 477);
    }
    const lo = 1 - (row + 188) / 1408,
      hi = 1 - (row + 4) / 1408;
    const l = (col + 4) / 1024,
      r = (col + 508) / 1024;
    uv.set(
      [l, lo, r, lo, r, hi, l, lo, r, hi, l, hi].map((t) => Math.round(t * 65535)),
      signs[i] * 2,
    );
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  mesh.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
  const colours = mesh.geometry.attributes.color.array;
  apply(colours);
  for (const y of pens) for (let i = y.grade[0][0]; i < y.topEnd; i++) colours[4 * i + 3] = y.pool ? 2 : 1;
  compact(T, mesh, 9140, 1980);
  // The sign atlas is 256 px across, so one byte locates a texel.
  const packed = Uint8Array.from(mesh.geometry.attributes.uv.array, (t) => Math.round(t / 257));
  mesh.geometry.setAttribute('uv', new T.BufferAttribute(packed, 2, true));
  mesh.material = new T.MeshLambertMaterial({ map, vertexColors: true });
  const time = { value: 0 };
  finish(mesh.material, false, time);
  return {
    time,
    mesh,
    pens,
    dispose() {
      mesh.geometry.dispose();
      map.dispose();
      mesh.material.dispose();
    },
  };
}
