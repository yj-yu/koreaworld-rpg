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
let now = 1000;
Object.defineProperty(globalThis, 'performance', { value: { now: () => now }, configurable: true });
// A label appears only after its place has been ahead for a moment.
const settle = (labels, fly) => {
  now += 1000;
  labels.update(cam, 10, fly);
  now += 1000;
  return labels.update(cam, 10, fly);
};
const scene = new Scene(), regional = [];

const cam = new PerspectiveCamera(65, 1280/720, .3, 24000);
const zh = createZeroHitch({ renderer: null, scene, camera: cam });
const { labels } = zh.createPlaceLabels([500, 600].map(z => ({ name: '구청', x: 0, z, kind: 'campus' })), () => 0, [], [], null, () => regional);
cam.position.set(0, 28, 0);
cam.updateMatrixWorld();
const station = { x: 1000, z: -2600, name: '서울역', kind: 'station' };
assert.equal(labels.update(cam, 10, true), 0);
labels.addPlace(station);
await labels.ready();
labels.addPlace({ ...station, name: '겹친역' });
assert.equal(settle(labels, false), 0);
now += 1000;
assert.equal(labels.update(cam, 10, true), 0, 'a place just turned to does not flash its name');
assert.equal(settle(labels, true), 1);
const sprite = scene.children.find(s => s.visible);
assert.equal(sprite.userData.name, '서울역');
assert.equal(sprite.material.depthTest, false);
assert.equal(sprite.distanceText, '2.8 km');
const version = sprite.material.map.version;
labels.update(cam, 10, true);
assert.equal(sprite.material.map.version, version);
scene.children.push({ name: 'news-marker', visible: true, position: sprite.position.clone(), scale: { x: .2, y: .075 } });
assert.equal(settle(labels, true), 0);
scene.children.pop();
regional.push({ x: -1000, z: -2600, name: '산성', kind: 'l' });
assert.equal(settle(labels, true), 2, 'two places ahead in flight');
zh.updateLabels(labels, cam, true);
assert.ok(labels.every(s => !s.visible));

// On foot only the place ahead is named, never all of the view.
const town = [
  { ...station, x: 200, z: -900 },
  { ...station, x: -240, z: -950, name: '이름이 길어서 한 줄에 들어가지 않는 역' },
  { ...station, x: 900, z: -900, name: '옆쪽역' },
];
const walk = zh.createPlaceLabels(town, () => 0).labels;
const names = () => walk.filter(s => s.visible).map(s => s.userData.name);
await walk.ready();
assert.equal(settle(walk, false), 1);
assert.deepEqual(names(), ['서울역']);
assert.equal(walk.find(s => s.visible).distanceText, '920 m');

// A building in front hides the name behind it. A low one does not.
const block = top => ({ x0: 60, x1: 160, z0: -500, z1: -400, top, pts: [60, -500, 160, -500, 160, -400, 60, -400] });
const list = [block(20)], collider = { byChunk: new Map([['0,-1', list]]), extra: [] };
window.__game = { streamer: { collider } };
assert.equal(settle(walk, false), 1);
assert.deepEqual(names(), ['서울역']);
list[0] = block(80);
settle(walk, false);
assert.deepEqual(names(), ['이름이 길어서 한 줄에 들어가지 않는 역']);
// The other name is now shown as the main card and cut to fit.
assert.ok(walk.find(s => s.visible).userData.focus.text.endsWith('…'));
collider.byChunk.clear();
collider.extra = [block(80)];
settle(walk, false);
assert.ok(!names().includes('서울역'), 'modelled buildings hide names too');

// The chosen destination leads, even behind a building.
collider.extra.push({ ...block(900), z0: -160, z1: -100, x0: 0, pts: [0, -160, 160, -160, 160, -100, 0, -100] });
window.__game.map = { dest: { x: 1000, z: -2828, label: '한강공원' } };
assert.equal(settle(walk, false), 2);
const lead = walk.find(s => s.userData.kind === 'goal'), other = walk.find(s => s.visible && s !== lead);
assert.ok(lead.visible);
assert.equal(lead.distanceText, '3.0 km');
assert.equal(other.distanceText, '');
assert.ok(other.material.opacity < lead.material.opacity);
assert.ok(other.userData.width < 256);
window.__game.map.dest = { x: 0, z: -3000, label: '한강공원' };
settle(walk, false);
assert.ok(lead.visible && lead.position.y > 12, 'straight ahead: lifted above the head of the player');
assert.equal(lead.userData.left, 640);
window.__i18n = { on: true, en: s => s === '목적지' ? 'Destination' : s, place: name => name === '한강공원' ? 'Han River Park' : 'Long station' };
settle(walk, false);
assert.equal(lead.userData.focus.text, 'Han River Pa…');
assert.equal(lead.userData.category, 'Destination');
window.__game.map.dest = { x: 0, z: -40, label: '한강공원' };
settle(walk, false);
assert.ok(!walk.some(s => s.visible && s.userData.kind === 'goal'), 'gone on arrival');

// A tall building close by is named on its wall in view.
delete window.__game;
const tall = zh.createPlaceLabels([], () => 0, [[0, -150, 300, '중앙타워'], [60, -150, 300, '중앙타워']]).labels;
await tall.ready();
cam.position.set(0, 3, 0);
cam.updateMatrixWorld();
assert.equal(settle(tall, false), 1);
const y = tall[0].position.clone().project(cam).y;
assert.ok(Math.abs(y - .4) < 1e-6, 'name line ' + y);
console.log('Place labels OK');
