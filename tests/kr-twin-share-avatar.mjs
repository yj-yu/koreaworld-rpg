import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { buildShareUrl, clampStars, composeDims } from '../public/share/share.js';
import { kstStamp, layout, safeName } from '../public/journey/postcard-core.js';
import {
  sunPosition, sunTimes, kst, sceneForSun, meteoUrl, airUrl,
  decodeChunk, ringArea, inRing, ringDist, lineDist, pickBuilding, chunkGeoJSON, rowError,
} from '../public/twin/twin-core.js';
import { createMotion } from '../public/avatar/avatar-motion.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
}

// 1. Share links and postcard safety across nationwide Korea
test('buildShareUrl encodes nationwide coordinates and strips control chars', () => {
  const jeju = buildShareUrl('https://yj-yu.github.io/koreaworld-rpg/', {
    lat: 33.49962, lon: 126.53119, label: '제주시청\n\t광장',
  });
  const u = new URL(jeju);
  assert.equal(u.searchParams.get('lat'), '33.49962');
  assert.equal(u.searchParams.get('lon'), '126.53119');
  assert.equal(u.searchParams.get('label'), '제주시청광장');

  const clamped = new URL(buildShareUrl('https://yj-yu.github.io/koreaworld-rpg/', {
    lat: 999, lon: -999, label: '극한',
  }));
  assert.equal(clamped.searchParams.get('lat'), '85.00000');
  assert.equal(clamped.searchParams.get('lon'), '-180.00000');

  assert.equal(
    buildShareUrl('https://yj-yu.github.io/koreaworld-rpg/', { lat: NaN, lon: 127 }),
    'https://yj-yu.github.io/koreaworld-rpg/',
  );
});

test('composeDims and clampStars guard zero, negative, and NaN inputs', () => {
  assert.deepEqual(composeDims(0, 0), { W: 1200, H: 675 });
  assert.deepEqual(composeDims(-100, NaN), { W: 1200, H: 675 });
  assert.deepEqual(composeDims(3200, 1600), { W: 1600, H: 800 });
  assert.equal(clampStars(NaN), 0);
  assert.equal(clampStars(-3), 0);
  assert.equal(clampStars(9), 5);
  assert.equal(clampStars('4.2'), 4);
});

test('postcard-core guards zero dims, NaN timestamps, and null names', () => {
  const z = layout(0, 0);
  assert.ok(Number.isFinite(z.W) && z.W > 0 && Number.isFinite(z.H) && z.H > 0);
  const bad = layout(NaN, -50);
  assert.ok(Number.isFinite(bad.W) && bad.W > 0 && Number.isFinite(bad.H) && bad.H > 0);
  const st = kstStamp(NaN);
  assert.match(st.day, /^\d{4}\.\d{2}\.\d{2}$/);
  assert.match(st.file, /^\d{8}-\d{4}$/);
  assert.equal(safeName(null), 'postcard');
  assert.equal(safeName(undefined), 'postcard');
  assert.equal(safeName('///'), 'postcard');
});

// 2. Nationwide digital twin core guards
test('twin-core sun and URLs work nationwide and guard NaN inputs', () => {
  const summer = new Date('2026-06-21T03:00:00Z'); // noon KST
  const seoul = sunTimes(summer, 37.5665, 126.978);
  const busan = sunTimes(summer, 35.1796, 129.0756);
  const jeju = sunTimes(summer, 33.4996, 126.5312);
  assert.ok(busan.rise.valueOf() < seoul.rise.valueOf(), 'Busan sunrise should precede Seoul');
  assert.ok(jeju.rise.valueOf() < jeju.noon.valueOf() && jeju.noon.valueOf() < jeju.set.valueOf());

  const badSun = sunPosition(new Date(NaN), NaN, Infinity);
  assert.ok(Number.isFinite(badSun.alt) && Number.isFinite(badSun.az));
  const badTimes = sunTimes(new Date(NaN), NaN, NaN);
  assert.ok(badTimes.noon instanceof Date && Number.isFinite(badTimes.noon.valueOf()));
  assert.equal(kst(new Date(NaN)), '-');
  assert.equal(sceneForSun({ alt: NaN, az: NaN }), 'noon');

  const mUrl = meteoUrl(NaN, Infinity);
  const aUrl = airUrl(NaN, -Infinity);
  assert.ok(!mUrl.includes('NaN') && !mUrl.includes('Infinity'));
  assert.ok(!aUrl.includes('NaN') && !aUrl.includes('Infinity'));
});

test('twin-core decodeChunk, geometry, GeoJSON, and rowError handle malformed inputs', () => {
  assert.throws(() => decodeChunk(new ArrayBuffer(8)), /chunk truncated/);
  assert.throws(() => decodeChunk(null), /chunk truncated/);
  assert.equal(ringArea(new Float32Array(0)), 0);
  assert.equal(inRing(new Float32Array(2), 0, 0), false);
  assert.equal(inRing(new Float32Array([0, 0, 10, 0, 10, 10]), NaN, 5), false);
  assert.equal(ringDist(new Float32Array(0), 0, 0), Infinity);
  assert.equal(lineDist(new Float32Array(2), NaN, 0), Infinity);
  assert.equal(pickBuilding([], NaN, 0), -1);

  const geo = chunkGeoJSON(
    { tx: 0, tz: 0, buildings: [{ h: 10, k: 3, hEst: 0, flags: 0, pts: new Float32Array([0, 0, 10, 0, 10, 10]) }], roads: [] },
    { lat: NaN, lon: NaN, kx: 0, kz: 0 },
  );
  const coord = geo.features[0].geometry.coordinates[0][0];
  assert.ok(Number.isFinite(coord[0]) && Number.isFinite(coord[1]));

  const badRow = rowError({ sim: NaN, target: 100 });
  assert.ok(Number.isFinite(badRow.err) && badRow.cls === 'weak');
  const badR = rowError({ metric: 'r', sim: NaN });
  assert.ok(Number.isFinite(badR.err) && badR.cls === 'weak');
});

// 3. Avatar motion resilience
test('createMotion step survives NaN, Infinity, and negative dt/spd', () => {
  const motion = createMotion();
  const res1 = motion.step(NaN, { mode: 'walk', onGround: true, yaw: NaN }, null, NaN, false);
  const res2 = motion.step(Infinity, { mode: 'walk', onGround: false, vy: NaN }, null, -5, false);
  const res3 = motion.step(-1, { mode: 'walk', onGround: true, yaw: 0.5 }, null, 2.0, false);
  assert.ok(typeof res1.hold === 'boolean' && typeof res2.hold === 'boolean' && typeof res3.hold === 'boolean');
  for (const k of ['t', 'swW', 'swB', 'swC', 'air', 'vy', 'landT', 'hitT', 'sitW', 'fallW', 'jumpW', 'moveW', 'runW', 'turn', 'idleW']) {
    assert.ok(Number.isFinite(motion.mo[k]), `mo.${k} must stay finite, got ${motion.mo[k]}`);
  }
});

// 4. Static lifecycle and punctuation checks
test('share.js, twin.js, and avatar.js maintain clean disposal and no banned punctuation', () => {
  const shareSrc = fs.readFileSync('public/share/share.js', 'utf8');
  assert.ok(shareSrc.includes('activeClose?.()'), 'share.js must close prior modal before reopening');
  assert.ok(shareSrc.includes('aria-pressed'), 'share.js stars must expose aria-pressed');
  assert.ok(shareSrc.includes('c.width = c.height = 0'), 'share.js must release temporary canvas');

  const twinSrc = fs.readFileSync('public/twin/twin.js', 'utf8');
  assert.ok(twinSrc.includes('chunkCache.delete(k)'), 'twin.js must evict failed chunk promises');
  assert.ok(twinSrc.includes('b.pts.length < 4'), 'twin.js highlight must guard degenerate polygons');
  assert.ok(twinSrc.includes('function dispose()') && twinSrc.includes('langObs.disconnect()'), 'twin.js must expose clean dispose()');

  const avatarSrc = fs.readFileSync('public/avatar/avatar.js', 'utf8');
  assert.ok(avatarSrc.includes('player?.dispose()'), 'avatar.js dispose must release the body of the player');

  for (const file of [
    'public/share/share.js',
    'public/journey/postcard-core.js',
    'public/twin/twin-core.js',
    'public/twin/twin.js',
    'public/avatar/avatar-motion.js',
    'public/avatar/avatar.js',
    'tests/kr-twin-share-avatar.mjs',
  ]) {
    const txt = fs.readFileSync(file, 'utf8');
    assert.ok(!/[\u2014\u2013\u00b7]/.test(txt), `${file} contains banned punctuation`);
  }
});

console.log(`kr-twin-share-avatar: ${passed} tests passed`);
