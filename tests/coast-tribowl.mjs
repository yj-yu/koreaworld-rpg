// node tests/coast-tribowl.mjs
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { surfaces } from '../public/coast/assemble.js';
import { support } from '../public/coast/tribowl.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const id = 'songdo-tri-bowl';
const meshes = await landmarkMeshes({ id, glb: 'models/heroes/' + id + '.glb' });
const position = new Vector3(-30279.53954, 0, 19106.6995);
const entry = { nearLoaded: true, nearGroup: { position, visible: true } };
const decks = createSolids(), ray = new Raycaster(), down = new Vector3(0, -1, 0);
for (const y of [0, 2, 3]) {
  position.y = y;
  const { x, z } = position, { walls, floors } = surfaces(position, support(entry));
  assert.equal(walls.length, 0);
  assert.equal(floors.length, 2);
  const bridge = decks.add(floors);
  decks.move(bridge, x, 0, z, 0, 1);
  // 공개 상세 지형에서 다리 중간의 바닥은 0.4m까지 내려간다.
  if (y === 2) assert.equal(decks.top(x - 9.2, z + 20, .4 + 2.1), y + .42);
  // 정지 직전의 반올림 오차로 꺾이는 점에서 추락하지 않아야 한다.
  for (const [u, v] of [[-9.8, 49.95], [-9.4, 30], [-9, 9.5], [-9.00001, 9.49999], [-5, 11.7], [0, 14.5]]) {
    ray.set(new Vector3(u, .8, v), down);
    const visible = ray.intersectObjects(meshes)[0].point.y;
    assert.ok(Math.abs(visible - .42) < .01);
    const top = decks.top(x + u, z + v, Infinity);
    assert.equal(top, y + .42);
    assert.ok(decks.under({ x: x + u, y: top, z: z + v }), '다리 위에서는 수영하지 않는다');
  }
  for (const [u, v] of [[-9.8, 50.05], [-10.93, 30], [-7.87, 30], [-9, 8], [-5, 14]])
    assert.equal(decks.top(x + u, z + v, Infinity), -Infinity, '보행로와 연못으로 넓히지 않는다');
  decks.remove(bridge);
  assert.equal(decks.top(x - 9, z + 9.5, Infinity), -Infinity);
}
entry.nearGroup.visible = false;
assert.deepEqual(support(entry), []);
assert.deepEqual(support({ nearLoaded: false }), []);
console.log('송도 트라이보울 진입교 두 구간과 보행 경계, 표고 교체, 이탈 통과');
