// Place the Dong Seoul and Nambu bus terminals and retire the generic blocks
// they replace. Run again after rebuilding chunks. Running twice changes nothing.
//   node scripts/fit-bus-terminals.mjs           write chunks, metadata and skyline
//   node scripts/fit-bus-terminals.mjs --check   fail when anything is out of date
//   node scripts/fit-bus-terminals.mjs --print   print the metadata only
// Models: scripts/blender/gen_dong_seoul_terminal.py and gen_nambu_terminal.py.
// Every local point below is in the model's frame, +Z towards the street.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const CHECK = process.argv.includes('--check'), PRINT = process.argv.includes('--print');
const file = f => path.join(ROOT, 'public', f), read = f => readFileSync(file(f), 'utf8');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
const rnd = (v, n = 3) => +v.toFixed(n) || 0;
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

const cheek = 1.6;
const POSTS = (n, at) => Array.from({ length: n }, (_, i) => at(i)).map(([x, z]) => ({ pts: rect(rnd(x - .2), rnd(x + .2), rnd(z - .2), rnd(z + .2)), h: 5.1 }));

const SITES = [{
  id: 'dong-seoul-terminal', name: '동서울종합터미널', gu: '광진구', x: 10253.3, z: 3543, dir: [.8918, -.4525], h: 36.7, r: 68,
  replaces: [['20,7', 7, 31.9, 4482]],
  coll: [
    { pts: rect(-50.7, 50.7, -20.05, 21.2), h: 30.5 },
    { pts: rect(-9.2, 9.2, 21.2, 22.8), h: 11 },
    { pts: [[50.7, 10.8], [56.6, 10.8], [57.6, 9.6], [57.6, .7], [59.4, -.4], [59.4, -7.9], [58, -9.1], [50.7, -9.1]], h: 30.5 },
    { pts: [[-50.7, -9.2], [-57.3, -9.2], [-58.6, -8], [-58.6, -.4], [-57.4, .7], [-56.3, 9.8], [-55.2, 10.8], [-50.7, 10.8]], h: 30.5 },
    { pts: rect(-31.5, -22.5, -11, -3), h: 34.5 }, { pts: rect(33.5, 42.5, -11, -2), h: 34.7 }, { pts: rect(-49.5, -37.5, -13.25, 1.25), h: 33.1 },
    { pts: rect(-50.5, 50.5, -30.55, -20.05), low: 5.15, h: 5.85 },
    { pts: rect(-49.1, -9.2, 21.2, 24.6), low: 9.15, h: 9.7 },
    { pts: rect(9.2, 49.1, 21.2, 24.6), low: 5.2, h: 5.75 },
    { pts: rect(-9, 9, 22.8, 26.4), low: 7.9, h: 8.45 },
    ...POSTS(13, i => [50.7 - Math.min(Math.max(.7 + i * 8.3333, .9), 100.5), -29.25]),
  ],
  // [x0, x1, y0, y1, z0, z1, colour]
  far: [[-50.7, 50.7, -3, 31.9, -20.05, 21.2, 0xb4b8b8], [-9.2, 9.2, -3, 11, 21.2, 22.8, 0xdcdedb],
    [50.7, 59.2, -3, 31.9, -9.1, 10.8, 0xdcdedb], [-58.4, -50.7, -3, 31.9, -9.2, 10.8, 0xdcdedb]],
}, {
  id: 'nambu-terminal', name: '서울남부터미널', gu: '서초구', x: 3312, z: 9094, dir: [-.2340, -.9722], h: 12.3, r: 94,
  replaces: [['6,18', 9, 12, 1081], ['6,18', 10, 8.1, 2366]],
  coll: [
    { pts: [[-45, 13.18], [52.7, 13.18], [52.7, -4.5], [-44, -4.5], [-48.65, -12.84], [-50.39, -20.56], [-66.97, -16.63],
      [-64.19, -3.83], [-59.98, -.35], [-60.09, .96], [-58.9, 4.54], [-56.89, 7.29], [-53.2, 9.3], [-49, 10.25]], h: 8.6 },
    // The pitched roof in two steps, for feet and vehicles on top of it.
    { pts: rect(-40, 52.7, -2.6, 9.2), h: 9.5 }, { pts: rect(-38.4, 52.7, .3, 6.2), h: 10.4 },
    { pts: [[68, -4.5], [68, -12.37], [-44, -12.37], [-48.65, -12.84], [-44, -4.5]], h: 6.2 },
    { pts: rect(-44, 34.2, -14.27, -12.37), low: 4.45, h: 4.8 },
    { pts: [[-50.39, -20.62], [-68.23, -16.52], [-76.01, -52.13], [-70.05, -53.38], [-63.65, -25.3], [-59.58, -23.39], [-46.89, -26.1], [-44.74, -19.6]], low: 5.1, h: 5.65 },
  ],
  // Walkable planes through three points, [outline, a, b, c] with a..c as [x, y, z].
  plat: (() => {
    const out = [], flight = (x0, x1, drop) => {
      const n = Math.ceil((1 - drop) / .165) + 1, z0 = 13.18, z1 = z0 + cheek, z2 = z1 + n * .3, y2 = 1 - n * .165;
      out.push([rect(x0, x1, z0, z1), [x0, 1, z0], [x1, 1, z0], [x0, 1, z1]], [rect(x0, x1, z1, z2), [x0, 1, z1], [x1, 1, z1], [x0, y2, z2]]);
    };
    const s = 97.7 / 18;
    flight(-45 + 9 * s + .3, -45 + 11 * s - .3, -2.35);
    flight(-45 + s + .3, -45 + 2 * s - .3, -1.5);
    const a = -45 + 11 * s, b = a + 26.5;
    out.push([rect(a, b, 13.18, 14.93), [a, 1, 13.18], [a, 1, 14.93], [b, -2.72, 13.18]]);
    const arc = [[-60.09, .96], [-58.9, 4.54], [-56.89, 7.29], [-53.2, 9.3], [-49, 10.25]], hub = [-50.6, .6];
    const ring = r => arc.map(([x, z]) => { const d = Math.hypot(x - hub[0], z - hub[1]); return [hub[0] + (x - hub[0]) * (d + r) / d, hub[1] + (z - hub[1]) * (d + r) / d]; });
    const A = ring(0), B = ring(1.5), C = ring(5.4), y = 1 - 13 * .165;
    for (let i = 0; i < 4; i++) {
      out.push([[A[i], B[i], B[i + 1], A[i + 1]], [A[i][0], 1, A[i][1]], [B[i][0], 1, B[i][1]], [A[i + 1][0], 1, A[i + 1][1]]]);
      out.push([[B[i], C[i], C[i + 1], B[i + 1]], [B[i][0], 1, B[i][1]], [B[i + 1][0], 1, B[i + 1][1]], [C[i][0], y, C[i][1]]]);
    }
    return out;
  })(),
  far: [[-45, 52.7, -4, 8.6, -4.5, 13.18, 0xc9ccca], [-45, 68, -4, 6.4, -12.37, -4.5, 0xb9c9d2], [-64, -45, -4, 8.6, -16, 9, 0xb9c9d2], [-45, 52.7, 8.6, 10.2, -.5, 7, 0xa3bccb]],
}];

function rows(site) {
  const ry = Math.atan2(site.dir[0], site.dir[1]), c = Math.cos(ry), s = Math.sin(ry);
  const world = ([x, z]) => [x * c + z * s, z * c - x * s];
  const plat = site.plat?.map(([outline, ...points]) => {
    const [p, q, t] = points.map(([x, y, z]) => { const w = world([x, z]); return [w[0], y, w[1]]; });
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [t[0] - p[0], t[1] - p[1], t[2] - p[2]], det = u[0] * v[2] - v[0] * u[2];
    const gx = (u[1] * v[2] - v[1] * u[2]) / det, gz = (u[0] * v[1] - v[0] * u[1]) / det;
    return { pts: outline.map(o => world(o).map(k => rnd(k))), h: 1, slope: [rnd(p[1] - gx * p[0] - gz * p[2], 4), rnd(gz, 5), 0, rnd(gx, 5)] };
  });
  const meta = {
    id: site.id, name: site.name, gu: site.gu, inline: true, lat: rnd(O.lat - site.z / O.kz, 8), lon: rnd(O.lon + site.x / O.kx, 8), ry: rnd(ry, 5),
    h: site.h, r: site.r, near: 1150, pre: 330, ev: 750, far: true, approxDims: true, approxFacade: true, emissiveNight: 1.05,
    glb: `models/heroes/${site.id}.glb`, walkableRoof: true, coll: site.coll, ...plat && { walkSlope: 1, plat },
  };
  const far = site.far.map(([x0, x1, y0, y1, z0, z1, color]) => {
    const [x, z] = world([(x0 + x1) / 2, (z0 + z1) / 2]);
    return ['b', rnd(x), y0, rnd(z), rnd(x1 - x0), rnd(y1 - y0), rnd(z1 - z0), rnd(ry, 5), color];
  });
  return { meta, far };
}
const made = SITES.map(rows);
if (PRINT) { console.log(JSON.stringify({ meta: made.map(m => m.meta), farShapes: Object.fromEntries(made.map(m => [m.meta.id, m.far])) })); process.exit(0); }

const metaText = read('data/landmarks-meta.json'), data = JSON.parse(metaText);
for (const { meta, far } of made) {
  const i = data.meta.findIndex(m => m.id === meta.id);
  if (i < 0) data.meta.push(meta); else data.meta[i] = meta;
  data.farShapes[meta.id] = far;
}
// -0 is kept as it was. JSON.stringify would drop its sign.
const next = JSON.stringify(data, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v, metaText.startsWith('{\n') ? 2 : undefined)
  .replaceAll('"__NEG_ZERO__"', '-0') + (metaText.endsWith('\n') ? '\n' : '');

const manTxt = read('chunks/manifest.json'), manifest = JSON.parse(manTxt), chunks = new Map(), targets = [];
const load = ck => {
  const meta = manifest.chunks[ck], buf = readFileSync(file('chunks/' + meta.file));
  const c = { ck, meta, buf, dec: decodeChunk(Uint8Array.from(buf).buffer) };
  chunks.set(ck, c);
  return c;
};
for (const { id, replaces } of SITES) for (const [ck, bi, h, area] of replaces) {
  const { pts: P, h: height } = (chunks.get(ck) ?? load(ck)).dec.buildings[bi], n = P.length / 2;
  if (isHiddenFootprint(P)) continue;
  let a = 0, cx = 0, cz = 0;
  for (let i = 0, j = n - 1; i < n; j = i++) { a += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1]; cx += P[i * 2] / n; cz += P[i * 2 + 1] / n; }
  assert.ok(Math.abs(height - h) < .06 && Math.abs(Math.abs(a / 2) - area) < 3, `${id}: footprint ${ck} #${bi} changed, fit the model again`);
  targets.push({ ck, bi, h: height, P, cx, cz });
}
if (CHECK) {
  assert.equal(targets.length, 0, 'generic blocks still stand inside the terminals');
  assert.ok(next === metaText, 'terminal metadata out of date');
  console.log('Bus terminals match the published data');
  process.exit(0);
}
if (targets.length) {
  for (const ck of Object.keys(manifest.chunks)) if (!chunks.has(ck)) load(ck);
  hideBuildings({ ROOT, manifest, manTxt, chunks, targets, tag: 'bus-terminals' });
}
if (next !== metaText) writeFileSync(file('data/landmarks-meta.json'), next);
console.log(`Bus terminals placed, ${targets.length} generic blocks retired`);
