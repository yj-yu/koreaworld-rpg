import * as entrances from '../public/metro/metro-entrance.js';
// 전국 한국 도시철도 운행 시간/배차/지역 노선색, STPT v1/v2 가드, 전국 버스정류장 중복/해제/NaN 가드 검증
// Run: node tests/kr-transit-stops-realism.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { parseTransitPoints, TRANSIT_KIND } from '../src/transit-points.js';
import { createBusStops } from '../src/props/bus-stops.js';
import { createKoreaStops } from '../public/props-ext/korea-stops.js';

// 1. 도시철도 운행 시간, 배차 간격, 지역 노선(부산,대구,대전,광주,인천), noT GPU 해제
{
  const subSrc = fs.readFileSync('public/app-ext/subway.js', 'utf8');
  assert.match(subSrc, /fascT, noT, pG/, 'noT exit-number atlas texture disposed in subway.dispose');
  assert.ok(!/[\u00b7\u2013\u2014]/.test(subSrc), 'no forbidden punctuation in subway.js');

  // subway.js make() 실행을 위한 최소 모의 환경
  const mockEl = () => {
    const e = { style: {}, classList: { contains: () => false }, querySelector: () => mockEl(), querySelectorAll: () => [], appendChild() {}, remove() {}, getAttribute: () => '' };
    return e;
  };
  const mockCtx = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  const prevDoc = globalThis.document;
  globalThis.document = {
    baseURI: 'http://test.local/',
    body: mockEl(),
    createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => mockCtx(), ...mockEl() }),
  };
  const prevFetch = globalThis.fetch;
  const subMeta = JSON.parse(fs.readFileSync('public/data/subway-meta.json', 'utf8'));
  const sh = JSON.parse(fs.readFileSync('public/data/streamer-shaders.json', 'utf8'));
  const makeMod = (await import('../public/app-ext/subway.js')).default;
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
  const { SEOUL_ORIGIN } = await import('../src/districts.js');
  const { pointInPoly: pip, quadsOf, fmt, segProj, colGeo, mkCv, mkEl, n3 } = await import('../src/streamer.js');
  const matchKorean = (s, q) => !q || s.includes(q);

  const api = makeMod({
    entrances, THREE, mergeGeometries, SEOUL_ORIGIN, pip, quadsOf, fmt, segProj, getSh: () => sh, colGeo,
    mkCv: (w, h) => { const cv = { width: w, height: h }; return [cv, mockCtx()]; },
    mkEl: () => mockEl(), n3, matchKorean,
    J: { 'data/subway-meta.json': async () => ({ ok: true, json: async () => subMeta }) },
  });
  await api.loadSubwayMeta();

  const scene = new THREE.Scene();
  const sys = api.createSubwaySystem({
    scene, origin: SEOUL_ORIGIN, heightAt: () => 15,
    stationsRaw: {
      lines: { '2': { id: '2', name: '2호선', color: '#00a84d' }, 신분당: { id: '신분당', name: '신분당선', color: '#d4003b' } },
      stations: [
        { id: 'gangnam', name: '강남', gu: '강남구', lat: 37.4979, lon: 127.0276, depth: 18, lines: ['2', '신분당'] },
        { id: 'seomyeon', name: '서면', gu: '부산진구', lat: 35.1578, lon: 129.0593, depth: 16, lines: ['부산1', '부산2'] },
        { id: 'banwoldang', name: '반월당', gu: '중구', lat: 35.8645, lon: 128.5934, depth: 15, lines: ['대구1', '대구2'] },
      ],
    },
  });

  // 지역 노선색 & 라벨(예전 버그: 길이 > 1이면 무조건 '신분당')
  assert.equal(sys.lineLabel('2'), '2호선');
  assert.equal(sys.lineLabel('부산1'), '부산 1호선');
  assert.equal(sys.lineLabel('대구3'), '대구 3호선');
  assert.equal(sys.lineLabel('대전1'), '대전 1호선');
  assert.equal(sys.lineLabel('광주1'), '광주 1호선');
  assert.equal(sys.stations[1].primaryColor, '#f06a00', 'Busan Line 1 official orange');
  assert.equal(sys.stations[2].primaryColor, '#d93f5c', 'Daegu Line 1 official red');

  // 운행 시간 및 배차 간격 현실성
  assert.equal(sys.metroSchedule(3.0, false, 'seoul').running, false, 'closed at 03:00');
  assert.equal(sys.metroSchedule(5.5, false, 'seoul').running, true, 'first train at 05:30');
  assert.equal(sys.metroSchedule(0.25, false, 'seoul').running, true, 'Seoul weekday runs past midnight until 00:30');
  assert.equal(sys.metroSchedule(0.1, true, 'seoul').running, false, 'Seoul weekend closes before midnight (23:50)');
  assert.equal(sys.metroSchedule(23.9, false, 'busan').running, false, 'regional metro closes ~23:50');
  const peakS = sys.metroSchedule(8.2, false, 'seoul'), offS = sys.metroSchedule(14.0, false, 'seoul'), wkndS = sys.metroSchedule(14.0, true, 'seoul');
  const peakR = sys.metroSchedule(8.2, false, 'busan'), offR = sys.metroSchedule(14.0, false, 'busan');
  assert.ok(peakS.headwayMin < offS.headwayMin && offS.headwayMin < wkndS.headwayMin, `Seoul headway peak ${peakS.headwayMin} < offpeak ${offS.headwayMin} < weekend ${wkndS.headwayMin}`);
  assert.ok(peakR.headwayMin < offR.headwayMin && peakS.headwayMin < peakR.headwayMin, `Regional headway peak ${peakR.headwayMin} < offpeak ${offR.headwayMin}`);

  // 거대한 dt에도 NaN 없이 안전
  sys.toggleCutawayPlatform(true);
  sys.update(5.0, { x: 0, y: 20, z: 0 }, 'night');
  sys.dispose();
  assert.equal(scene.children.length, 0, 'subway root removed on dispose');

  globalThis.document = prevDoc;
  globalThis.fetch = prevFetch;
}

// 2. STPT v1/v2 파서 (절단된 v2 버퍼 및 step === 0 방어)
{
  // 정상 STPT v1 라운드트립
  const names = '강남역\n서울역', nb = new TextEncoder().encode(names);
  const count = 2, oS = 16 + count * 2 + count * 2 + count + (count & 1) + count * 2;
  const ab = new ArrayBuffer(oS + nb.length), dv = new DataView(ab);
  dv.setUint32(0, 0x54505453, true); dv.setUint16(4, 1, true); dv.setUint16(6, 500, true); dv.setUint32(8, count, true); dv.setUint32(12, nb.length, true);
  dv.setInt16(16, 10, true); dv.setInt16(18, -20, true); // x = 5, -10
  dv.setInt16(20, 4, true); dv.setInt16(22, 8, true); // z = 2, 4
  dv.setUint8(24, TRANSIT_KIND.BUS); dv.setUint8(25, TRANSIT_KIND.SUBWAY);
  dv.setUint16(26, 0, true); dv.setUint16(28, 1, true);
  new Uint8Array(ab, oS).set(nb);
  const parsed = parseTransitPoints(ab);
  assert.equal(parsed.count, 2);
  assert.equal(parsed.xs[0], 5); assert.equal(parsed.nameOf(1), '서울역');

  // step === 0 거부
  const badStep = ab.slice(0); new DataView(badStep).setUint16(6, 0, true);
  assert.equal(parseTransitPoints(badStep), null, 'rejects step === 0');

  // 절단된 STPT v2 버퍼 거부 (crash/오염 방지)
  const truncV2 = new ArrayBuffer(20);
  const dv2 = new DataView(truncV2);
  dv2.setUint32(0, 0x54505453, true); dv2.setUint16(4, 2, true); dv2.setUint16(6, 500, true); dv2.setUint32(8, 500, true); dv2.setUint32(12, 100, true);
  assert.equal(parseTransitPoints(truncV2), null, 'rejects truncated STPT v2');
}

// 3. public/props-ext/korea-stops.js 중복 제거, NaN 가드, dispose 이후 비동기 fetch 부활 방지
{
  const prevDoc = globalThis.document, prevFetch = globalThis.fetch;
  globalThis.document = { baseURI: 'http://test.local/' };
  let resolveIndex;
  globalThis.fetch = async url => {
    const u = String(url);
    if (u.includes('korea-bus-stops.json')) return { ok: true, json: () => new Promise(r => { resolveIndex = () => r({ k: [0, 0] }); }) };
    // 같은 위치의 중복 정류장 2개 + 고유 정류장 1개
    return {
      ok: true,
      json: async () => [
        [1000, 1000, 1000, 0, '해운대역', '101', ['100']],
        [1002, 1001, 1000, 0, '해운대역', '101', ['100']], // 0.2m 중복
        [2500, 1000, 1000, 0, '중동역', '102', ['100']],
      ],
    };
  };
  const scene = { userData: {} };
  const ks = createKoreaStops(scene);
  ks.update(100, 100);
  ks.update(NaN, 100); // 무시됨
  await Promise.resolve();
  resolveIndex();
  await new Promise(r => setTimeout(r, 15));
  assert.equal(scene.userData.xs.length, 2, `deduplicated overlapping stop (got ${scene.userData.xs.length})`);

  // dispose 후에는 뒤늦게 응답 온 fetch도 userData.xs를 되살리지 않음
  const scene2 = { userData: {} };
  let resolveLate;
  globalThis.fetch = async () => ({ ok: true, json: () => new Promise(r => { resolveLate = () => r({ k: [0, 0] }); }) });
  const ks2 = createKoreaStops(scene2);
  ks2.update(100, 100);
  await Promise.resolve();
  ks2.dispose();
  resolveLate();
  await new Promise(r => setTimeout(r, 15));
  assert.equal(scene2.userData.xs, undefined, 'disposed korea-stops ignores late fetch');

  globalThis.document = prevDoc; globalThis.fetch = prevFetch;
}

// 4. src/props/bus-stops.js NaN 지반/좌표 방어 및 clean dispose
{
  const scene = new THREE.Scene();
  scene.userData.xs = [{ name: '서면역', x: 50, z: 50, tx: 1, tz: 0 }];
  scene.userData.xsV = 1;
  const bs = createBusStops({
    scene, manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, zones: [] },
    graph: { busStops: [], busStopsVersion: 1 },
    heightAt: () => NaN, coverAt: () => 0,
    streamer: { hasTerrainAt: () => true, roadWaysAround: () => [], committedCount: 1 },
    coll: { byChunk: new Map(), push: () => false }, isLowSpec: () => true,
  });
  bs.update(0.016, { x: NaN, z: 50 }, 'noon'); // 무시됨
  bs.update(0.016, { x: 50, z: 50 }, 'noon'); // NaN heightAt 정류장 생략 -> shelters.count === 0
  assert.equal(bs.shelters.count, 0, 'skips regional stop with NaN heightAt');
  bs.dispose();
  bs.dispose();
  assert.equal(scene.children.length, 0);
}

console.log('[PASS] kr-transit-stops-realism: metro schedule & regional lines, STPT v2 guards, korea-stops dedup/dispose, bus-stops NaN guard');
process.exit(0);
