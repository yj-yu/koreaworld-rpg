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
import { setFleetDetails } from './lib/fleet-bake/details.js';

const ws = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const fleetDetails = JSON.parse(fs.readFileSync('scripts/lib/fleet-bake/fleet-details.json', 'utf8'));
setFleetSpecs(ws.fleetSpecs);
setFleetDetails(fleetDetails);

// Stub 2D canvas so police-model.js builds its decal UVs identically in Node
globalThis.document = {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => new Proxy({}, { get: () => () => {} }),
  }),
};

const FM = await import('./lib/fleet-bake/models.js');

const POS_SCALE = 2000; // 0.5 mm quantization, covers ±16.38 m
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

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

function createPacker() {
  const geoByRef = new Map();
  const geosMeta = [];
  const binChunks = [];
  let binOffset = 0;

  function addGeo(geo) {
    if (geoByRef.has(geo)) return geoByRef.get(geo);
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const col = geo.attributes.color;
    const uv = geo.attributes.uv;
    const n = geo.index ? geo.index.count : pos.count;
    const hasCol = !!col;
    const hasUv = !!uv;

    const map = new Map();
    const px = [], py = [], pz = [];
    const nx = [], ny = [], nz = [];
    const cr = [], cg = [], cb = [];
    const uArr = [], vArr = [];
    const idxs = new Uint16Array(n);

    for (let k = 0; k < n; k++) {
      const i = geo.index ? geo.index.getX(k) : k;
      const x = Math.round(pos.getX(i) * POS_SCALE);
      const y = Math.round(pos.getY(i) * POS_SCALE);
      const z = Math.round(pos.getZ(i) * POS_SCALE);
      if (Math.abs(x) > 32767 || Math.abs(y) > 32767 || Math.abs(z) > 32767) {
        throw new RangeError(`Position overflow in fleet bake: ${x},${y},${z}`);
      }
      const nX = Math.round(clamp(norm.getX(i), -1, 1) * 127);
      const nY = Math.round(clamp(norm.getY(i), -1, 1) * 127);
      const nZ = Math.round(clamp(norm.getZ(i), -1, 1) * 127);
      const r = hasCol ? Math.round(clamp(col.getX(i), 0, 1) ** (1 / 2.2) * 255) : 0;
      const g = hasCol ? Math.round(clamp(col.getY(i), 0, 1) ** (1 / 2.2) * 255) : 0;
      const b = hasCol ? Math.round(clamp(col.getZ(i), 0, 1) ** (1 / 2.2) * 255) : 0;
      const u = hasUv ? Math.round(clamp(uv.getX(i), 0, 1) * 65535) : 0;
      const v = hasUv ? Math.round(clamp(uv.getY(i), 0, 1) * 65535) : 0;

      const key = `${x},${y},${z},${nX},${nY},${nZ}` +
        (hasCol ? `,${r},${g},${b}` : '') +
        (hasUv ? `,${u},${v}` : '');
      let idx = map.get(key);
      if (idx === undefined) {
        idx = px.length;
        if (idx > 65535) throw new RangeError(`Vertex count > 65535 (${idx})`);
        map.set(key, idx);
        px.push(x); py.push(y); pz.push(z);
        nx.push(nX); ny.push(nY); nz.push(nZ);
        if (hasCol) { cr.push(r); cg.push(g); cb.push(b); }
        if (hasUv) { uArr.push(u); vArr.push(v); }
      }
      idxs[k] = idx;
    }

    const vCount = px.length;
    const posBuf = new Int16Array(vCount * 3);
    const normBuf = new Int8Array(vCount * 3);
    const colBuf = hasCol ? new Uint8Array(vCount * 3) : null;
    const uvBuf = hasUv ? new Uint16Array(vCount * 2) : null;
    for (let i = 0; i < vCount; i++) {
      posBuf[i * 3] = px[i]; posBuf[i * 3 + 1] = py[i]; posBuf[i * 3 + 2] = pz[i];
      normBuf[i * 3] = nx[i]; normBuf[i * 3 + 1] = ny[i]; normBuf[i * 3 + 2] = nz[i];
      if (hasCol) { colBuf[i * 3] = cr[i]; colBuf[i * 3 + 1] = cg[i]; colBuf[i * 3 + 2] = cb[i]; }
      if (hasUv) { uvBuf[i * 2] = uArr[i]; uvBuf[i * 2 + 1] = vArr[i]; }
    }

    // Layout: pos(Int16) -> uv?(Uint16) -> idx(Uint16) -> norm(Int8) -> col?(Uint8) -> pad4
    const parts = [Buffer.from(posBuf.buffer)];
    if (uvBuf) parts.push(Buffer.from(uvBuf.buffer));
    parts.push(Buffer.from(idxs.buffer));
    parts.push(Buffer.from(normBuf.buffer));
    if (colBuf) parts.push(Buffer.from(colBuf.buffer));

    const raw = Buffer.concat(parts);
    const pad = (4 - (raw.length & 3)) & 3;
    const block = pad ? Buffer.concat([raw, Buffer.alloc(pad)]) : raw;

    const geoId = geosMeta.length;
    const flags = (hasCol ? 1 : 0) | (hasUv ? 2 : 0);
    geosMeta.push([vCount, n, flags, binOffset]);
    binChunks.push(block);
    binOffset += block.length;
    geoByRef.set(geo, geoId);
    return geoId;
  }

  function serialize(models) {
    let jsonBuf = Buffer.from(JSON.stringify({ geos: geosMeta, models }), 'utf8');
    const pad = (4 - (jsonBuf.length & 3)) & 3;
    if (pad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(pad, 0x20)]);
    const header = Buffer.alloc(8);
    header.write('FMB1', 0, 'ascii');
    header.writeUInt32LE(jsonBuf.length, 4);
    return Buffer.concat([header, jsonBuf, ...binChunks]);
  }

  return { addGeo, serialize };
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

// 1) Bake fleet-pack.fmb (all 15 ground vehicles)
const fleetPacker = createPacker();
const fleetModels = {};
for (const id of FLEET_ORDER) {
  if (id === 'plane_4s' || id === 'heli') continue;
  const root = FM.create(id);
  fleetModels[id] = packNode(root, fleetPacker);
}
const fleetBin = fleetPacker.serialize(fleetModels);
const fleetOut = 'public/models/fleet-pack.fmb';
fs.writeFileSync(fleetOut, fleetBin);

// 2) Bake traffic-pack.fmb (17 AI traffic parked geometries)
const trafficPacker = createPacker();
const trafficModels = {};
const trafficSpecs = [
  ['shuttle', undefined],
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
  // 'ambulance': 승합차에 경광등,빨간 띠(traffic-glb-sync.mjs가 옛 고정밀 구급차 메시를 뺌)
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
];
for (const [id, finish] of trafficSpecs) {
  const key = id + ':' + (finish ?? 'default');
  trafficModels[key] = trafficPacker.addGeo(FM.parkedGeometry(id, finish));
}
const trafficBin = trafficPacker.serialize(trafficModels);
const trafficOut = 'public/models/traffic-pack.fmb';
fs.writeFileSync(trafficOut, trafficBin);

for (const [file, buf] of [[fleetOut, fleetBin], [trafficOut, trafficBin]]) {
  const sha = crypto.createHash('sha256').update(buf).digest('hex');
  const gz = zlib.gzipSync(buf).length;
  console.log(`${file}: ${buf.length.toLocaleString()} B (${(buf.length / 1024).toFixed(1)} KB raw, ${(gz / 1024).toFixed(1)} KB gz) SHA-256=${sha}`);
}
