// V40 regional route names from places and the night toast in English (gpu-a shots-1212-v 2: '정류소 ~ NC서면점', 'Jung Ryuso', and the
//   night toast 'N1번(심야 ...)' left Korean in the English UI).
//   1) every stop name in public/korea/bs_*.json through placeName (public/traffic-ext/regional.js): a name it gives is Hangul, ends in a place
//      word and carries no shop, brand, bank, housing or company word; stations come out of brackets ('롯데호텔백화점(서면역)' -> 서면역)
//   2) 14 regional city centres (real roads and stops, the harness of tests/regional-night-buses.mjs, copied): every planned route's name is
//      'A ~ B (추정)' with A and B place names (or the 시내 / 도심 fallback), A != B, no 정류소; the shown name drops (추정)
//   3) en.json: day and night toasts (near, board, alight, stop, ETA list, phone card, quest line) all have an English pattern that matches
//      the night forms (N + number, 심야 + name), checked with the i18n pattern rule (a slot right before 번 takes a number only)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { CHUNK_SIZE, decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
globalThis.postMessage = (...a) => globalThis.self?.postMessage(...a);

const ROOT = process.cwd();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), O = manifest.origin;
globalThis.fetch = async url => {
  const s = String(url).replace(/^\.?\//, ''), fp = path.join(ROOT, 'public', s);
  if (!s.includes('://') && fs.existsSync(fp)) { const b = fs.readFileSync(fp); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; }
  return { ok: false, status: 404 };
};
const RX = await import('../public/traffic-ext/regional.js');
const BAD = /정류소|정류장|아파트|빌라|마트|백화점|호텔|은행|농협|지점|[A-Za-z]|롯데|현대|삼성|자이|푸르지오|래미안|아이파크/;
const STOP_RE = /^bs_-?\d+_-?\d+\.json$/;
// 1) all stop names
let nStop = 0, nPlace = 0;
const seenPN = new Set();
for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => STOP_RE.test(f))) for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) {
  nStop++;
  const p = RX.placeName(s[4]);
  if (!p) continue;
  nPlace++; seenPN.add(p);
  assert.ok(/^[가-힣]+(\d+리[가-힣]*)?$/.test(p) && (!BAD.test(p) || /^[가-힣]{1,4}[동읍면리]$/.test(p)), `stop '${s[4]}' -> '${p}'`);
}
for (const [a, b] of [['롯데호텔백화점(서면역)', '서면역'], ['NC서면점', null], ['정류소', null], ['부곡동행정복지센터', '부곡동'], ['광희고등학교앞(무릉.신흥방면)', '광희고등학교'], ['전북은행경원지점', null], ['신원아파트앞', null], ['덕목리입구', '덕목리'], ['부전시장', '부전시장'], ['삼성동주민센터', '삼성동'], ['삼성전자', null]]) assert.equal(RX.placeName(a), b, a);
assert.ok(nPlace > nStop * 0.3, `place names for ${nPlace} of ${nStop} stops`);
console.log(`[info] ${nStop} stops, ${nPlace} give a place name (${seenPN.size} distinct)`);

// 2) routes in 14 city centres
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const loaded = new Map();
let cc = 1, full = new Map();
const streamer = {
  get committedCount() { return cc; },
  *roadWaysAround(x, z, r) { const x0 = Math.floor((x - r) / CHUNK_SIZE), x1 = Math.floor((x + r) / CHUNK_SIZE), z0 = Math.floor((z - r) / CHUNK_SIZE), z1 = Math.floor((z + r) / CHUNK_SIZE); for (let tz = z0; tz <= z1; tz++) for (let tx = x0; tx <= x1; tx++) yield* loaded.get(tx + ',' + tz) || []; },
  roadSegsAround: () => [],
};
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const trafficMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')), ws = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
setTrafficMeta(trafficMeta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'noon' } };
const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const scene = new THREE.Scene();
const T = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer, busLines: ws.busLines });
await T.readySignals;
T.update(1 / 30, st.pos, null, null);
const CITIES = [['Busan Seomyeon', 35.1578, 129.0597], ['Daegu', 35.8714, 128.6014], ['Incheon', 37.4563, 126.7052], ['Gwangju', 35.1595, 126.8526], ['Daejeon', 36.3504, 127.3845],
  ['Ulsan', 35.5384, 129.3114], ['Suwon', 37.2636, 127.0286], ['Jeonju', 35.8242, 127.148], ['Cheongju', 36.6424, 127.489], ['Changwon', 35.2279, 128.6811],
  ['Pohang', 36.019, 129.3435], ['Jeju', 33.4996, 126.5312], ['Chuncheon', 37.8813, 127.7298], ['Ilsan', 37.6584, 126.7699]];
let nR = 0, nCity = 0, nFall = 0;
const sample = [];
for (const [city, LAT, LON] of CITIES) {
  const X = (LON - O.lon) * O.kx, Z = (O.lat - LAT) * O.kz;
  full = new Map(); loaded.clear();
  const ctx = Math.floor(X / CHUNK_SIZE), ctz = Math.floor(Z / CHUNK_SIZE);
  for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
    const d = decodeChunk((await kr.buildChunk(ctx + dx, ctz + dz)).raw);
    // streamer roadSegs shape: { c, w, o, pts: [[x, z], ...] }
    full.set((ctx + dx) + ',' + (ctz + dz), d.roads.map(r => { const pts = []; for (let i = 0; i < r.pts.length; i += 2) pts.push([r.pts[i], r.pts[i + 1]]); return { c: r.c, w: r.w, f: r.flags, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts }; }));
  }
  const xs = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'public/korea')).filter(f => STOP_RE.test(f))) {
    const [gx, gz] = f.slice(3, -5).split('_').map(Number);
    if (Math.abs(gx * 16000 + 8000 - X) > 10000 || Math.abs(gz * 16000 + 8000 - Z) > 10000) continue;
    for (const s of JSON.parse(fs.readFileSync(path.join(ROOT, 'public/korea', f), 'utf8'))) { const x = s[0] / 10, z = s[1] / 10; if (Math.hypot(x - X, z - Z) < 1500) xs.push({ name: s[4], x, z, tx: s[2] / 1000, tz: s[3] / 1000, ref: s[5], routes: s[6] }); }
  }
  for (const [k, v] of full) loaded.set(k, v);
  cc++;
  st.pos.set(X, 0, Z); T.onTeleport(st.pos); scene.userData.xs = xs; scene.userData.xsV = (scene.userData.xsV | 0) + 1;
  for (let k = 0; k < 30; k++) T.update(1 / 10, st.pos, null, null);
  const kre = T.graph.edges.filter(e => e.kr && !e.dead);
  if (!kre.length || xs.length < 10) { console.log(`[info] ${city}: ${kre.length} regional edges, ${xs.length} stops (skipped)`); continue; }
  const E0 = Math.min(...kre.map(e => e.id)), o = RX.planRegionalBuses(T.graph, E0, xs);
  nCity++;
  for (const r of o.routes) {
    nR++;
    const m = /^(.+) ~ (.+) \(추정\)$/.exec(r.name);
    assert.ok(m, `${city}: route name '${r.name}'`);
    const [, a, b] = m;
    for (const x of [a, b]) { if (x === '시내' || x === '도심') { nFall++; continue; } assert.ok(RX.placeName(x) === x && (!BAD.test(x) || /^[가-힣]{1,4}[동읍면리]$/.test(x)), `${city}: '${x}' in '${r.name}' is a place name`); }
    assert.ok(a !== b, `${city}: two different ends '${r.name}'`);
    assert.equal(RX.routeShow(r).name, `${a} ~ ${b}`, 'shown name drops (추정)');
  }
  sample.push(`${city} ${o.routes.length}: ${o.routes.slice(0, 2).map(r => RX.routeShow(r).name).join(' / ')}`);
}
console.log('[info] ' + sample.join(' | '));
assert.ok(nCity >= 10 && nR >= 60, `${nR} routes in ${nCity} cities`);
assert.ok(nFall <= nR * 0.1, `fallback ends ${nFall} of ${nR * 2}`);

// 3) English patterns for the night toasts (public/i18n/i18n.js rule: a slot right before 번 takes a number only)
const EN = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8')), TT = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/traffic-meta.json'), 'utf8')).toast;
const NUMU = '시분초세년월일명개회위곳층번주배원건대쌍km', escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pat = k => { const bits = k.split(/(\{\w+\})/); return new RegExp('^' + bits.map((p, i) => (/^\{\w+\}$/.test(p) ? (NUMU.includes((bits[i + 1] || '')[0]) ? '(\\s*[+\\-\\u2212]?\\d[\\d,.%]*\\s*)' : '([\\s\\S]*?)') : escRe(p))).join('') + '$'); };
const keys = Object.keys(EN).filter(k => /\{\w+\}/.test(k)).sort((a, b) => b.replace(/\{\w+\}/g, '').length - a.replace(/\{\w+\}/g, '').length);
const en = s => keys.find(k => pat(k).test(s));
const fmt = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const nm = '서면역 ~ 부전시장', CI = '{no}번 {name}, 약 {m}분 뒤 도착 ({d}m)', PH = '🚌 운행 중인 {n}번 버스', QB = '{line}번 탑승 중';
for (const [no, name, tag] of [['3', nm, 'day'], ['N3', '심야 ' + nm, 'night']]) {
  for (const s of [fmt(TT.near, { no, name, dist: 120, hw: 15 }), fmt(TT.board, { no, name }), fmt(TT.alight, { no }), fmt(TT.stop, { stop: '서면역', no }), fmt(CI, { no, name, m: 2, d: 300 }), fmt(PH, { n: no }), fmt(QB, { line: no })]) {
    const k = en(s);
    assert.ok(k, `${tag}: no English pattern for '${s}'`);
    if (tag === 'night') assert.ok(/N\{\w+\}번/.test(k) && !/[가-힣]/.test(EN[k]) && /[Nn]ight/.test(EN[k]), `night key '${k}' -> '${EN[k]}'`);
  }
}
assert.ok(fs.readFileSync(path.join(ROOT, 'src/traffic/index.js'), 'utf8').includes("fmt(bT('stop', ag), { stop: e.sn, no: shNo(ag) })"), 'stop toast shows the clean number');
console.log(`[PASS] regional route names: ${nPlace} of ${nStop} stop names give a place name, all clean; ${nR} routes in ${nCity} cities named from places (${nFall} fallback ends); night toasts have English patterns`);
process.exit(0);
