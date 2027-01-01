// node tests/wolmi-lookout.mjs
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { support } from '../public/coast/wolmi-lookout.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const id = 'incheon-wolmi-observatory';
const meshes = await landmarkMeshes({ id, glb: 'models/heroes/' + id + '.glb' });
const position = new Vector3(-32884.49, 82.49, 10750.76);
const entry = { nearLoaded: true, nearGroup: { position, visible: true } };
const coll = new ChunkCollider(), decks = coll.solids = createSolids();
const ray = new Raycaster();
for (const dy of [0, 1.3]) {
  position.y += dy;
  const { x, y, z } = position;
  const walls = [], floors = [];
  for (const b of support(entry)) {
    if (b.walkableRoof) floors.push({ low: b.bottom, top: b.top, pts: b.pts.map(([u, v]) => [u - x, v - z]) });
    else walls.push({ ...b, low: b.bottom, pts: b.pts.flat() });
  }
  coll.addExtra(walls);
  const deck = decks.add(floors);
  decks.move(deck, x, 0, z, 0, 1);
  let rails = 0;
  // 실제 모델을 안에서 바깥으로 본 낮은 난간과 보행 충돌을 한 칸씩 대조한다.
  for (let i = 0; i < 32; ++i) {
    const angle = Math.PI * (i + .5) / 16;
    const dir = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    ray.set(dir.clone().multiplyScalar(8).setY(2.9), dir);
    const railing = ray.intersectObjects(meshes)[0]?.distance < 2;
    if (railing) ++rails;
    const p = dir.clone().multiplyScalar(9.1).add(position);
    assert.equal(!!coll.push(p, .35, y + 2.5), railing, '난간 ' + i);
    assert.equal(decks.top(x + dir.x * 7, z + dir.z * 7, y + 3), y + 2);
  }
  assert.equal(rails, 15);
  const p = position.clone().add(new Vector3(9.6, 0, 0));
  coll.push(p, .35, y - 2.3);
  assert(p.x - x > 9.8, '동쪽 옹벽 아래 진입 차단');
  const nw = position.clone().add(new Vector3(-6.5, 2, -6.5));
  assert(!coll.push(nw, .35, y + 2.5), '북서쪽 보행로 개방');
  coll.removeExtra(walls);
  decks.remove(deck);
  assert(!coll.extra.length && !decks.list.length);
}
entry.nearGroup.visible = false;
assert.deepEqual(support(entry), []);
assert.deepEqual(support({ nearLoaded: false, get nearGroup() { throw Error('불필요한 장면 생성'); } }), []);
console.log('월미전망대 옹벽, 난간, 북서 진입로, 재배치와 해제 통과');
