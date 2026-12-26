// Derive a closed, banked path from the actual landmark rails, including the vertical dive.
// Run from the project root with node scripts/extract-draken-way.mjs after changing the GLB.
// No copy of the landmark is fetched by the rides code. The output uses Everland's way format.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Vector3 } from 'three';
import { add, spin } from '../public/rides/everland/turns.js';
import { rowsOf, bends, clock } from './regional-landmarks/everland/timetable.mjs';

export async function rails() {
  const doc = await new NodeIO().registerExtensions([KHRMeshQuantization]).read('public/models/heroes/gyeongju-world.glb');
  const node = doc.getRoot().listNodes().find(n => n.getName() === 'gyeongju-world-steel');
  const mesh = node.getMesh().listPrimitives()[0], scale = node.getScale()[0];
  const pos = mesh.getAttribute('POSITION').getArray(), rgb = mesh.getAttribute('COLOR_0').getArray();
  const paint = i => rgb[i * 3] * 65536 + rgb[i * 3 + 1] * 256 + rgb[i * 3 + 2];
  // gen-gyeongju-world builds the two rails in pairs, interleaved with cross ties.
  // Each beam has four quads. The mean of the first corner of each quad gives its axis.
  const end = i => {
    const v = new Vector3();
    for (let j = 0; j < 4; j++) v.add(new Vector3().fromArray(pos, 3 * (i + 4*j)));
    return v.multiplyScalar(scale / 4);
  };
  const pts = [], across = [];
  for (let i = 0; ; ) {
    if (paint(i) !== 0xff6b0a || paint(i + 16) !== 0xff6b0a) throw Error('Missing rail pair');
    const a = end(i), b = end(i + 16);
    if (Math.abs(a.distanceTo(b) - 1.64) > .01) throw Error('Different Draken gauge');
    pts.push(a.clone().lerp(b, .5)); across.push(b.sub(a).normalize());
    const next = end(i + 3).lerp(end(i + 19), .5);
    if (next.distanceTo(pts[0]) < .01) break;
    i += 32;
    while (paint(i) === 0xc83d04) i += 16;
  }
  const n = pts.length, up = pts.map((p, i) => {
    const f = pts[(i + 1) % n].clone().sub(pts[(i + n - 1) % n]);
    return across[i].cross(f).normalize().toArray();
  });
  // Near vertical the local right rail can switch sides. Keep the up vector continuous.
  for (let i = 1; i < n; i++) if (up[i].reduce((s, x, j) => s + x * up[i - 1][j], 0) < 0) up[i] = up[i].map(x => -x);
  // The nose stops just past the middle of the covered station. Leave room for the back row.
  const first = pts.findIndex(p => p.z > -46 && p.x > -24 && p.x < -18);
  const move = a => [...a.slice(first), ...a.slice(0, first)];
  return { pts: move(pts.map(p => p.toArray())), up: move(up) };
}

export async function makeWay() {
  const { pts, up } = await rails();
  const r = rowsOf(pts, up, 1.8, true);
  const y = r.pts.map(p => p[1]), limits = bends(r, 2.8);
  // The outer seats travel faster on a tight bend. Let the last two rows clear the
  // curve before releasing the speed limit. Bring the nose to rest before the dive.
  const hold = r.pts.findIndex(([x,y,z]) => x < -44 && y > 60 && z < 54);
  for (const x of [-2.48, 2.48]) {
    const pts = r.pts.map((p, i) => add(p, spin(r.q[i], [x, 1.89, 0])));
    bends({ ...r, pts }, 2.7).forEach((v, i) => {
      for (let j = i - 1; j <= i + 4; j++) if (j >= 0 && j < r.n) limits[j] = Math.min(limits[j], v);
    });
  }
  for (let i = 0; i <= hold + 1; i++) limits[i] = Math.min(limits[i], 5 * r.step * Math.abs(i - hold));
  const t = clock([...y, y[0]], r.step, { floor: 3.4, cap: 32.5, glide: 6, limit: [...limits, limits[0]], slow: 16 });
  const rows = r.pts.flatMap((p, i) => [...p.map(x => +x.toFixed(4)), ...r.q[i].map(x => +x.toFixed(6))]);
  return { hold, n: r.n, step: +r.step.toFixed(6), closed: true, rows, times: t.map(x => +x.toFixed(5)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { rows, times, ...way } = await makeWay();
  const format = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => '    ' + a.slice(n*i, n*(i+1)).join(',') + ',').join('\n');
  writeFileSync('public/rides/regional/draken-way.js',
    '// Generated from models/heroes/gyeongju-world.glb by node scripts/extract-draken-way.mjs\n' +
    'export const way = {\n  hold: ' + way.hold + ', n: ' + way.n + ', step: ' + way.step + ', closed: true,\n' +
    '  rows: [\n' + format(rows, 14) + '\n  ],\n  times: [\n' + format(times, 12) + '\n  ],\n};\n');
}
