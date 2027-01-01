// The shopping streets of data/streets/ (scripts/streets/README.md): boxes of their own, every wall on its own building, files up to date, neighbours together.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { AREAS, BUILT, streetAt } from '../scripts/streets/areas.mjs';
import { modelsOver, outputs, row, wallsOf } from '../scripts/streets/build.mjs';
import { areaOf, check, src } from '../scripts/snu-station/fronts.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
import { DISTRICTS, around, createStorefronts } from '../public/props-ext/storefronts.js';
import { STREETS } from '../public/props-ext/street-areas-list.js';
import { streetWalls, streetsNear, wallRow } from '../public/props-ext/street-areas.js';
import { loadWorkerData } from '../src/worker-init-data.js';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'), json = p => JSON.parse(read(p)), there = p => fs.existsSync(new URL('../' + p, import.meta.url));

// The table: no two boxes share a wall
const all = Object.entries(AREAS);
for (const [i, [k, { box: a, ko, gu }]] of all.entries()) {
  assert.match(k, /^[a-z]+$/); assert.ok(ko && gu && a[0] < a[1] && a[2] < a[3], k);
  for (const [l, { box: b }] of all.slice(i + 1)) assert.ok(a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2], `${k} and ${l} overlap`);
  assert.ok(!DISTRICTS.some(d => d.files.some(f => f === k || f.startsWith(k + '-'))), `${k}: the name of an older district`);
}
for (const k of fs.readdirSync(new URL('../data/', import.meta.url)).includes('streets') ? fs.readdirSync(new URL('../data/streets/', import.meta.url)) : []) assert.ok(AREAS[k], `data/streets/${k} is not in scripts/streets/areas.mjs`);

// Files
for (const [p, text] of outputs()) assert.ok(there(p) && read(p) === text, `${p}: run node scripts/streets/build.mjs`);
assert.deepEqual(Object.keys(STREETS), BUILT);

// A row says to the worker what the same entry in building-colors.json would say
const sample = { wall: '#c8b49a', roof: '#334455', accent: '#101820', style: 'brick', detail: ['band', 'sign'], floors: 5, bayWidth: 3.4, windows: 'piers' }, plain = { wall: '#223038', style: 'glass' };
{
  const [chunk, i, x, z, k] = (() => { for (const k of Object.keys(AREAS)) { const [x0, , z0] = AREAS[k].box, id = Math.floor(x0 / 500) + 1 + '_' + (Math.floor(z0 / 500) + 1); if (!there(`public/chunks/c_${id}.bin`)) continue; const B = buildingsOf(id); for (let i = 0; i < B.length; i++) { const [x, z] = centre(B[i].pts); if (streetAt(x, z) === k) return [id, i, x, z, k]; } } })();
  const e = { id: `${chunk}/${i}`, at: [x, z], n: 'test' }, was = globalThis.fetch;
  globalThis.fetch = async u => new Response(String(u).includes('building-colors') ? JSON.stringify({ buildings: [sample, plain].map(s => ({ ...s, lat: 37.5665 - z / 110950, lon: 126.978 + x / 88237.38, r: 2 })) }) : '{}');
  let init; try { init = await loadWorkerData(p => 'http://x/' + p); } finally { globalThis.fetch = was; }
  [sample, plain].forEach((s, n) => wallRow(row({ ...e, ...s }, k)).forEach((v, j) => assert.ok(Math.abs(v - init.bldgColors[n][j]) < (j < 2 ? .02 : 1e-6), `column ${j} of a row: ${v}, ${init.bldgColors[n][j]}`)));
  assert.throws(() => row({ ...e, ...sample, windows: 'round' }, k), /unknown/); assert.throws(() => row({ ...e, ...sample, at: [x + 9, z] }, k), /now stands/);
}

// Walls, heights and fronts of every area that is built
const linear = v => (v = parseInt(v, 16) / 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
for (const k of BUILT) {
  const seen = new Set(); let looked = 0, walls = [];
  for (const e of wallsOf(k)) {
    if (AREAS[k].regional) {
      const [x, z] = row(e, k), id = x + ',' + z;
      assert.ok(!seen.has(id), id); seen.add(id);
      assert.ok(e.source && e.estimated?.length && e.look, id);
      assert.ok(linear(e.wall.slice(5)) - linear(e.wall.slice(1, 3)) < .055, id);
      continue;
    }
    const [chunk, i] = e.id.split('/'), B = buildingsOf(chunk), [x, z] = centre(B[+i].pts);
    assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
    assert.ok(e.source && e.estimated?.length, `${k} ${e.id}: name the source and what is estimated`);
    assert.ok(linear(e.wall.slice(5)) - linear(e.wall.slice(1, 3)) < .055, `${k} ${e.id}: too blue, the shader would choose its own cladding`);
    assert.ok(!B.some((q, j) => { const [u, v] = centre(q.pts); return j !== +i && q.h > 4.1 && Math.hypot(u - x, v - z) < 2; }), `${k} ${e.id}: a neighbour shares its centre`);
  }
  if (there(`data/streets/${k}/heights.json`)) for (const r of json(`data/streets/${k}/heights.json`).rows) {
    const [chunk, i] = r.id.split('/'), h = buildingsOf(chunk)[+i].h;
    assert.ok(Math.abs(h - r.to) < .06, `${k} ${r.id}: ${h} m on the map, ${r.to} m in the list. Run node scripts/streets/build.mjs --heights`);
    assert.deepEqual(modelsOver(...centre(buildingsOf(chunk)[+i].pts)), [], `${k} ${r.id}: a landmark model stands here, leave its base low`);
    assert.ok(r.est && r.source, `${k} ${r.id}: a height needs its source and the mark of an estimate`);
  }
  if (fs.existsSync(src(k))) {
    const j = JSON.parse(fs.readFileSync(src(k), 'utf8'));
    walls = j.walls;
    assert.deepEqual(check(k, j), []);
    for (const w of walls) {
      if (AREAS[k].regional) {
        if (w.note === 'estimate') continue;
        const m = /^estimate, photo(?: description)? (https:\/\/\S+) (.+)/.exec(w.note);
        assert.ok(m && j.references.some(r => r.url === m[1] && m[2].startsWith(r.look)), `${k} ${w.at}: missing reference`);
      } else {
        assert.match(w.note, /^(road view of Kakao Map|estimate)/, `${k} ${w.at}`);
      }
      if (w.note !== 'estimate') looked++;
    }
  }
  console.log(`  ${k}: ${seen.size} walls, ${walls.length} shop walls, ${looked} of them with a reference`);
}

// Neighbours: at a border both files are asked for, and an older district beside a street too
const two = { a: [0, 400, 5000, 5400], b: [405, 800, 5000, 5400] };
assert.deepEqual(streetsNear(402, 5200, 0, two), []); assert.deepEqual(streetsNear(402, 5200, 120, two), ['a', 'b']); assert.deepEqual(streetsNear(200, 5200, 120, two), ['a']);
assert.deepEqual(around(402, 5200, two).files, ['a', 'b']); assert.deepEqual(around(402, 5200, two).tiles, [[-1, 0, 9, 10], [0, 1, 9, 10]]);
assert.deepEqual(around(-4390, 1300, { seogang: AREAS.seogang.box }).files, ['hongdae-red-road', 'hongdae-station', 'hongdae-club', 'seogang']);
assert.equal(areaOf(500, 400), 'myeongdong'); assert.equal(areaOf(0, 700), 'namdaemun'); assert.equal(areaOf(2300, -600), 'gwangjang'); assert.equal(areaOf(0, 60000), null);

// A file comes once, when it is needed, and again after a failure
const got = [], was = globalThis.fetch; let ok = false;
globalThis.fetch = async u => { got.push(String(u)); return { ok, status: 500, json: async () => ({ walls: [[100, 5100, '#808080', 0, 0, 200, 0]] }) }; };
try {
  const url = import.meta.url; // the module's own address is a file here, so a loader with an http address is made from its text
  const text = read('public/props-ext/street-areas.js').replaceAll('import.meta.url', '"https://game.test/props-ext/street-areas.js"').replace("'./street-areas-list.js'", JSON.stringify(new URL('../public/props-ext/street-areas-list.js', url).href));
  const m = await import('data:text/javascript,' + encodeURIComponent(text)), s = m.streetWalls(undefined, two);
  assert.equal(s.want(5000, 0, 350), undefined); assert.equal(got.length, 0, 'nothing is fetched far away');
  await s.want(200, 5200, 100); assert.deepEqual(s.rows(200, 5200, 100), []); ok = true;
  await Promise.all([s.want(200, 5200, 100), s.want(210, 5200, 100)]);
  assert.deepEqual(got, Array(2).fill('https://game.test/data/street-walls/a.json')); assert.equal(s.rows(200, 5200, 100).length, 1); assert.equal(s.rows(200, 5200, 100)[0].length, 14); assert.equal(s.want(200, 5200, 100), undefined);
} finally { globalThis.fetch = was; }
assert.equal(streetWalls().want(1e6, 1e6, 0), undefined);

// Over a border on foot: the fronts of the first area stand while the second file is on its way, then both stand. A teleport far away clears them.
{
  const bay = { k: 'cafe' }, wall = x => ({ at: [x, 5200], face: 180, bays: [bay, bay] }), files = { a: { walls: [wall(280)] }, b: { walls: [wall(440)] } }, asked = [];
  const geo = new THREE.BufferGeometry(), P = [], N = [], U = [];
  for (const x of [280, 440]) { P.push(x - 4, 0, 5200, x + 4, 0, 5200, x + 4, 4.2, 5200, x - 4, 4.2, 5200); for (let i = 0; i < 4; i++) N.push(0, 0, 1); U.push(0, 1024, 2, 1024, 2, 1025, 0, 1025); }
  for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  const tile = { tx: 0, tz: 10, group: { userData: { shopGeo: geo } } }, position = new THREE.Vector3(230, 1.6, 5205), scene = new THREE.Scene();
  globalThis.cancelAnimationFrame ||= () => {}; let send; const wait = new Promise(r => { send = r; }), old = [globalThis.fetch, globalThis.__game];
  globalThis.fetch = async u => { const k = u.pathname.split('/').pop().slice(0, -5); asked.push(k); if (k === 'b') await wait; return Response.json(files[k] || { walls: [] }); };
  globalThis.__game = { streamer: { relief: { night: { value: 0 }, tiles: new Map([[0, tile]]) }, windowRates: [0, 0, 0, 1], collider: {} }, camera: { position }, env: { quality: 'high' } };
  const real = { ...STREETS }; for (const k in STREETS) delete STREETS[k]; // the two made-up areas lie where a real one is
  Object.assign(STREETS, two);
  const layer = createStorefronts({ THREE }, scene), step = async () => { for (let i = 0; i < 40; i++) { layer.tick(Infinity); if (i < 5) await new Promise(r => setImmediate(r)); } }, owns = x => globalThis.__storefronts.owns(x - 2, 5200);
  try {
    await step(); assert.deepEqual([owns(280), owns(440)], [true, false]); assert.deepEqual(asked, ['a']);
    position.x = 360; await step(); assert.deepEqual([owns(280), owns(440)], [true, false], 'the first area stays while the second loads'); assert.deepEqual(asked, ['a', 'b']);
    send(); await step(); assert.deepEqual([owns(280), owns(440)], [true, true], 'both sides of the border'); assert.equal(scene.children.length, 1, 'one mesh');
    position.x = 470; await step(); position.x = 520; await step(); assert.deepEqual([owns(280), owns(440)], [false, true]); assert.deepEqual(asked, ['a', 'b'], 'no file comes twice on the way');
    position.x = 50000; await step(); assert.equal(scene.children.length, 0); assert.equal(owns(440), false);
  } finally { layer.dispose(); for (const k in two) delete STREETS[k]; Object.assign(STREETS, real); [globalThis.fetch, globalThis.__game] = old; }
}
// The rows of 4.19-ro stand on the pavement of the map as it is now: the script fails when its file is behind
execFileSync(process.execPath, ['scripts/streets/sailgu-trees.mjs', '--check']);
console.log(`streets ok: ${all.length} areas in the table, ${BUILT.length} built`);
