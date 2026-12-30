// 내리는 비와 눈(public/app-ext/precip.js): 맑으면 아무것도 만들지 않고, 세기만큼 늘고, 세계에 고정되고, 지붕 밑에서 옅어진다
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { BOXES, COUNT, PERIOD, WRAP, createPrecip, dropAt, layerOf, sheetPixels, wrap } from '../public/app-ext/precip.js';

{ // The distant rain texture must leave clear space, including next to lights.
  let seed = 7, draws = 0;
  const rgba = sheetPixels(() => { draws++; return (seed = seed * 16807 % 2147483647) / 2147483647; });
  let clear = 0, bright = 0;
  for (let i = 1; i < rgba.length; i += 4) {
    if (rgba[i] === 0) clear++;
    if (rgba[i] > 128) bright++;
  }
  assert.ok(clear > rgba.length / 4 * .65, 'no continuous veil between streaks');
  assert.ok(bright > rgba.length / 4 * .01, 'enough distinct bright streaks');
  assert.equal(draws, 2032, 'keep later snow and splash seeds unchanged');
  // Force every footprint across the lower right corner of the repeating tile.
  const edge = sheetPixels(() => 1 - 2 ** -32);
  const n = Math.sqrt(edge.length / 4);
  assert.ok(edge[4 * n + 1] && edge[4 * (2 * n - 1) + 1], 'wrap both axes');
}

const wait = ms => new Promise(r => setTimeout(r, ms)), P = new THREE.Vector3(0, 1.7, 0), wind = { x: 2, y: 0, z: 1 };
const camera = new THREE.PerspectiveCamera(60, 16 / 9, .1, 1000);
const see = (x, y, z) => { camera.position.set(x, y, z); camera.updateMatrixWorld(); };
const renderer = { getRenderTarget: () => null, getDrawingBufferSize: v => v.set(1920, 1080) };
const names = s => { const n = []; s.traverse(o => { if (o.name.startsWith('precip-')) n.push(o.name.slice(7)); }); return n.sort().join(); };
const shown = s => { const n = []; s.traverse(o => { if (o.name.startsWith('precip-') && o.visible) n.push(o.name.slice(7)); }); return n.sort().join(); };

{ // 날씨 모듈: 맑음, 바람, 박무에는 만들지 않음. 비와 튀는 물 둘, 눈 하나
  const scene = new THREE.Scene(), W = createWeatherSystem({ scene, autoFetch: false }), run = n => { for (let i = 0; i < n; i++) W.update(.1, P, 'noon'); };
  for (const m of ['clear', 'wind', 'haze']) { W.setWeather(m, true); run(3); await wait(30); run(3); assert.equal(names(scene), '', m); }
  W.setWeather('rain', true); run(1); await wait(150); run(3); assert.equal(shown(scene), 'rain,splash');
  W.setWeather('snow', true); run(60); assert.equal(shown(scene), 'snow');
  const material = scene.getObjectByName('precip-snow').material;
  const pixels = material.uniforms.uSheet.value.image.data;
  let holes = 0, flakes = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i] === 0) holes++;
    if (pixels[i] > 100) flakes++;
  }
  assert.ok(holes > pixels.length / 4 * .65, 'clear space between distant flakes even under a lamp');
  assert.ok(flakes > pixels.length / 4 * .005, 'keep bright flakes');
  assert.doesNotMatch(material.vertexShader, /grain = .*uPx/, 'zoom cannot change the repeat count');
  W.setWeather('clear', true); run(60); assert.equal(shown(scene), '', 'nothing drawn after it stops');
  assert.equal(names(scene), 'rain,snow,splash');
  W.dispose(); assert.equal(names(scene), '');
}
{ // 세기에 비례, 앞에서 잘라도 층 비율이 같음, 휴대폰은 적게
  const scene = new THREE.Scene(), S = createPrecip({ THREE, scene, root: scene }), off = { k: 0, amt: 0 }, n = k => { S.update(.03, P, { k, amt: 1 }, off, wind); return S.sets.rain.n; };
  assert.equal(n(1), COUNT.rain); assert.equal(n(.3), Math.round(COUNT.rain * .3)); assert.ok(COUNT.rain * 2 + COUNT.splash * 2 < 60000, 'triangles');
  const share = m => [0, 1, 2, 3].map(l => Array.from({ length: m }, (_, i) => layerOf(i)).filter(x => x === l).length / m), a = share(600), b = share(COUNT.rain);
  a.forEach((v, i) => assert.ok(v > 0 && Math.abs(v - b[i]) < .01, 'layer ' + i));
  globalThis.matchMedia = q => ({ matches: /coarse/.test(q) }); assert.equal(n(1), COUNT.rain / 2, 'phone'); delete globalThis.matchMedia;
  const storm = { k: 1, amt: 1 }, ranges = k => {
    S.update(.03, P, { ...storm, k }, { ...storm, k }, wind);
    return ['rain', 'splash', 'snow'].map(key => S.sets[key].mesh.geometry.drawRange.count / 3);
  };
  const game = globalThis.__game;
  try {
    globalThis.__game = { env: { quality: 'low' }, mobile: { enabled: false } };
    assert.deepEqual(ranges(1), [12000, 640, 16000], 'desktop Low');
    globalThis.__game.mobile.enabled = true;
    assert.deepEqual(ranges(1), [7200, 384, 9600], 'touch Low triangles');
    assert.deepEqual(ranges(.5), [3600, 192, 4800]);
    globalThis.matchMedia = () => ({ matches: true });
    for (const quality of ['med', 'high', 'low']) {
      globalThis.__game.env.quality = quality;
      assert.deepEqual(ranges(1), quality === 'low' ? [7200, 384, 9600] : [12000, 640, 16000]);
    }
  } finally {
    globalThis.__game = game;
    delete globalThis.matchMedia;
  }
  // 바람과 떨어진 거리는 되감아도 모든 상자에서 이어짐
  for (const [w, h] of BOXES) { assert.equal(PERIOD % w, 0); assert.equal(PERIOD % h, 0); for (let k = 12; k <= 20; k++) assert.equal(WRAP * k / 16 % h, 0); }
  S.dispose();
}
{ // 세계에 고정: 카메라가 움직인 만큼 방울이 반대로 가고, 넘어가면 상자 하나만큼 건너뜀. 서울에서 300 km 밖도 같음
  const scene = new THREE.Scene(), S = createPrecip({ THREE, scene, root: scene }); S.update(.03, P, { k: 1, amt: 1 }, { k: 0, amt: 0 }, wind);
  const mesh = S.sets.rain.mesh, at = (x, y, z) => { see(x, y, z); mesh.onBeforeRender(renderer, scene, camera); return S.uniforms.uOff.value.clone(); };
  for (const x0 of [0, -4365.6, 301234.5]) for (const step of [.4, 17, -900]) for (const [box] of BOXES) for (const seed of [.01, .37, .99]) {
    const a = dropAt(seed, at(x0, 2, 0).x, 0, 1, box) + x0, b = dropAt(seed, at(x0 + step, 2, 0).x, 0, 1, box) + x0 + step, j = (b - a) / box;
    assert.ok(Math.abs(j - Math.round(j)) < 1e-5, `drop moved with the camera: ${j}`); assert.ok(Math.abs(b - x0 - step) <= box / 2 + 1e-6);
  }
  assert.ok(Math.abs(S.uniforms.uPx.value - 2 * Math.tan(Math.PI / 6) / 1080) < 1e-6); assert.equal(wrap(-1, 144), 143);
  assert.match(mesh.material.vertexShader, /mod\(aSeed\.xyz \* box \+ uDrift \* vec3\(1\., k, 1\.\) - uOff, box\) - box \* \.5/, 'the shader does what dropAt does');
  S.dispose();
}
{ // 튀는 물은 잰 땅 높이에만, 지붕 밑은 건너뜀. 처마 밑이면 가까운 층이 옅어지고 실내에선 그리지 않음
  const scene = new THREE.Scene(), S = createPrecip({ THREE, scene, root: scene }), run = n => { for (let i = 0; i < n; i++) S.update(.05, P, { k: 1, amt: 1 }, { k: 0, amt: 0 }, wind); };
  let roof = x => x > 2 ? 9 : -Infinity; const st = {};
  see(0, 1.7, 0); globalThis.__game = { camera, st, surfaceAt: x => x < 0 ? .15 : 0, streamer: { collider: { roofAt: x => roof(x), roadCeilAt: () => Infinity } } };
  run(80); const c = S.sets.splash.mesh.geometry.attributes.aCell.array, sd = S.sets.splash.mesh.geometry.attributes.aSeed.array; let wet = 0;
  for (let i = 0; i < COUNT.splash; i++) { const y = c[i * 12], x = (c[i * 12 + 1] + sd[i * 16]) * 16; if (y < -1e5) assert.ok(x > 2); else { wet++; assert.ok(Math.abs(y - (x < 0 ? .15 : 0)) < 1e-6 && x <= 2); } }
  assert.ok(wet > COUNT.splash * .4, 'splashes ' + wet); assert.equal(S.uniforms.uCover.value, 0);
  const cell = S.sets.splash.mesh.geometry.attributes.aCell;
  cell.clearUpdateRanges();
  const version = cell.version;
  run(20);
  assert.equal(cell.version, version, 'unchanged fractional heights need no upload');
  const gpu = c.slice();
  globalThis.__game.surfaceAt = () => .37;
  run(5);
  assert.equal(cell.updateRanges.length, 1);
  const [{ start, count }] = cell.updateRanges;
  assert.ok(count < c.length);
  gpu.set(c.subarray(start, start + count), start);
  assert.deepEqual(gpu, c, 'queued updates cover all changes since the previous draw');
  assert.ok(gpu.includes(Math.fround(.37)), 'late road was sampled');
  roof = () => 5; run(40); assert.equal(S.uniforms.uCover.value, 1, 'under a roof'); assert.equal(shown(scene), 'rain,splash');
  st.hallEye = true; run(10); assert.equal(shown(scene), '', 'indoors'); st.hallEye = false; roof = () => -Infinity; run(60); assert.equal(S.uniforms.uCover.value, 0); assert.equal(shown(scene), 'rain,splash');
  delete globalThis.__game; S.dispose();
}
console.log('precip OK');
