#!/usr/bin/env node
// Bake procedural gwanak-rpg fleet vehicles (15 ground models + 4 traffic parked geometries)
// into compact indexed/quantized FMB1 binary packs:
//   - public/models/fleet-pack.fmb   (lazy-loaded by ensureFleet)
//   - public/models/traffic-pack.fmb (lazy-loaded by ensureTraffic)
// Source provenance: yj-yu/gwanak-rpg (MIT), procedural builders preserved in scripts/lib/fleet-bake/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { setFleetSpecs, FLEET_ORDER } from '../src/fleet/specs.js';
import { createPacker } from './lib/fleet-bake/packer.js';
import { setFleetDetails } from './lib/fleet-bake/details.js';
import { bakeLightCars, drawn } from './lib/fleet-bake/light-cars.js';
import { farGeometry, stdGeometry } from './lib/fleet-bake/lighten.js';

const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const fleetDetails = JSON.parse(fs.readFileSync('scripts/lib/fleet-bake/fleet-details.json', 'utf8'));
setFleetSpecs(ws.fleetSpecs);
setFleetDetails(fleetDetails);

// Stub 2D canvas so police-model.js builds its decal UVs identically in Node
globalThis.document = {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => new Proxy({}, { get: () => () => ({ e: 0 }) }),
  }),
};

const FM = await import('./lib/fleet-bake/models.js'), { isCar } = await import('./lib/fleet-bake/cars.js');

const LARGE = /^(truck_1t|shuttle|firetruck|swat)$/; // 일반 형상 10,000개까지인 차
const triangles = root => { let n = 0; root.traverse(o => { if (o.isMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return n; };

function matIdOf(m) {
  if (m.map) return 4; // patrolPrint
  if (m.type === 'MeshPhongMaterial') return 1; // laminatedGlass
  if (m.type === 'MeshPhysicalMaterial') return m.color.getHex() === 0x51768b ? 5 : 7; // policeGlass / sl63Glass
  if (m.type === 'MeshBasicMaterial') {
    if (m.vertexColors) return 6; // jetGlow
    return m.color.getHex() === 0x2d8cff ? 2 : 3; // patrolBlue / patrolRed
  }
  return 0; // surface
}

const r4 = v => Math.round(v * 10000) / 10000;
const isZero3 = a => a[0] === 0 && a[1] === 0 && a[2] === 0;
const isOne3 = a => a[0] === 1 && a[1] === 1 && a[2] === 1;

function packNode(o, packer) {
  const node = {};
  if (o.name) node.n = o.name;
  if (o.isMesh) {
    node.g = packer.addGeo(o.geometry);
    const m = matIdOf(o.material);
    if (m) node.m = m;
    if (o.castShadow) node.cs = 1;
  }
  if (!o.visible) node.v = 0;
  const p = [r4(o.position.x), r4(o.position.y), r4(o.position.z)];
  if (!isZero3(p)) node.p = p;
  const r = [r4(o.rotation.x), r4(o.rotation.y), r4(o.rotation.z)];
  if (!isZero3(r)) node.r = r;
  const s = [r4(o.scale.x), r4(o.scale.y), r4(o.scale.z)];
  if (!isOne3(s)) node.s = s;
  const ud = {};
  for (const [k, v] of Object.entries(o.userData || {})) {
    if (k === 'sharedGeo') continue;
    ud[k] = v;
  }
  if (Object.keys(ud).length) node.u = ud;
  if (o.children.length) node.c = o.children.map(c => packNode(c, packer));
  return node;
}

// The sanitation shift requests its own cab, doors and wheels. Keep all three
// levels out of the default fleet download. --sanitation only builds this file.
{
  const pack = createPacker(), id = 'truck_1t';
  const { std, far } = drawn((id, level) => FM.createLevel(id, level, 'sanitation'), id);
  const near = FM.create(id, 'sanitation');
  near.userData.sanitation = true;
  const data = pack.serialize({ near: packNode(near, pack), std: packNode(std, pack), far: packNode(far, pack) });
  fs.writeFileSync('public/models/sanitation.fmb', data);
  console.log('sanitation triangles', [near, std, far].map(triangles), data.length, 'bytes');
  if (process.argv.includes('--sanitation')) process.exit(0);
}

// 1) Bake fleet-pack.fmb (all 15 ground vehicles)
const fleetPacker = createPacker();
const fleetModels = {};
for (const id of FLEET_ORDER) {
  if (id === 'plane_4s' || id === 'heli' || id === 'airliner') continue; // 하늘 기체는 scripts/bake-aircraft-models.mjs가 굽는다
  const root = FM.create(id);
  // 일반 형상 한도를 넘는 차는 가벼운 형상을 따로 받는다(userData.light, public/app-ext/fleet-light.js)
  // 트럭과 버스는 가벼운 1톤 탑차도 멀리 형상이 있어야 하므로 모두 받는다
  if (LARGE.test(id) || triangles(root) > 5000) root.userData.light = 1;
  fleetModels[id] = packNode(root, fleetPacker);
}
const fleetBin = fleetPacker.serialize(fleetModels);
const fleetOut = 'public/models/fleet-pack.fmb';
fs.writeFileSync(fleetOut, fleetBin);
// 직접 모는 차의 일반, 멀리 형상(차마다 한 파일, 필요할 때만 받음)
// 승용차는 문틈 모서리와 바퀴를 간단히 그린 밑그림에서 줄인다. 남는 삼각형이 차체 곡면에 쓰인다
const basePacker = createPacker(), baseModels = {};
for (const id of Object.keys(fleetModels)) {
  const root = isCar(id) ? FM.createLevel(id, '~plain') : FM.create(id);
  if (fleetModels[id].u?.light) root.userData.light = 1;
  baseModels[id] = packNode(root, basePacker);
}
await bakeLightCars({ base: basePacker.serialize(baseModels), fleetModels, createPacker, packNode, large: LARGE, draw: FM.createLevel, redrawn: { scooter_125: { std: FM.create('scooter_125', '~std'), far: FM.create('scooter_125', '~far') } } });

// 2) Bake traffic-pack.fmb (17 AI traffic parked geometries)
const trafficPacker = createPacker();
const trafficModels = {};
const trafficSpecs = [
  // 길거리 시내버스: 가까운 모델(seoul-bus.glb)과 같은 그림("city")을 쓴다. 디테일 버전은 scripts/bake-city-bus.mjs
  ['shuttle', undefined, 'city'],
  // 2026-12-11 택시는 흰 차체로 굽고 인스턴스 색(주황,은색,흰색,검정)으로 칠한다
  ['sedan_mid', 0xf2f4f7],
  ['sedan_c', 0xf2f4f7],
  ['suv_c', 0xf2f4f7],
  // 2026-12-10 길거리 차종 확대: 같은 gwanak-rpg 절차 모델을 AI 교통용 단일 메시로 굽는다 (외부 에셋 없음)
  ['sedan_l', 0xf2f4f7],
  ['suv_mid', 0xf2f4f7],
  ['kcar_box', 0xf2f4f7],
  ['police_ev', undefined],
  // 2026-12-11 교통 변형(문자열 finish): 1톤 낮은 적재함 화물차, 배달통 스쿠터
  ['truck_1t', 'open'],
  ['scooter_125', 'dlv'],
  // 'ev' 종류는 수입 전기 SUV 대신 흰 승합차(중형 SUV 치수, 높은 지붕)로 바꿈, suv_ev 키는 교통 팩에서 뺌
  ['suv_mid', 'van'],
  // 'garbage' 종류: 탑차 대신 압축 수거차 몸통. 탑차 키(truck_1t 흰색)는 교통 팩에서 뺌
  ['truck_1t', 'pack'],
  // 'ambulance': 승합차에 경광등,빨간 띠
  ['suv_mid', 'amb'],
  // 'hatch' 종류(+1 DC): 경차 치수 소형 해치백
  ['kcar_box', 'hatch'],
  // 'dump','excav' 종류(+2 DC, 움직이지 않음): 공사장 덤프트럭,소형 굴착기(scripts/bake-site-vehicles.mjs 자리)
  ['truck_1t', 'dump'],
  ['truck_1t', 'excav'],
  // 'coach' 종류(+1 DC): 고속도로(c 0)만 달리는 하이데크 고속,시외버스
  ['shuttle', 'coach'],
  // 2026-12-12 'container','mixer' 종류(+2 DC): 부산항~경부고속도로 컨테이너 트럭, 지방 공사장 근처 레미콘(public/traffic-ext/freight.js 구역)
  ['truck_1t', 'container'],
  ['truck_1t', 'mixer'],
  // 2026-12-12 V42 'tow' 종류(+1 DC, 보일 때만): 지방 도심 낮 견인차(public/traffic-ext/freight.js 'down' 구역), 일반 모양
  ['truck_1t', 'tow'],
  // 2026-12-12 V44 'crane' 종류(공사장 주차 전용, +1 DC 보일 때만): 큰 공사장의 이동식 크레인 트럭(site-veh 13번), 일반 모양
  ['truck_1t', 'crane'],
  // 2026-12-12 'moto' 종류(+1 DC, 보일 때만): 지방 읍,면 낮 시간 오래된 125cc 출퇴근,농사용 오토바이(뒤 짐받이 상자, 앞 바구니), public/traffic-ext/freight.js 'rural' 구역
  ['scooter_125', 'cub'],
  // 2026-12-12 'firetruck' 종류: 셔틀버스 몸통 대신 전용 소방차(finish "tr": 교통 셰이더 경광등 색), 밤 전조등,미등,경광등 감사(V29)
  ['firetruck', 'tr'],
  // 'swat' 종류: 수배 4단계부터 나오는 경찰특공대 장갑차(public/traffic-ext/pursuit.js)
  ['swat', 'tr'],
  ['scooter_125', 'rider'], // Shared only by moving traffic slots, never baked onto parked bikes.
];
for (const [id, finish, look = finish] of trafficSpecs) {
  const key = id + ':' + (finish ?? 'default');
  trafficModels[key] = trafficPacker.addGeo(FM.parkedGeometry(id, look));
}
// 이륜차의 일반(~std)과 멀리(~far) 버전은 줄여서 만들지 않고 같은 도면을 거칠게 다시 그린다(scooter.js level).
for (const finish of ['dlv~std', 'dlv~far', 'cub~std', 'cub~far', 'rider~far']) trafficModels['scooter_125:' + finish] = trafficPacker.addGeo(FM.parkedGeometry('scooter_125', finish));
// 형상은 세 단계다(src/traffic/index.js). 원래 키: 디테일한 형상(중화질 이상, 25 m 안), "~std": 일반 형상(25 ~ 60 m, 저화질은 가까이도), "~far": 60 m 밖.
// 일반 형상은 승용차와 이륜차 5,000개, 트럭과 버스 10,000개를 넘지 않게, 먼 형상은 그 30%로 굽는다. 이미 그 안이면 원래 형상을 같이 쓴다.
for (const [id, finish, look = finish] of trafficSpecs) {
  const key = id + ':' + (finish ?? 'default'), near = FM.parkedGeometry(id, look), n = g => (g.index?.count ?? g.attributes.position.count) / 3;
  const most = LARGE.test(id) ? 10000 : 5000;
  // 트럭, 버스, 작업차는 모델 도구(kit.js)가 등과 창을 살려 직접 만든 두 버전을 쓴다. 일반 버전이 10,000개를 조금 넘는 차도 그대로 둔다
  if (LARGE.test(id)) for (const level of ['~std', '~far']) { const g = FM.parkedGeometry(id, look, level); if (level === '~std' && (look === 'city' || n(g) > n(near) * .9)) continue; trafficModels[key + level] = trafficPacker.addGeo(g); console.log(`  ${key}: ${n(near)} -> ${n(g)} triangles ${level}`); }
  const base = isCar(id, look) ? FM.parkedGeometry(id, look, '~plain') : near;
  if (finish !== 'rider' && !(key + '~std' in trafficModels) && n(near) > most) {
    const std = stdGeometry(base, most);
    trafficModels[key + '~std'] = trafficPacker.addGeo(std);
    console.log(`  ${key}: ${n(near)} -> ${n(std)} triangles as standard`);
  }
  if (key + '~far' in trafficModels || n(near) < 4000) continue; // 이미 가벼운 차는 한 형상만 쓴다
  const far = farGeometry(base, most * .3);
  trafficModels[key + '~far'] = trafficPacker.addGeo(far);
  console.log(`  ${key}: ${n(near)} -> ${n(far)} triangles when far`);
}
// 'schoolvan': 승합차 형상을 그대로 쓰고 표시등, 글자, 정지 표지판만 덧붙인다([차체, 부품] 두 형상을 런타임이 잇는다)
{
  const kit = FM.create('suv_mid', 'school').getObjectByName('school-kit').geometry, near = trafficPacker.addGeo(kit), far = trafficPacker.addGeo(farGeometry(kit, 260));
  for (const l of ['', '~std', '~far']) trafficModels['suv_mid:school' + l] = [trafficModels['suv_mid:van' + l], l === '~far' ? far : near];
}
const trafficBin = trafficPacker.serialize(trafficModels);
const trafficOut = 'public/models/traffic-pack.fmb';
fs.writeFileSync(trafficOut, trafficBin);

// 3) 교통 팩에 없는 부품 정보(public/data/traffic-parts.json, public/carjack/parts.js가 읽음)
//    prints: 순찰차 무늬(patrol-print) 판. 교통 팩은 정점색 메시만 담아 무늬가 빠진다. 모델 좌표 꼭짓점과 UV를 부품(문, 몸체)별로 적는다.
//    doors: 교통 차종마다 운전석 앞문(door-N, side 1)의 삼각형 범위와 경첩 자세. 빼앗은 차는 길거리 형상 그대로 이 삼각형만 따로 열린다.
{
  const THREE = await import('three'), v = new THREE.Vector3(), r4 = x => Math.round(x * 1e4) / 1e4;
  const model = FM.create('police_ev'), prints = {};
  model.updateMatrixWorld(true);
  model.traverse(o => {
    if (!o.isMesh || o.name !== 'patrol-print') return;
    const part = (prints[o.parent.name] ||= { pos: [], uv: [] }), { position, uv } = o.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      part.pos.push(...v.toArray().map(r4));
      part.uv.push(r4(uv.getX(i)), r4(uv.getY(i)));
    }
  });
  // parkedGeometry와 같은 순서(traverseVisible, 정점색 메시)로 삼각형을 센다
  const doors = {};
  // more: 나머지 문. 문 번호 -> [첫 삼각형, 개수, 경첩 x, y, z, 미닫이면 1] (거리 차의 조수석과 뒷문, public/traffic-ext/street-dents.js)
  for (const [id, finish, look = finish] of trafficSpecs) {
    const m = FM.create(id, look), leaves = m.children.filter(o => /^door-\d+$/.test(o.name)), found = new Map();
    let t = 0;
    m.traverseVisible(o => {
      if (!o.isMesh || !o.geometry.attributes.color) return;
      const k = (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
      let p = o; while (p && p.parent !== m) p = p.parent;
      if (leaves.includes(p)) {
        const f = found.get(p) || [t, 0];
        if (f[0] + f[1] !== t) throw Error('door triangles not contiguous: ' + id);
        f[1] += k; found.set(p, f);
      }
      t += k;
    });
    const leaf = leaves.find(o => o.userData.side === 1 && found.get(o)?.[1]);
    if (!leaf) continue;
    const at = o => o.position.toArray().map(r4), more = {};
    for (const [o, f] of found) if (o !== leaf && f[1]) more[o.name.slice(5)] = [...f, ...at(o), ...(o.userData.mode === 'slide' ? [1] : [])];
    doors[id + ':' + (finish ?? 'default')] = { tris: t, name: leaf.name, door: found.get(leaf), at: at(leaf), rot: [leaf.rotation.x, leaf.rotation.y, leaf.rotation.z].map(r4), mode: leaf.userData.mode || 'swing', more };
  }
  // 통학버스는 승합차 삼각형 뒤에 부품만 이어지므로 문 범위는 같고 전체 삼각형 수만 다르다
  const kit = FM.create('suv_mid', 'school').getObjectByName('school-kit').geometry;
  doors['suv_mid:school'] = { ...doors['suv_mid:van'], tris: doors['suv_mid:van'].tris + (kit.index?.count ?? kit.attributes.position.count) / 3 };
  fs.writeFileSync('public/data/traffic-parts.json', JSON.stringify({ prints, doors }) + '\n');
}

for (const [file, buf] of [[fleetOut, fleetBin], [trafficOut, trafficBin]]) {
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  const gz = zlib.gzipSync(buf).length;
  console.log(`${file}: ${buf.length.toLocaleString()} B (${(buf.length / 1024).toFixed(1)} KB raw, ${(gz / 1024).toFixed(1)} KB gz) SHA-256=${sha}`);
}
