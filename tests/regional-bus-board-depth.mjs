import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createBusBoards } from '../public/props-ext/bus-boards.js';

const read = file => JSON.parse(readFileSync(new URL('../public/' + file + '.json', import.meta.url)));
const specs = read('data/traffic-meta').shelterSpecs;
const f = Math.fround;
const fixtures = [
  ['-2_27', -317117], ['5_16', 936799], ['4_3', 679682], ['-3_17', -458115],
  ['-1_6', -17869], ['-1_-1', -156923], ['-1_16', -143479],
];

// Compare Float32 text vertices against both edges of the transformed
// box, not just its nominal local plane. The pole gap used to be 3 mm.
for (const [tile, east] of fixtures) {
  const [u, v, tx, tz, name, ref, routes] = read('korea/bs_' + tile).find(r => r[0] === east);
  const matrix = new Float32Array(16);
  const yaw = Math.atan2(-tz, tx);
  const c = f(Math.cos(yaw)), s = f(Math.sin(yaw));
  const x = f(u / 10), z = f(v / 10);
  matrix[0] = c; matrix[2] = -s; matrix[12] = x; matrix[14] = z;
  const host = { count: 1, instanceMatrix: { array: matrix },
    userData: { busLabels: [{ regionalStop: { name, ref, routes } }] } };
  const scene = { userData: { busLabelView: { x, z } }, getObjectByName: () => host, add() {} };
  const pole = [], headers = [], faces = new Set();
  let meshes = 0;
  const api = createBusBoards({
    line(atlas, uv, p, a, b, text, px, pz, nx, nz, hw, y) {
      const local = (px - x) * c - (pz - z) * s;
      const kind = local > 4 ? 8 : local < -1.5 ? 9 : y > 2.5 ? 4 : 3;
      const [width, , depth, ox, , oz] = specs.find(row => row[7] === kind);
      const side = Math.sign(nx * s + nz * c);
      const front = oz + side * depth / 2;
      const distance = (a, b) => (f(a) - x) * nx + (f(b) - z) * nz;
      const edge = dx => distance(x + dx * c + front * s, z - dx * s + front * c);
      const limit = Math.max(edge(ox - width / 2), edge(ox + width / 2));
      for (const off of [-hw, 0, hw]) {
        assert.ok(distance(px + nz * off, pz - nx * off) > limit, name + ' on ' + kind);
      }
      faces.add(kind + ':' + side);
      if (kind === 8) pole.push(text);
      if (kind === 3 && text === name) {
        assert.ok(Math.abs(local - ox) + hw < width / 2 && hw >= .75);
        headers.push(side);
      }
      p.push(0, 0, 0);
    },
    legendMesh(atlas, p) {
      meshes++;
      return { geometry: { attributes: { color: { array: new Float32Array(p.length) } }, dispose() {} },
        removeFromParent() {} };
    },
  }, scene);
  assert.equal(meshes, 1);
  assert.deepEqual(headers, [-1, 1]);
  assert.equal(faces.size, 5);
  assert.equal(pole[0] + pole[1], name);
  if (name.includes('4.5')) assert.ok(pole.some(text => text.includes('4.5')));
  if (ref) assert.ok(pole.includes(ref));
  if (routes) assert.deepEqual(pole.slice(2 + Number(!!ref)), routes.split(';').slice(0, 15));
  api.dispose();
}
console.log('Regional shelter panel depth and captions passed on', fixtures.length, 'tiles');
