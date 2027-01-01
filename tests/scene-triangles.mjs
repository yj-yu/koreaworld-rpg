import assert from 'node:assert/strict';
import { phoneLimit, phoneTarget, sceneStats, sweep, views } from './helpers/scene-triangles.mjs';

const samples = (total, heritage = 0) => Array.from({ length: views }, () => [total, heritage]);
assert.equal(phoneTarget, 1_000_000);
assert.equal(phoneLimit, 1_500_000);
assert.equal(sceneStats(samples(phoneTarget)).aboveTarget, false);
assert.equal(sceneStats(samples(phoneTarget + 1)).aboveTarget, true);
assert.equal(sceneStats(samples(phoneTarget + 1)).over, false);
assert.equal(sceneStats(samples(7_000_000, 6_000_000)).aboveTarget, false);
assert.equal(sceneStats(samples(phoneLimit)).aboveTarget, true);
assert.equal(sceneStats(samples(phoneLimit)).over, false);
assert.equal(sceneStats(samples(phoneLimit + 1)).over, true);
assert.equal(sceneStats([[7_000_000, 0], ...samples(800_000).slice(1)]).over, false);
assert.equal(sceneStats(samples(7_000_000, 5_500_000)).over, false);
assert.equal(sceneStats(samples(7_000_001, 5_500_000)).over, true);
// Subtract before finding the median. The two heaviest views have different content.
const mixed = [...samples(1_600_000).slice(0, 5), ...samples(1_900_000, 100_000).slice(0, 2),
  ...samples(3_000_000, 2_000_000).slice(0, 5)];
assert.equal(sceneStats(mixed).ordinary, 1_600_000);
assert.throws(() => sceneStats([]));
assert.throws(() => sceneStats(samples(0)));
assert.throws(() => sceneStats(samples(1, 2)));

// Only actual draw deltas under a known model root qualify. Names on other props
// and the street around a palace do not exempt the whole view.
const scene = { name: 'seoul-hero-landmarks' };
const camera = { quaternion: { clone() {}, copy() {} }, rotateOnWorldAxis() {}, updateMatrixWorld() {} };
const direct = function (_camera, _scene, n) { this.info.render.triangles += n; };
const renderer = {
  info: { render: {} }, renderBufferDirect: direct,
  render() {
    this.info.render.triangles = 0;
    const draw = (n, name) => this.renderBufferDirect(camera, scene, n, null, { parent: { name, parent: scene } });
    draw(4_000_000, 'khs-geunjeongjeon');
    draw(500_000, 'survey-15115264');
    draw(1_400_000, 'lm-near-palace-gyeongbokgung');
    draw(100_001, 'survey-unknown');
  }
};
globalThis.window = { __game: { env: { quality: 'low' }, renderer, camera, scene, THREE: { Vector3: class {} } } };
try {
  const sample = () => sweep({ count: views, names: ['khs-geunjeongjeon', 'survey-15115264'] });
  assert.deepEqual(sample(), samples(6_000_001, 4_500_000));
  assert.equal(sceneStats(sample()).over, true);
  renderer.render = () => { throw Error('draw failed'); };
  assert.throws(sample, /draw failed/);
  assert.equal(renderer.renderBufferDirect, direct);
} finally { delete globalThis.window; }
console.log('[PASS] Scene medians and per-draw heritage exclusions');
