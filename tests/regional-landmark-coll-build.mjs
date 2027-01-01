// 배포본 랜드마크 충돌 외곽 나누기의 빌드 단계 지킴이(7d8762e2d에서 받기 코드가 빠져 배포본 59곳이 외곽 없이 기본 상자 충돌,하회 지형 맞춤 안 됨이었던 일, gpu-a shots-1213-m 1b)
//  1. 진짜 scripts/pack-chunks-v2.mjs를 임시 dist(data/landmarks-meta.json 사본 + 빈 chunks/manifest.json)에 돌림: 나뉜 항목(collF: 1, coll 없음)과 data/lm-coll/<id>.json이 생김
//     나뉜 수 ≥ 50, 하회 1이 들어 있음, 파일 내용 = public 원래 coll
//  2. src/landmarks/index.js(진짜 관리자)가 임시 dist의 메타와 lm-coll을 받게 하고(fetch), 나뉜 항목마다 그 가까이(nearRadius + 1000 m, near GLB 미리 받기 밖)에서 update:
//     모든 collF: 1 항목이 받기 요청 → collF 3, e.coll = 원래 coll, 충돌 상자 수 = coll 수, 충돌체(addExtra)에 더해짐. 처음엔 나뉜 항목 충돌 상자 0(기본 상자 없음)
//  나누기 규칙(문턱, 경로)이 바뀌어도 실제 스크립트 결과를 쓰므로 그대로 맞는지 봄. 받기 코드가 빠지면 2에서 실패
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const PUB = path.resolve('public') + '/';
const DIST = fs.mkdtempSync(path.join(os.tmpdir(), 'lm-coll-dist-')) + '/';
const keep = { document: globalThis.document, fetch: globalThis.fetch, Request: globalThis.Request, ProgressEvent: globalThis.ProgressEvent, self: globalThis.self };
// near GLB를 일부러 안 주므로 그 실패 경고는 숨김(다른 경고는 그대로)
const warn0 = console.warn, err0 = console.error, quiet = f => (...a) => { if (!/landmarks\] load failed/.test(String(a[0]))) f(...a); };
console.warn = quiet(warn0); console.error = quiet(err0);
let lm;
try {
  // 1
  fs.mkdirSync(DIST + 'data'); fs.mkdirSync(DIST + 'chunks');
  fs.copyFileSync(PUB + 'data/landmarks-meta.json', DIST + 'data/landmarks-meta.json');
  fs.writeFileSync(DIST + 'chunks/manifest.json', '{}');
  const log = execFileSync(process.execPath, ['scripts/pack-chunks-v2.mjs', DIST], { encoding: 'utf8' });
  assert.match(log, /landmarks-meta: \d+ collision outlines split/, 'the meta rewrite ran');
  const orig = new Map(JSON.parse(fs.readFileSync(PUB + 'data/landmarks-meta.json', 'utf8')).meta.map(e => [e.id, e]));
  const packed = JSON.parse(fs.readFileSync(DIST + 'data/landmarks-meta.json', 'utf8')), split = packed.meta.filter(e => e.collF === 1);
  assert.ok(split.length >= 50 && split.some(e => e.id === 'palace-kr-hanok-hahoe-1'), `split ${split.length} entries incl. hahoe-1`);
  // A small walkable outline must be available immediately, even if
  // the same cell contains another building with a large roof.
  for (const e of packed.meta) {
    const source = orig.get(e.id);
    if ((e.walkableRoof || e.plat) && source.coll && JSON.stringify(source.coll).length < 1500) {
      assert.deepEqual(e.coll, source.coll, e.id + ': a short roof or deck stays in the meta');
    }
  }
  const pangyo = split.filter(e => e.walkableRoof && /^pangyo[123]-/.test(e.id));
  const groups = new Set(pangyo.map(e => e.collG));
  assert.ok(pangyo.length >= 26 && groups.size < pangyo.length / 2, 'nearby Pangyo roofs share requests');
  for (const e of split) {
    assert.ok(!e.coll && orig.get(e.id)?.coll, e.id + ': outline moved out of the meta');
    // Compare all individual and shared files with the source outlines.
    const file = JSON.parse(fs.readFileSync(`${DIST}data/lm-coll/${e.collG || e.id}.json`, 'utf8'));
    assert.equal(JSON.stringify(e.collG ? file[e.id] : file), JSON.stringify(orig.get(e.id).coll), e.id + ': lm-coll file = original outline');
    if (pangyo.includes(e)) {
      assert.match(e.collG, /^pangyo_\d+_\d+$/);
      assert.ok(e.walkableRoof && JSON.stringify(orig.get(e.id).coll).length >= 1500);
    } else {
      assert.ok(!e.collG || !e.walkableRoof && !e.plat, e.id + ': a roof or deck to walk on stays in the meta');
    }
  }
  assert.ok(split.some(e => e.collG), 'short outlines are shared by area');
  // 2
  globalThis.document = null;
  globalThis.document = { baseURI: pathToFileURL(PUB).href, createElement: () => ({ getContext: () => ({ fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }), drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), width: 0, height: 0, style: {} }), createElementNS: () => { const L = {}; return { style: {}, width: 1, height: 1, addEventListener(k, f) { (L[k] ||= []).push(f); }, removeEventListener() {}, set src(v) { setTimeout(() => (L.load || []).forEach(f => f.call(this, {})), 0); } }; } };
  globalThis.document.baseURI = pathToFileURL(DIST).href;
  globalThis.self ||= globalThis;
  globalThis.ProgressEvent = class { constructor(t, o) { Object.assign(this, o); } };
  globalThis.Request = class { constructor(u) { this.url = String(u); } };
  const asked = new Map();
  globalThis.fetch = async u => {
    let s = String(u?.url || u);
    // near GLB,지역 빌더는 받지 않음(이 테스트는 충돌 외곽만)
    if (/\.glb$/.test(s)) return new Response(null, { status: 404 });
    const m = /(?:^|\/)data\/(landmarks-meta\.json|lm-coll\/([\w-]+)\.json)$/.exec(s);
    if (m) {
      if (m[2]) asked.set(m[2], (asked.get(m[2]) || 0) + 1);
      const f = DIST + 'data/' + m[1];
      return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response(null, { status: 404 });
    }
    s = s.startsWith('file:') ? fileURLToPath(s) : path.join(PUB, s.split('?')[0]);
    return fs.existsSync(s) ? new Response(fs.readFileSync(s)) : new Response(null, { status: 404 });
  };
  const { loadSeoulBootData } = await import('../src/seoul-boot.js');
  await loadSeoulBootData({});
  const extra = [], coll = { addExtra(list) { extra.push(...list); } };
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  lm = createLandmarkManager({ scene: { add() {}, remove() {} }, heightAt: () => 0, hasTerrainAt: () => false, coll });
  const E = split.map(s => lm.get(s.id));
  assert.ok(E.every(Boolean), 'every split id is a runtime entry');
  assert.ok(E.every(e => e.collF === 1 && !e.coll && e.footprints.length === 0), 'runtime entries arrive in the production form, no fallback box');
  const extra0 = extra.length;
  // Arrival should install just the roofs in reach, even with multiple
  // models waiting on the same file in the wider prefetch ring.
  const square = lm.get('pangyo1-square');
  const roofs = E.filter(e => groups.has(e.collG));
  const here = e => Math.hypot(e.x - square.x, e.z - square.z) < e.r + 12;
  assert.ok(roofs.some(e => e.collG === square.collG && !here(e)));
  await lm.ensureNear(square, true);
  for (const e of roofs) {
    assert.equal(e.collF, here(e) ? 3 : 1, e.id + ': only install roofs at the landing');
  }
  for (const e of E) {
    const d = e.nearRadius + 1000, pos = { x: e.x + d, y: 0, z: e.z };
    for (let f = 0; f < 400 && e.collF !== 3; f++) { lm.update(pos, null, f / 60); await new Promise(r => setTimeout(r, 1)); }
  }
  for (const key of groups) assert.equal(asked.get(key), 1, key + ': one request per shared roof file');
  const bad = E.filter(e => e.collF !== 3 || JSON.stringify(e.coll) !== JSON.stringify(orig.get(e.id).coll) || e.footprints.length !== e.coll.length);
  assert.deepEqual(bad.map(e => `${e.id}:${e.collF}:${e.collErr || ''}`), [], 'every collF: 1 entry got its outline back through the loader');
  // A packed box can override the building's rotation, even with zero.
  // Keep all four corners in order. A sloped roof starts on its first edge.
  let boxes = 0;
  for (const e of E) for (const [i, c] of e.coll.entries()) {
    if (!Array.isArray(c)) continue;
    const [x0, x1, z0, z1, , angle] = c, ry = angle ?? (e.ry || 0);
    const cs = Math.cos(ry), sn = Math.sin(ry), { pts } = e.footprints[i];
    const points = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    for (const [j, [x, z]] of points.entries()) {
      assert.equal(pts[2 * j], Math.fround(e.x + x * cs + z * sn), e.id);
      assert.equal(pts[2 * j + 1], Math.fround(e.z - x * sn + z * cs), e.id);
    }
    boxes++;
  }
  assert.ok(boxes > 0, 'read packed rectangular outlines');
  assert.ok(E.every(e => asked.has(e.collG || e.id)), 'each outline was fetched from data/lm-coll');
  assert.equal(extra.length - extra0, E.reduce((s, e) => s + e.coll.length, 0), 'outline footprints added to the collider');
  console.log(`[PASS] regional-landmark-coll-build: scripts/pack-chunks-v2.mjs split ${split.length} outlines; all came back through the landmark loader (${extra.length - extra0} footprints)`);
} finally {
  lm?.dispose();
  fs.rmSync(DIST, { recursive: true, force: true });
  console.warn = warn0; console.error = err0;
  for (const [k, v] of Object.entries(keep)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v;
}
