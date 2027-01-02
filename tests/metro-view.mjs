import { capitalNetwork } from '../public/metro/capital-network.js';
import * as entrances from '../public/metro/metro-entrance.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pointInPoly as pip, quadsOf, fmt, segProj, getSh, colGeo, n3 } from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import make from '../public/app-ext/subway.js';
import { railLines } from '../public/metro/intercity.js';

const json = file => JSON.parse(fs.readFileSync('public/' + file));
const { origin, mapRoads, mapW } = json('chunks/manifest.json');
const stationsRaw = json('data/subway-stations.json');
const M = json('data/subway-meta.json');
let prompt, toast;
const mkEl = (tag, props) => {
  const el = {style:{}, querySelector:mkEl, appendChild(){}, remove(){}};
  if (props?.id === getSh().ui.sub.id[0]) prompt = el;
  return el;
};
const mkCv = (width, height) => [{width, height},new Proxy({},{get: (o,k) => o[k] ?? (() => {})})];
globalThis.document = {body:mkEl()};
const makeMetro = extra => make({...extra,entrances,THREE,mergeGeometries,SEOUL_ORIGIN:origin,pip,quadsOf,fmt,segProj,getSh,colGeo,mkCv,mkEl,n3,
  J:{'data/subway-meta.json':async()=>({ok:true,json:async()=>M})}});
const metro = makeMetro();
await metro.loadSubwayMeta();

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16/9, .3, 24000);
let calls = 0, finished = 0, y = 27;
const before = scene.onBeforeRender = () => calls++, after = scene.onAfterRender = () => finished++;
const metroView = metro.createSubwaySystem({ scene, stationsRaw, origin, mapRoads, mapW, heightAt: () => y, onToast: s => { toast = s; } });
const { root, stations } = metroView;
const [canopy, glass, post, badge] = root.children;
assert.equal(canopy.instanceMatrix, glass.instanceMatrix);
assert.equal(post.instanceMatrix, badge.instanceMatrix);
assert.ok(post.instanceColor && post.instanceColor === badge.instanceColor);
assert.equal(glass.instanceColor, null, 'the glass stays untinted');
// A fragment interpolator at an atlas row boundary can deliver 7.9999995
// for slot 8. Guard the actual shader sent to the canopy and totem.
for (const mesh of [canopy, post]) {
  const shader = { ...THREE.ShaderLib.standard, uniforms:{} };
  mesh.material.onBeforeCompile(shader);
  const f = shader.fragmentShader;
  for (const [attribute, slot] of [['vIdx','nameCell'], ['vNo','exitCell']]) {
    assert(f.includes(slot+'=floor('+attribute+'+.5)'), 'round before indexing '+slot);
    assert(f.includes('mod('+slot+',8.)') && f.includes('floor('+slot+'/8.)'), 'use the same cell on both axes');
    assert(!f.includes('mod('+attribute+',') && !f.includes('floor('+attribute+'/'));
  }
}

const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4(), sphere = new THREE.Sphere();
const center = { x: -93, y: y + 1.6, z: -546 };
const attrs = mesh => [mesh.instanceMatrix, mesh.instanceColor, mesh.geometry.attributes.aIdx, mesh.geometry.attributes.aNo, mesh.geometry.attributes.aRoof].filter(Boolean);
const rows = mesh => Array.from({ length: mesh.count }, (_, i) => attrs(mesh).flatMap(a => [...a.array.subarray(i*a.itemSize, (i+1)*a.itemSize)]));
const meshes = [canopy, glass, post, badge];
const versions = () => meshes.flatMap(m => attrs(m).map(a => a.version));
let frames = 0;
function frame(pos, yaw, pitch, all = false) {
  const angle = yaw * Math.PI / 180;
  camera.position.copy(pos);
  camera.lookAt(pos.x + Math.sin(angle), pos.y + Math.tan(pitch * Math.PI / 180), pos.z - Math.cos(angle));
  camera.updateMatrixWorld(); scene.updateMatrixWorld();
  camera.isArrayCamera = all;
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const old = meshes.map(rows), arrays = meshes.flatMap(attrs).map(a => a.array);
  scene.onBeforeRender(null, scene, camera);
  let count, total;
  for (const [j, mesh] of meshes.entries()) {
    if (!mesh.visible) continue;
    const actual = rows(mesh), src = old[j];
    // Test each geometry independently, down to the glass and disc at either side.
    let k = 0;
    for (const row of src) {
      matrix.fromArray(row).premultiply(mesh.matrixWorld);
      const inView = all || frustum.intersectsSphere(sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(matrix));
      if (actual[k]?.every((v,i) => v === row[i])) k++;
      else assert.ok(!inView, 'missing visible instance or mismatched plate, matrix, color or exit number');
    }
    assert.equal(k, actual.length, 'source order, no stale duplicates');
    if (!j) { count = actual.length; total = src.length; }
    for (const a of attrs(mesh)) {
      for (const range of a.updateRanges) assert.ok(range.start === 0 && range.count <= mesh.count * a.itemSize);
      a.clearUpdateRanges();
    }
  }
  assert.equal(canopy.count, glass.count);
  assert.equal(post.count, badge.count);
  scene.onAfterRender(null, scene, camera);
  assert.deepEqual(meshes.map(rows), old, 'collisions and height sampling must always see the full station set');
  meshes.flatMap(attrs).forEach((a,i) => assert.equal(a.array, arrays[i]));
  assert.equal(calls, ++frames); assert.equal(finished, frames);
  return [count, total];
}

// Compare a continuous walk and jumps with a full scan of the same entrances.
function checkNearest(pos) {
  metroView.refreshHeights(pos);
  const extra = stations.flatMap(s => s._xe || []).filter(e => e.e[4] === 0 || Math.hypot(e.x-pos.x, e.z-pos.z) < 900);
  for (let i = -320; i <= 320; i++) {
    const x = pos.x + i, z = pos.z + Math.sin(i / 20) * 25;
    let station, best = Infinity;
    const consider = (s, px, pz) => {
      const d = (px-x)**2 + (pz-z)**2;
      if (d < best) { station = s; best = d; }
    };
    for (const s of stations) { consider(s,s.x,s.z); consider(s,s.exitX,s.exitZ); }
    for (const e of extra) consider(e.s,e.x,e.z);
    for (const limit of [14,45,Infinity]) {
      const hit = metroView.getNearestStation(x,z,limit);
      if (best >= limit**2) assert.equal(hit,null);
      else { assert.equal(hit.station.id,station.id); assert.equal(hit.dist,Math.sqrt(best)); }
    }
  }
}
checkNearest(center);
const remoteExit = stations.find(s => s.id === 'gasan')._xe[0];
metroView.getNearestStation(remoteExit.x,remoteExit.z);
checkNearest(remoteExit);
assert.equal(metroView.getNearestStation(remoteExit.x,remoteExit.z).dist,0);
metroView.refreshHeights(center);
assert.notEqual(metroView.getNearestStation(remoteExit.x,remoteExit.z).dist,0);
const [front, total] = frame(center, 0, 4);
console.log('Gwanghwamun canopies', front, '/', total);
assert.ok(total >= 48 && front > 0 && front < total * .5);
const stable = versions();
frame(center, 0, 4);
assert.deepEqual(versions(), stable, 'same camera cannot upload the same plates again');
for (const deg of [0, 8, 90, 183, 231, 355]) frame(center, deg, 1);
assert.equal(frame(center, 0, 81)[0], 0);
assert.deepEqual(frame(center, 0, 81, true), [total, total]);
assert.equal(frame(center, 0, 4)[0], front);
y += .15;
metroView.refreshHeights(center);
frame(center, 0, 4);
assert.equal(canopy.instanceMatrix.array[13], Math.fround(y));
globalThis.document.body.classList = { contains: () => false };
const high = { ...center, y: y + 200 };
metroView.update(.1, high);
assert.equal(post.visible, false);
frame(high, 320, -15);
metroView.update(.1, center);
assert.equal(post.visible, true);
for (const name of ['시청','광화문','혜화','서울대입구','합정']) {
  const s = stations.find(v => v.name === name);
  const p = { x:s.exitX, y:y + 1.6, z:s.exitZ };
  metroView.refreshHeights(p);
  for (const angle of [0, 120, 244]) frame(p, angle, 0);
}
// Names in the station data can already carry the suffix.
const seoul = stations.find(s => s.id === 'seoul-stn');
const cityHall = stations.find(s => s.name === '시청');
for (const touch of [false,true]) {
  document.body.classList.contains = name => touch && name === 'mb-touch';
  for (const [s,label] of [[cityHall,'시청역'],[seoul,'서울역']]) {
    metroView.update(.1, {x:s.exitX, z:s.exitZ, y});
    assert.ok(prompt.textContent.startsWith('🚇 ' + label + ' ('), prompt.textContent);
    assert.equal(prompt.textContent.includes('눌러서'),touch);
  }
}
assert.equal(seoul.name,'서울역');
assert.equal(seoul.labelName,'서울');
assert.ok(stations.every(s => s === seoul || s.labelName === s.name));
assert.equal(metroView.rideTo('서울역'),seoul);
assert.ok(toast.includes('서울역 (중구)'),toast);
metroView.toggleCutawayPlatform(seoul);
assert.ok(toast.includes('[서울역]'),toast);
metroView.toggleCutawayPlatform(false);
metroView.setOrigin({ ...origin, lon:origin.lon + .002 });
checkNearest(center);
root.position.set(12.5, -2, 67);
metroView.refreshHeights(center);
frame(center, 210, 4);
metroView.dispose();
assert.equal(scene.onBeforeRender, before); assert.equal(scene.onAfterRender, after);

// Every 2 km circle fits in a 4 km square. Slide both edges up to a main
// entrance to cover all possible crowds, including transfers outside Seoul.
{
  const old = globalThis.__koopLean;
  globalThis.__koopLean = 1;
  const raw = capitalNetwork(stationsRaw);
  const sys = metro.createSubwaySystem({ scene: new THREE.Scene(), stationsRaw: raw, origin, mapRoads, mapW, heightAt: () => y });
  const [panels] = sys.root.children, all = sys.stations;
  const image = panels.material.map.image;
  assert.deepEqual([image.width, image.height], [3072, 240], 'full size cells in four rows');
  for (const {exitX:x} of all) {
    const column = all.filter(s => s.exitX >= x && s.exitX <= x + 4000);
    for (const {exitZ:z} of column)
      assert.ok(column.filter(s => s.exitZ >= z && s.exitZ <= z + 4000).length < 32, 'increase the station cache');
  }
  const checked = new Set();
  for (const st of all.filter((s, i) => i % 17 === 0 || s.name === '광화문')) {
    sys.refreshHeights({ x: st.exitX, z: st.exitZ, y });
    const occupied = new Set();
    for (const s of all) {
      if (s._c < 31) {
        assert(!occupied.has(s._c), 'a recycled cell still names two stations');
        occupied.add(s._c);
      }
      if (s._slot < 0) continue;
      checked.add(s);
      assert(s._c >= 0 && s._c < 31);
      assert.equal(panels.geometry.attributes.aIdx.getX(s._slot), s._c);
      if (!s.exits?.[0]?.[3]) assert.equal(panels.geometry.attributes.aNo.getX(s._slot), 63, 'no exit number');
    }
  }
  assert(checked.size > 64, 'repeated station cache turnover');
  sys.dispose();
  if (old === undefined) delete globalThis.__koopLean; else globalThis.__koopLean = old;
}

// Beside a KTX, SRT or Mugunghwa entrance the small map draws the train's mark in the colour of its line.
{
  class Mark {
    constructor(width, height) { Object.assign(this, { width, height, words: [] }); }
    getContext() { return this; }
    fillRect() { this.ground = this.fillStyle; }
    fillText(word) { this.words.push(word); }
  }
  const { OffscreenCanvas } = globalThis;
  globalThis.OffscreenCanvas = Mark;
  let railEntrance;
  const rail = makeMetro({ capitalNetwork: raw => raw, createMetroWalk: () => ({ rail: { lines: railLines, stations: [], services: [] }, catalog: [], get railEntrance() { return railEntrance; }, refreshExterior() {}, dispose() {} }) });
  await rail.loadSubwayMeta();
  const view = rail.createSubwaySystem({ walk: {}, scene: new THREE.Scene(), stationsRaw, origin, mapRoads, mapW, heightAt: () => 0, onToast() {} });
  for (const [line, label] of [['K1', 'KTX'], ['S1', 'SRT'], ['M1', '무궁화호']]) {
    const { color } = railLines[line], drawn = [], boxes = [];
    railEntrance = { exitX: 1e6, exitZ: 1e6, lines: [line], primaryColor: color };
    view.drawExits({ drawImage: (...a) => drawn.push(a) }, (x, z) => [x - 1e6 + 230, z - 1e6 + 230], 230, boxes, false);
    assert.equal(drawn.length, 1, label);
    const [mark, x, y] = drawn[0];
    assert.deepEqual([mark.words, mark.ground], [[label], color]);
    assert.deepEqual([x + mark.width / 2, y + mark.height / 2], [230, 230]);
    assert.deepEqual(boxes, [[230, 230, 36, 14]]);
  }
  view.dispose();
  globalThis.OffscreenCanvas = OffscreenCanvas;
}
console.log('[PASS] Station visibility, exit labels, collisions, heights, flight and shifted origin', frames);
