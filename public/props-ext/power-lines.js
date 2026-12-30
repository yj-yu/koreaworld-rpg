// 송전탑과 송전선 (전국 4만 기, public/data/power/ 16 km 타일, 목록 public/data/power-grid.json, OSM ODbL, scripts/bake-power-grid.mjs). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 가까운 탑(450 m 안, 많아야 10기, 삼각형 1만 9천 개까지. 변전소 둘레처럼 몰린 곳의 나머지는 먼 탑처럼 선으로): 절차적 격자 철탑 한 모양(높이 50 m 기준, 탑마다 h/50 배), InstancedMesh 1개. 2성 이중회선 팔 3단과 맨 위 가공지선 꼭대기. 다리는 막는다.
// 먼 탑과 선: LineSegments 1개. 먼 탑은 같은 치수의 뼈대를 선으로 그려 삼각형이 없다 (1.4 km 안 36개, 그 밖 11개).
// 선: 팔 끝 애자 아래 6가닥 + 꼭대기 2가닥, 경간마다 처짐 3 % 포물선(추정). 플레이어 3 km 안만 그린다.
// 서울 밖 변전소(power-yards.js)에서는 마지막 경간이 철구에 닿는다.
// 120 m 움직이거나 지형이 늦게 도착해 땅 높이가 달라지면 다시 만든다. 한 프레임에 1.5 ms씩 나눠 만든다.
import { farLine } from '../lib/thin-line.js';
import { TOWER, roadModel, roadLevels } from '../app-ext/road-models.js';
import { reach } from '../app-ext/prop-levels.js';
import { TILE, nameOf, read } from './power-tiles.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';
const { H: H0, ARMS, INS, half: hw } = TOWER, { hypot, sin, cos, min, max, round, floor, abs } = Math;
export const SEEN = 3000, NEAR = 450, MOST = 10, FINE = 1400, MOVE = 120, TRIANGLES = 19000;
/** 높이 h인 탑 모델이 d m에서 쓰는 삼각형 수 (road-models.js tower의 세 단계). 다가갈 만큼(MOVE) 가까이 잡는다 */
export const weight = (d, h) => { const r = reach(h * 1.06), e = max(0, d - MOVE / 2); return e < r.hi ? 5848 : e < r.far ? 2868 : 776; };
// 선 매다는 점(로컬, 높이 50 m 기준)
const hang = (() => {
  const o = [];
  for (const [f, L] of ARMS) for (const s of [1, -1]) o.push([s * (hw(min(H0 * f, 45)) + L), H0 * f - INS]);
  o.push([3.2, H0], [-3.2, H0]);
  return o;
})();
/** 먼 탑의 뼈대: [x, y, z, x, y, z] 선분들, 높이 50 m 기준 */
export function frame(fine) {
  const o = [], bar = (a, b) => o.push([...a, ...b]), C = [[1, 1], [-1, 1], [-1, -1], [1, -1]], at = (k, y) => [C[k & 3][0] * hw(y), y, C[k & 3][1] * hw(y)];
  if (fine) { for (let k = 0; k < 4; k++) { bar(at(k, 0), at(k, 45)); const lv = [0, 13.5, 24.5, 33, 45]; for (let i = 0; i < 4; i++) bar(at(k + (i & 1), lv[i]), at(k + 1 - (i & 1), lv[i + 1])); } }
  else { bar(at(0, 0), at(0, 45)); bar(at(2, 0), at(2, 45)); const lv = [0, 13.5, 24.5, 33, 45]; for (let i = 0; i < 4; i++) bar(at(i & 1 ? 2 : 0, lv[i]), at(i & 1 ? 0 : 2, lv[i + 1])); }
  for (const [f, L] of ARMS) {
    const y = H0 * f, w = hw(min(y, 45)), l = hw(y - 2.2);
    if (!fine) { bar([-w - L, y, 0], [w + L, y, 0]); continue; }
    for (const k of [1, -1]) { bar([k * w, y, 0], [k * (w + L), y, 0]); bar([k * l, y - 2.2, 0], [k * (w + L), y, 0]); }
  }
  for (const k of [1, -1]) { bar([k * 1.1, 45, 0], [k * 3.2, H0, 0]); if (fine) bar([-k * 1.1, 45, 0], [k * 3.2, H0, 0]); }
  return o;
}
const FRAMES = [frame(false), frame(true)];
/** 경간을 나누는 수: 가까울수록 매끈하게 */
export const cuts = d => d < 800 ? 12 : d < 1800 ? 6 : 4;
/** 그리는 가닥: 멀면 한 화소보다 훨씬 가는 선이 겹쳐 띠가 되므로 줄인다 */
export const strands = d => d < 600 ? hang : d < 1300 ? [hang[0], hang[1], hang[4], hang[5]] : [hang[2], hang[3]];

/** (px, pz) 둘레의 탑과 선. towers: Map 이름 -> [x, z, h, yaw], spans: [이름, 이름]. last: 변전소 철구로 들어가는 경간(power-yards.js). bar(x0, y0, z0, x1, y1, z1)로 선분을 내고 가까운 탑 목록을 돌려준다 */
export function* lay(towers, spans, px, pz, heightAt, bar, last = []) {
  const foot = new Map(), y = k => {
    let v = foot.get(k); if (v !== undefined) return v;
    const [x, z, h] = towers.get(k), e = 4.2 * h / H0; // 비탈에서는 가장 낮은 다리가 땅에 닿게
    v = min(heightAt(x + e, z + e), heightAt(x + e, z - e), heightAt(x - e, z + e), heightAt(x - e, z - e)); foot.set(k, v = Number.isFinite(v) ? v : 0); return v;
  };
  const near = []; let n = 0;
  for (const [k, t] of towers) { const d = hypot(t[0] - px, t[1] - pz); if (d < SEEN) near.push([d, k]); if (!(++n & 255)) yield; }
  near.sort((a, b) => a[0] - b[0]); yield;
  const seen = new Set(near.map(e => e[1])), solid = []; let left = TRIANGLES;
  for (const [d, k] of near) {
    const [x, z, h, yaw] = towers.get(k), g = y(k), s = h / H0, c = cos(yaw), q = sin(yaw);
    if (d < NEAR && solid.length < MOST && (left -= weight(d, h)) >= 0) { solid.push([x, g, z, s, yaw, k]); continue; }
    for (const [ax, ay, az, bx, by, bz] of FRAMES[+(d < FINE)]) bar(x + (ax * c + az * q) * s, g + ay * s, z + (az * c - ax * q) * s, x + (bx * c + bz * q) * s, g + by * s, z + (bz * c - bx * q) * s);
    if (!(++n & 15)) yield;
  }
  const wire = (p, q, sag, m) => { let [x, h, z] = p; for (let i = 1; i <= m; i++) { const f = i / m, u = p[0] + (q[0] - p[0]) * f, v = p[1] + (q[1] - p[1]) * f - 4 * sag * f * (1 - f), w = p[2] + (q[2] - p[2]) * f; bar(x, h, z, u, v, w); x = u; h = v; z = w; } };
  const end = (T, g, [lx, ly], f) => { const s = T[2] / H0; return [T[0] + cos(T[3]) * lx * s * f, g + ly * s, T[1] - sin(T[3]) * lx * s * f]; };
  // 선: 양 끝 탑의 같은 번호 매다는 점끼리, 선 방향에 맞춰 좌우를 맞춘다
  for (const [a, b] of spans) {
    if (!seen.has(a) && !seen.has(b)) continue;
    const A = towers.get(a), B = towers.get(b); if (!A || !B) continue;
    const dx = B[0] - A[0], dz = B[1] - A[1], sag = hypot(dx, dz) * .03, side = T => sin(T[3]) * dx + cos(T[3]) * dz < 0 ? -1 : 1, d = min(hypot(A[0] - px, A[1] - pz), hypot(B[0] - px, B[1] - pz), hypot((A[0] + B[0]) / 2 - px, (A[1] + B[1]) / 2 - pz)), m = cuts(d);
    const fa = side(A), fb = side(B), ga = y(a), gb = y(b);
    for (const j of strands(d)) wire(end(A, ga, j, fa), end(B, gb, j, fb), sag, m);
    if (!(++n & 7)) yield;
  }
  for (const { tower, right, hooks } of last) {
    const T = towers.get(tower); if (!T || !seen.has(tower)) continue;
    const [gx, , gz] = hooks[0], d = min(hypot(T[0] - px, T[1] - pz), hypot(gx - px, gz - pz)), g = y(tower), turned = cos(T[3]) * right[0] - sin(T[3]) * right[1] < 0 ? 1 : 0;
    for (const j of strands(d)) { const p = end(T, g, j, 1), q = hooks[hang.indexOf(j) ^ turned]; wire(p, q, hypot(p[0] - q[0], p[2] - q[2]) * .03, cuts(d)); }
    if (!(++n & 7)) yield;
  }
  return solid;
}

export function createPowerLines({ THREE }, scene, heightAt) {
  let index = null, asked = false, dead = false, tw = null, levels = null, wl = null, near = '', job = null, raf = 0, at = null, sum = 0, yards = null, buf = new Float32Array(6 * 4096), legs = [];
  const tiles = new Map(), stats = { towers: 0, bars: 0, ms: 0 };
  const geo = roadModel(THREE, 'tower'), mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .35, roughness: .6 }), lmat = new THREE.LineBasicMaterial({ color: 0x575b60, transparent: true, depthWrite: false });
  farLine(lmat, 260, .3); // 한 화소보다 가늘어지는 만큼 옅게
  const clearNear = () => { levels?.dispose(); tw?.removeFromParent(); tw?.dispose(); tw = levels = null; near = ''; };
  const clearWires = () => { wl?.removeFromParent(); wl?.geometry.dispose(); wl = null; };
  const unblock = () => { if (legs.length) globalThis.__game?.streamer?.collider?.removeExtra?.(legs); legs = []; };
  function stand(L) {
    const k = L.map(t => t[5] + ':' + round(t[1] * 4)).join(); if (k === near) return;
    clearNear(); unblock(); near = k; if (!L.length) return;
    tw = new THREE.InstancedMesh(geo, mat, L.length); tw.name = 'power-towers'; tw.frustumCulled = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
    L.forEach(([x, y, z, s, yaw], i) => {
      tw.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromAxisAngle(up, yaw), sc.set(s, s, s)));
      for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const r = 4 * s, cx = x + (a * cos(yaw) + b * sin(yaw)) * r, cz = z + (b * cos(yaw) - a * sin(yaw)) * r, e = .55 * s; legs.push({ pts: new Float32Array([cx - e, cz - e, cx + e, cz - e, cx + e, cz + e, cx - e, cz + e]), x0: cx - e, x1: cx + e, z0: cz - e, z1: cz + e, top: y + 12 }); }
    });
    scene.add(tw); levels = roadLevels(THREE, scene, tw, 'tower'); globalThis.__game?.streamer?.collider?.addExtra?.(legs);
  }
  function* build(px, pz) {
    const towers = new Map(), spans = [];
    for (const [k, T] of tiles) if (T?.t) { // 이웃 타일의 손님 탑은 선을 매는 데만 쓰므로 이름을 자리로 붙여 하나로 센다
      const name = T.t.map(nameOf); T.t.forEach((t, i) => { if (!towers.has(name[i])) towers.set(name[i], t); }); for (const [a, b] of T.s) spans.push([name[a], name[b]]); yield;
    }
    const last = yards?.list && yards.outside(px, pz) ? yards.meetYards(yards.list, towers, px, pz, SEEN + 700, heightAt) : []; yield;
    const ox = round(px), oz = round(pz); let n = 0;
    const solid = yield* lay(towers, spans, px, pz, heightAt, (a, b, c, d, e, f) => {
      if (n + 6 > buf.length) { const w = new Float32Array(buf.length * 2); w.set(buf); buf = w; }
      buf[n++] = a - ox; buf[n++] = b; buf[n++] = c - oz; buf[n++] = d - ox; buf[n++] = e; buf[n++] = f - oz;
    }, last);
    if (n) {
      const old = wl?.geometry.attributes.position;
      if (old?.array !== buf) { clearWires(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(buf, 3)); wl = new THREE.LineSegments(g, lmat); wl.name = 'power-wires'; wl.frustumCulled = false; scene.add(wl); }
      else { old.clearUpdateRanges(); old.addUpdateRange(0, n); old.needsUpdate = true; }
      wl.geometry.setDrawRange(0, n / 3); wl.position.set(ox, 0, oz); wl.updateMatrixWorld();
    } else clearWires();
    stats.towers = 0; for (const t of towers.values()) if (hypot(t[0] - px, t[1] - pz) < SEEN) stats.towers++;
    stats.bars = n / 6; stand(solid);
  }
  const pump = () => { raf = 0; if (dead || !job) return; const t = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t < 1.5); stats.ms = max(stats.ms, performance.now() - t); if (r.done) job = null; else raf = nextTurn(pump); };
  // 가까운 탑 자리의 땅 높이: 지형이 도착하거나 고와지면 달라진다
  const ground = (px, pz) => { let s = 0, n = 0; for (const T of tiles.values()) if (T?.t) for (let i = 0; i < T.own; i++) { const [x, z] = T.t[i]; if (abs(x - px) < 1200 && abs(z - pz) < 1200) { const h = heightAt(x, z); if (Number.isFinite(h)) { s += h; n++; } } } for (const q of yards?.list || []) if (abs(q.x - px) < 1200 && abs(q.z - pz) < 1200) { const h = heightAt(q.x, q.z); if (Number.isFinite(h)) { s += h; n++; } } return n ? s / n + n * 1e3 : 0; };
  function look(px, pz) {
    if (dead) return;
    if (!index) { if (!asked) { asked = true; fetch(new URL('data/power-grid.json', document.baseURI)).then(r => { if (!r.ok) throw Error('power ' + r.status); return r.json(); }).then(j => { index = new Set(); for (let i = 0; i < j.tiles.length; i += 2) index.add(j.tiles[i] + '_' + j.tiles[i + 1]); }).catch(() => setTimeout(() => { asked = false; }, 20000)); } return; }
    const want = new Set(), R = SEEN + 1300; for (let gx = floor((px - R) / TILE); gx <= floor((px + R) / TILE); gx++) for (let gz = floor((pz - R) / TILE); gz <= floor((pz + R) / TILE); gz++) if (index.has(gx + '_' + gz)) want.add(gx + '_' + gz);
    for (const k of tiles.keys()) if (!want.has(k)) { tiles.delete(k); at = null; }
    for (const k of want) if (!tiles.has(k)) {
      const [gx, gz] = k.split('_').map(Number); tiles.set(k, null);
      fetch(new URL(`data/power/w_${k}.bin`, document.baseURI)).then(r => { if (!r.ok) throw Error('power ' + r.status); return r.arrayBuffer(); }).then(b => { if (!dead && tiles.has(k)) { tiles.set(k, read(b, gx, gz)); at = null; } }).catch(() => setTimeout(() => tiles.get(k) === null && tiles.delete(k), 20000));
    }
    if (!yards && hypot(px, pz) > 13000) { yards = {}; import('./power-yards.js').then(async m => { const list = await m.loadYards(); if (!dead) { yards = { ...m, list }; at = null; } }).catch(() => setTimeout(() => { yards = null; }, 20000)); }
    if (job) return;
    const g = ground(px, pz); if (at && hypot(px - at[0], pz - at[1]) < MOVE && abs(g - sum) < .3) return;
    at = [px, pz]; sum = g; job = build(px, pz); raf ||= nextTurn(pump);
  }
  const timer = setInterval(() => { const p = globalThis.__game?.st?.pos; if (p) look(p.x, p.z); }, 1000);
  return {
    stats, update: look,
    dispose() { dead = true; clearInterval(timer); dropTurn(raf); job = null; clearNear(); clearWires(); unblock(); tiles.clear(); geo.dispose(); mat.dispose(); lmat.dispose(); },
  };
}
