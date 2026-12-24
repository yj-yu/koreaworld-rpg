import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { busDisplay } from '../src/traffic/bus-display.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';

const text = [], canvas = { getContext: () => ({ clearRect() {}, fillText: (...args) => text.push(args) }) };
const board = busDisplay(12, canvas);
assert.equal(canvas.width * canvas.height * 4, 258048);
board.update(0, '150', '도봉산↔시흥대로');
const uploaded = board.tex.version;
board.update(0, '150', '도봉산↔시흥대로');
assert.equal(board.tex.version, uploaded);
board.update(6, '5511', '서울대↔중앙대');
board.update(0, 'N15', '심야');
assert.deepEqual(text.map(t => [t[0], t[2]]), [['150',15],['도봉산↔시흥대로',15],['5511',183],['서울대↔중앙대',183],['N15',15],['심야',15]]);
board.tex.dispose();

const read = p => JSON.parse(fs.readFileSync('public/data/' + p + '.json'));
const tm = read('traffic-meta'), ws = read('world-static');
setTrafficMeta(tm);
// Both sides of the bus carry a board, so the text runs from the front on the left side and from the back on the right.
assert.ok(tm.veh[3].includes('side?vec2(-sign(p.x)*(p.z-2.675)/1.55'), 'the left board is not mirrored');
const original = globalThis.fetch, requests = [];
globalThis.fetch = async url => {
  const path = 'public/' + String(url).replace(/^\.\//,'');
  requests.push(path);
  if (!fs.existsSync(path)) return { ok:false, status:404 };
  const b = fs.readFileSync(path);
  return { ok:true, arrayBuffer:async () => b.buffer.slice(b.byteOffset,b.byteOffset+b.length), json:async () => JSON.parse(b) };
};
try {
  await loadTrafficPack('models/traffic-pack.fmb');
  const st = {pos:new THREE.Vector3(),mode:'walk',yaw:0,vy:0,onGround:true};
  const create = (scene, low) => createTrafficManager({scene, isLowSpec: () => low, manifest:{mapRoads:[[1,18,-120,0,0,0,120,0],[2,12,0,-120,0,0,0,120]],places:[],zones:[]},heightAt:()=>0, st, busLines:ws.busLines});
  const day = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = true; day.add(sun);
  const tr = create(day, false);
  await new Promise(resolve => setImmediate(resolve));
  const models = () => requests.filter(p => /seoul-(bus(-fine)?|traffic(-2)?)\.glb$/.test(p)).map(p => p.split('/').pop()).sort();
  assert.deepEqual(models(), ['seoul-bus-fine.glb', 'seoul-bus.glb']);
  for (let i = 0; i < 45; i++) tr.update(.016,st.pos,null);
  const shader = mesh => {
    const s = {uniforms:{}, vertexShader:'#include <common>\n#include <color_vertex>', fragmentShader:'#include <common>\n#include <emissivemap_fragment>'};
    mesh.material.onBeforeCompile(s);
    assert.match(s.fragmentShader,/busInk/);
    return s.uniforms;
  };
  let texture;
  for (const [kind,start] of [['blueBus',0],['greenBus',6]]) {
    const obj = tr.root.getObjectByName('traffic-' + kind);
    assert.equal(obj.hiIM.material.defines.TGLB,1);
    const tris = m => (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    assert.ok(tris(obj.fi.hiIM) > tris(obj.hiIM) * 1.3 && tris(obj.fi.hiIM) <= 20000 && tris(obj.hiIM) <= 10000 && tris(obj.rIM.far) <= 3000);
    for (const mesh of [obj.rIM,obj.rIM.far,obj.hiIM,obj.fi.hiIM]) {
      const u = shader(mesh);
      assert.deepEqual(u.uBusRows.value,[start,6]);
      texture ??= u.uBusText.value;
      assert.equal(u.uBusText.value,texture);
    }
  }
  // 디테일 25 m, 일반 60 m, 그 밖은 멀리. 저화질(그림자 끔)은 가까이에서도 일반 버전을 쓴다
  {
    const im = tr.root.getObjectByName('traffic-blueBus'), cam = new THREE.PerspectiveCamera(60, 1, .1, 500), sets = [im.fi.hiIM, im.hiIM, im.rIM, im.rIM.far];
    const shown = z => { im.instanceMatrix.array.fill(0); im.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -z)); day.onBeforeRender(null, day, cam); return sets.map(m => m.count); };
    cam.updateMatrixWorld();
    assert.deepEqual([20, 40, 59, 70, 160].map(shown), [[1,0,0,0], [0,1,0,0], [0,1,0,0], [0,0,0,1], [0,0,0,1]]);
    sun.castShadow = false;
    assert.deepEqual([20, 70].map(shown), [[0,1,0,0], [0,0,0,1]]);
    sun.castShadow = true;
  }
  // A slot's example route is unrelated to the street where it spawns.
  // Exercise both first placement and reuse before street traffic assigns a line.
  for (const x of [220, -270]) {
    st.pos.x = x;
    tr.onTeleport(st.pos);
    tr.update(.016, st.pos, null);
    const fresh = tr.agents.filter(a => a.isBus && a.active && a.l0?.no);
    assert.ok(fresh.length);
    for (const bus of fresh) {
      assert.equal(bus.showNo ?? bus.lineNo, '', 'wait for a local route before showing a number');
      assert.equal(bus.showName ?? bus.lineName, '시내버스 (노선 추정)');
      bus.lineNo = '103';
      bus.lineName = '간선';
    }
  }
  st.pos.x = 0;
  let disposed=0;
  texture.addEventListener('dispose',()=>disposed++);
  tr.dispose();
  assert.equal(disposed,1);

  // Render from a camera detached from the player. Drive both livery groups
  // through the same 2-slot detailed mesh, including signal and atlas indices.
  requests.length = 0;
  const scene = new THREE.Scene(), low = create(scene, true);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(models(), ['seoul-bus.glb']);
  for (let i = 0; i < 4; i++) low.update(.016, st.pos, null);
  const blue = low.root.getObjectByName('traffic-blueBus'), green = low.root.getObjectByName('traffic-greenBus');
  const high = blue.hiIM;
  const paint = new THREE.Color();
  for (const im of [blue, green]) {
    const colors = Array.from({length:6}, (_, i) => im.getColorAt(i, paint).getHex());
    assert.deepEqual(new Set(colors), new Set(im === blue ? [0x165cc7, 0xd42930] : [0x37932b]));
    const length = g => { g.computeBoundingBox(); return g.boundingBox.max.z - g.boundingBox.min.z; };
    assert.ok(Math.abs(length(im.rIM.geometry) - length(high.geometry)) < .1);
  }
  assert.equal(high, green.hiIM);
  assert.deepEqual(low.root.children.filter(m => m.name.endsWith('-hi')), [high]);
  assert.equal(high.instanceMatrix.count, 2);
  assert.equal(high.geometry.groups.length, 0);
  assert.ok(high.geometry.index.count / 3 * high.instanceMatrix.count <= 60000);
  assert.equal(high.material.map, null);
  assert.equal(high.material.defines.TGLB, 1);
  const u = shader(high);
  assert.deepEqual(u.uBusRows.value, [0, 12]);
  for (const im of [blue, green]) assert.equal(shader(im.rIM).uBusText.value, u.uBusText.value);
  const camera = new THREE.PerspectiveCamera(65, 1, .1, 500);
  camera.position.set(200, 1.5, 0); camera.updateMatrixWorld();
  const render = () => scene.onBeforeRender(null, scene, camera);
  const place = (im, i, z) => {
    im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(200, 0, z));
    im.sigA[i] = 4.25;
  };
  // rIM은 디테일, 일반, 멀리 세 배치로 나뉜다. 셋을 합쳐 본다
  const rows = mesh => [mesh, mesh.std, mesh.far].filter(Boolean).flatMap(m => [...m.sigA.slice(0, m.count)]).map(s => (s - 4.25) / 32).sort((a, b) => a - b);
  const stageBuses = (blue0, blue4, green2) => {
    for (const a of low.agents) if (a.isBus) a.active = true;
    for (const im of [blue, green]) im.instanceMatrix.array.fill(0);
    place(blue, 0, blue0); place(blue, 4, blue4);
    if (green2 != null) {
      place(blue, 1, 18);
      place(green, 2, green2); place(green, 5, -60);
    }
  };
  stageBuses(-38, -30, -19);
  render();
  assert.deepEqual(rows(high), [4, 8]);
  assert.deepEqual(rows(blue.rIM), [0]);
  assert.deepEqual(rows(green.rIM), [5]);
  assert.deepEqual(high.instanceColor.array.slice(3, 6), green.instanceColor.array.slice(6, 9));
  place(blue, 0, -12); place(green, 2, -56);
  render();
  assert.deepEqual(rows(high), [0, 4]);
  place(blue, 4, -55);
  render();
  assert.deepEqual(rows(high), [0]);
  st.mode = 'fly'; st.flyVel = new THREE.Vector3(0, 0, 50);
  const flyAt = (y, green2) => {
    st.pos.y = y;
    low.update(.016, st.pos, null);
    if (y === 61) assert.notEqual(blue.instanceMatrix.array[12], 200, 'traffic keeps updating during flight');
    // Traffic keeps moving in flight. Restore the same scene relative to
    // the detached camera so only the altitude can change the bus detail.
    stageBuses(-12, -55, green2);
    render();
  };
  // Repeat the two blue buses with a second livery sharing the detailed mesh.
  for (const green2 of [null, -56]) {
    const greenRows = green2 == null ? [] : [2, 5];
    flyAt(61, green2);
    assert.equal(high.count, 0);
    assert.deepEqual(rows(blue.rIM), [0, 4]);
    assert.deepEqual(rows(green.rIM), greenRows);
    flyAt(0, green2);
    assert.deepEqual(rows(high), [0]);
    assert.deepEqual(rows(blue.rIM), [4]);
    assert.deepEqual(rows(green.rIM), greenRows);
  }
  let freed = 0;
  high.geometry.addEventListener('dispose', () => freed++);
  low.dispose();
  assert.equal(freed, 1);

  // A missing detail asset must leave the normal city buses drawable.
  const fetchAsset = globalThis.fetch;
  globalThis.fetch = url => String(url).endsWith('seoul-bus.glb')
    ? Promise.resolve({ ok: false, status: 404 }) : fetchAsset(url);
  const fallbackScene = new THREE.Scene(), fallback = create(fallbackScene, true);
  await new Promise(resolve => setImmediate(resolve));
  fallback.update(.016, st.pos, null);
  const bus = fallback.root.getObjectByName('traffic-blueBus');
  assert.ok(!bus.hiIM);
  place(bus, 0, -15);
  fallbackScene.onBeforeRender(null, fallbackScene, camera);
  assert.ok(rows(bus.rIM).includes(0));
  fallback.dispose();
} finally { globalThis.fetch = original; }
console.log('[PASS] shared route atlas, number changes, desktop and mobile bus LOD, nearest two, flight, disposal');
