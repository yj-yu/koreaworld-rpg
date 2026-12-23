import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene } from 'three';
import { createZeroHitch } from '../src/zero-hitch.js';
import { buildingLabels } from '../src/place-labels.js';

const groups = buildingLabels([
  [0, 0, 80, '한빛아파트 101동'], [20, 0, 90, '한빛아파트 102동'], [40, 0, 70, '한빛아파트 103동'],
  [3000, 0, 120, '한빛아파트'], [0, 0, 85, '101'], [0, 0, 86, '시립도서관'], [0, 0, 145, '중앙타워'],
]);
assert.deepEqual(groups.map(p => p.kind), ['apartment', 'apartment', 'civic', 'building']);
assert.equal(groups[0].x, 20);
assert.equal(groups[0].h, 90);

const context = new Proxy({ measureText: t => ({ width: t.length * 14 }) }, {
  get: (o, k) => o[k] ?? (() => {}),
});
Object.assign(globalThis, {
  document: { baseURI: new URL('../public/', import.meta.url).href, createElement: () => ({ getContext: () => context }) },
  window: {}, innerWidth: 1280, innerHeight: 720, Path2D: class {},
});
const scene = new Scene(), regional = [];

const cam = new PerspectiveCamera(65, 1280/720, .3, 24000);
const zh = createZeroHitch({ renderer: null, scene, camera: cam });
const { labels } = zh.createPlaceLabels([{ name: '구청', x: 0, z: 500, kind: 'campus' }], () => 0, [], [], null, () => regional);
cam.position.set(0, 28, 0);
cam.updateMatrixWorld();
const station = { x: 1300, z: -2600, name: '서울역', kind: 'station' };
assert.equal(labels.update(cam, 10, true), 0);
labels.addPlace(station);
await labels.ready();
labels.addPlace({ ...station, name: '겹친역' });
assert.equal(labels.update(cam, 10, false), 0);
assert.equal(labels.update(cam, 10, true), 1);
const sprite = scene.children.find(s => s.visible);
assert.equal(sprite.userData.name, '서울역');
assert.equal(sprite.material.depthTest, false);
assert.equal(sprite.distanceText, '2.9 km');
const version = sprite.material.map.version;
labels.update(cam, 10, true);
assert.equal(sprite.material.map.version, version);
scene.children.push({ name: 'news-marker', visible: true, position: sprite.position, scale: { x: .2, y: .075 } });
assert.equal(labels.update(cam, 10, true), 0);
regional.push({ x: -1300, z: -2600, name: '산성', kind: 'l' });
cam.position.y = 1100;
assert.ok(labels.update(cam, 10, true) > 0);
zh.updateLabels(labels, cam, true);
assert.ok(labels.every(s => !s.visible));
// A single focus label carries the extra information, even as the camera changes direction.
scene.children.pop();
const pair = zh.createPlaceLabels([
  { ...station, x: 350, z: -900 },
  { ...station, x: -650, z: -950, name: '이름이 길어서 한 줄에 들어가지 않는 역' },
], () => 0).labels;

cam.position.set(0, 28, 0);
cam.updateMatrixWorld();
await pair.ready();
assert.equal(pair.update(cam, 10, false), 2);
const primary = pair.find(s => s.distanceText);
const secondary = pair.find(s => !s.distanceText);
assert.equal(primary.distanceText, '970 m');
assert.ok(secondary.userData.compact.text.endsWith('…'));
assert.ok(secondary.material.opacity < primary.material.opacity);
assert.ok(secondary.userData.width < 256);
cam.position.x = -350;
cam.updateMatrixWorld();
assert.equal(pair.update(cam, 10, false), 2);
assert.equal(primary.distanceText, '');
assert.equal(secondary.distanceText, '1.0 km');
window.__i18n = { on: true, en: () => 'Subway', place: name => name === '서울역' ? 'Seoul Station' : 'A long station name' };
pair.update(cam, 10, false);
assert.equal(primary.userData.compact.text, 'Seoul Station');
assert.equal(secondary.userData.category, 'Subway');
console.log('Place labels OK');
