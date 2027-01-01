#!/usr/bin/env node
// 한강변 고속화도로 감사 (강변북로, 올림픽대로, 내부순환로, 동부간선로와 그 램프): 실제 chunk-worker.js로 청크를 만들고
// 차가 달리는 면의 높이(고가는 ys, 지상은 런타임 지형)를 도로를 따라 3 m마다 재서 실제 도로와 다른 곳을 센다.
//   wave: 120 m 가우시안으로 고른 높이에서 .3 m 넘게 벗어난 표본 (실제 고속화도로 종단은 수백 m 곡선이라 출렁임이 없다)
//   steep: 9 m 구간 경사 > 7 % (본선 설계 최대 5 ~ 6 %, 램프 7 ~ 8 %)
//   kink: 이웃 9 m 구간끼리 경사가 4 %p 넘게 꺾임
//   step: 이어지는 두 조각의 끝(1.5 m 안, 같은 방향)의 높이가 .4 ~ 5 m 다름 (고가가 허공에서 끊겨 보이는 곳)
// 기준선: raw/overture/expressways.json (scripts/fetch-overture-expressways.py, 없으면 data/roads/expressway-ref.json)
//   node scripts/audit-expressways.mjs [--near=lat,lon,r] [--top=N] [--json=out] [--check=wave,steep,kink,step (per km, per km, per km, count)]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { terrainY } from './lib/seoul-road-worker.mjs';
import { ChunkCollider, createDeckSampler, pickY } from '../src/streamer.js';
import { roadTiles } from './lib/road-tiles.mjs';
import { getWorkerBridges } from '../src/han-geo.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CH = path.join(ROOT, 'public/chunks');
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1];
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const manifest = JSON.parse(fs.readFileSync(path.join(CH, 'manifest.json'), 'utf8'));
const O = manifest.origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [+(O.lat - z / O.kz).toFixed(5), +(O.lon + x / O.kx).toFixed(5)];
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', manifest.terrain.overview)));
// Include bridge bounds, profiles and rail-only flags. Omitting the mask
// can leave a second, low deck across the road below World Cup Bridge.
const hanBridges = getWorkerBridges();

// ── 기준선 (OSM via Overture): 이름 있는 네 도로 + 400 m 안의 연결로 ──
export const NAMES = ['강변북로', '올림픽대로', '내부순환로', '동부간선로', '동부간선도로'];
const RAW = path.join(ROOT, 'raw/overture/expressways.json'), REF = path.join(ROOT, 'data/roads/expressway-ref.json');
let ref;
if (fs.existsSync(RAW)) {
  const seg = JSON.parse(fs.readFileSync(RAW, 'utf8')).segments.filter(s => s.cls == 'motorway' || s.cls == 'trunk');
  const main = seg.filter(s => NAMES.includes(s.name)), G = new Map(), gk = (x, z) => Math.floor(x / 200) + ',' + Math.floor(z / 200);
  for (const s of main) for (const [lo, la] of s.pts) { const [x, z] = toXZ(la, lo); (G.get(gk(x, z)) || G.set(gk(x, z), []).get(gk(x, z))).push([x, z]); }
  const nearMain = (x, z) => { const a = Math.floor(x / 200), b = Math.floor(z / 200); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const p of G.get((a + i) + ',' + (b + j)) || []) if (Math.hypot(p[0] - x, p[1] - z) < 400) return true; return false; };
  ref = [...main, ...seg.filter(s => !NAMES.includes(s.name) && s.sub == 'link' && s.pts.some(([lo, la]) => nearMain(...toXZ(la, lo))))]
    .map(s => ({ n: s.name, l: s.sub == 'link' ? 1 : 0, p: s.pts.map(([lo, la]) => toXZ(la, lo).map(v => Math.round(v * 10) / 10)) }));
  if (!fs.existsSync(REF) || process.argv.includes('--write-ref')) fs.writeFileSync(REF, JSON.stringify({ src: 'Overture Maps 2026-11-18.0 transportation/segment (OpenStreetMap, ODbL), motorway/trunk named ' + NAMES.join(', ') + ' and links within 400 m', ways: ref }));
} else ref = JSON.parse(fs.readFileSync(REF, 'utf8')).ways;
const RG = new Map(), rk = (x, z) => Math.floor(x / 25) + ',' + Math.floor(z / 25);
for (const w of ref) for (let i = 1; i < w.p.length; i++) {
  const [ax, az] = w.p[i - 1], [bx, bz] = w.p[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 10);
  for (let k = 0; k <= n; k++) { const key = rk(ax + (bx - ax) * k / n, az + (bz - az) * k / n); const a = RG.get(key) || RG.set(key, new Set()).get(key); a.add(w); }
}
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)) : 0; return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
export function refAt(x, z, r = 12) { // 가장 가까운 기준선 [way, d]
  let best = null, bd = r; const a = Math.floor(x / 25), b = Math.floor(z / 25);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const w of RG.get((a + i) + ',' + (b + j)) || []) for (let k = 1; k < w.p.length; k++) { const d = segD(x, z, w.p[k - 1], w.p[k]); if (d < bd) { bd = d; best = w; } }
  return best && [best, bd];
}
const chunkList = () => { const s = new Set(); for (const key of RG.keys()) { const [a, b] = key.split(',').map(Number); for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s.add(Math.floor((a + dx) * 25 / 500) + ',' + Math.floor((b + dz) * 25 / 500)); } return [...s].filter(k => manifest.chunks[k]).map(k => k.split(',').map(Number)); };

// Ground road strips use the survey and bank transitions before the
// renderer lowers exposed riverbanks. Sample the same input here.
// A 3 m centreline scan misses the round end of a deck: wheels can
// switch to it several metres before the actual pavement ends. Reuse
// the near worker's triangles and deck sampler for the requested fork.
function checkFork(r, tx, tz, [x, z, y, arms], bend) {
  const close = p => Math.hypot(p[0] - x, p[1] - z) < .1;
  const approach = r.roadSegs.find(s => !s.ys && close(s.pts.at(-1)));
  const exits = r.roadSegs.filter(s => close(s.pts[0]));
  const upper = exits.find(s => s.ys);
  if (!approach || !upper || !Number.isFinite(y) || Math.abs(upper.ys[0] - y) > .02 || exits.length !== arms)
    throw Error('Missing road arm or unexpected deck height at ' + [x, z]);
  const coll = new ChunkCollider(terrainY);
  const key = tx + ',' + tz;
  coll.setRoad(key, r.road, r.roadSegs);
  const deck = createDeckSampler(new Map([[key, { tx, tz, lod: 'near', rs: r.roadSegs }]]), () => 0);
  // Distances are in metres along the centreline. Follow the previously
  // selected height so an underpass cannot borrow a higher carriageway.
  function sample(pts, pivot, start, end, measure) {
    const at = [];
    at[pivot] = 0;
    const span = i => Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    for (let i = pivot; i > 0; i--) at[i - 1] = at[i] - span(i);
    for (let i = pivot + 1; i < pts.length; i++) at[i] = at[i - 1] + span(i);
    if (at[0] > start || at.at(-1) < end) throw Error('Road probe too short');
    for (const offset of [-3, 0, 3]) {
      const heights = [];
      let i = 1;
      for (let k = start * 5; k <= end * 5; k++) {
        const d = k / 5;
        while (at[i] < d) i++;
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = at[i] - at[i - 1];
        const u = (bx - ax) / len, v = (bz - az) / len;
        const px = ax + u * (d - at[i - 1]) + v * offset, pz = az + v * (d - at[i - 1]) - u * offset;
        const ground = terrainY(px, pz), prior = heights.at(-1) ?? ground;
        const elevated = deck(px, pz, prior, 3.2);
        if (!Number.isFinite(elevated) && !Number.isFinite(coll.roadAt(px, pz, prior + 3.2, prior)))
          throw Error('Lost pavement at ' + [px, pz]);
        const road = pickY(coll.surfaceAt(px, pz, prior, 3.2), elevated, prior);
        const h = Math.max(ground, road);
        if (!Number.isFinite(h) || ground == null) throw Error('Missing surface at ' + [px, pz]);
        measure(heights, d, h);
        heights.push(h);
      }
    }
  }
  let peak = 0;
  for (const exit of exits) {
    const pts = [...approach.pts, ...exit.pts.slice(1)];
    sample(pts, approach.pts.length - 1, -40, 28, (hs, d, h) => {
      if (d === 0 && Math.abs(h - y) > .06) throw Error('Lost elevated joint at ' + [x, z, h]);
      if (hs.length) peak = Math.max(peak, Math.abs(h - hs.at(-1)));
    });
  }
  console.log('[fork]', [x, z], exits.length, 'arms, peak per 20 cm', peak.toFixed(3), 'm');
  if (peak > .04) throw Error('Abrupt road transition at ' + [x, z]);
  if (!bend) return;
  const [bx, bz, limit] = bend;
  const match = p => Math.hypot(p[0] - bx, p[1] - bz) < .1;
  const branch = exits.find(s => !s.ys && s.pts.some(match));
  if (!branch || !(limit > 0 && Number.isFinite(limit))) throw Error('Missing road bend or grade limit');
  let grade = 0, step = 0;
  sample(branch.pts, branch.pts.findIndex(match), -70, 25, (hs, d, h) => {
    if (hs.length) step = Math.max(step, Math.abs(h - hs.at(-1)));
    if (hs.length >= 45) grade = Math.max(grade, Math.abs(h - hs.at(-45)) * 100 / 9);
  });
  console.log('[bend]', [bx, bz], 'peak grade over 9 m', grade.toFixed(2) + '%', 'step', step.toFixed(3), 'm');
  if (grade > limit || step > .04) throw Error('Abrupt bend on the ground branch at ' + [bx, bz]);
}

// Optional split: joint x,z, surveyed starting height, number of outgoing arms.
const fork = arg('fork')?.split(',').map(Number);
// Optional grade check on its surface branch: bend x,z and 9 m grade limit (%).
const bend = arg('bend')?.split(',').map(Number);
if (bend && !fork) throw Error('Specify --fork for --bend');
let probed = false;
const build = await roadTiles(manifest, OV, hanBridges);

// ── 감사 ──
let list = chunkList();
if (arg('near')) { const [la, lo, r = 600] = arg('near').split(',').map(Number), [x, z] = toXZ(la, lo); list = list.filter(([tx, tz]) => Math.abs(tx * 500 + 250 - x) < r + 250 && Math.abs(tz * 500 + 250 - z) < r + 250); }
const t0 = Date.now(), st = { km: 0, deckKm: 0, wave: 0, steep: 0, kink: 0, step: 0 }, bad = [], ends = [];
const gauss = (Y, D, sig) => Y.map((_, i) => { let s = 0, w = 0; for (let j = 0; j < Y.length; j++) { const d = D[j] - D[i]; if (Math.abs(d) > 2.5 * sig) continue; const k = Math.exp(-d * d / (2 * sig * sig)); s += k * Y[j]; w += k; } return s / w; });
let done = 0;
for (const [tx, tz] of list) {
  const r = await build(tx, tz); if (!r?.roadSegs) continue;
  if (++done % 50 == 0) process.stderr.write(`\r${done}/${list.length}`);
  const x0 = tx * 500, z0 = tz * 500, inC = (x, z) => x >= x0 && x < x0 + 500 && z >= z0 && z < z0 + 500;
  if (fork && inC(fork[0], fork[1])) { checkFork(r, tx, tz, fork, bend); probed = true; }
  for (const s of r.roadSegs) {
    if (s.c > 2 || s.pts.length < 2) continue;
    // 기준선 위의 조각만 (중앙 표본 둘 이상이 12 m 안)
    const P = [], Y = [], D = [0];
    for (let i = 0; i < s.pts.length; i++) {
      if (i) { const [ax, az] = s.pts[i - 1], [bx, bz] = s.pts[i], L = Math.hypot(bx - ax, bz - az), n = s.ys ? 1 : Math.max(1, Math.ceil(L / 3)); for (let k = 1; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; D.push(D.at(-1) + L / n); P.push([x, z]); Y.push(s.ys ? s.ys[i - 1] + (s.ys[i] - s.ys[i - 1]) * k / n : terrainY(x, z)); } }
      else { P.push(s.pts[0]); Y.push(s.ys ? s.ys[0] : terrainY(...s.pts[0])); }
    }
    if (Y.some(v => v == null)) continue;
    const hit = P.filter((p, i) => i % 3 == 0 && refAt(...p)).length;
    if (hit < 2) continue;
    const rw = refAt(...P[P.length >> 1], 20)?.[0];
    for (const [e, i, j] of [[0, 0, 1], [1, P.length - 1, P.length - 2]]) ends.push({ x: P[i][0], z: P[i][1], y: Y[i], ux: P[i][0] - P[j][0], uz: P[i][1] - P[j][1], s, deck: !!s.ys, c: s.c });
    const sm = gauss(Y, D, 40);
    for (let i = 0; i < P.length; i++) {
      if (!inC(...P[i])) continue; // 청크 밖으로 나간 부분은 이웃 청크가 센다
      const dl = i ? D[i] - D[i - 1] : 0; st.km += dl / 1000; if (s.ys) st.deckKm += dl / 1000;
      if (i % 3) continue; // 표본 간격 약 9 m
      const ll = toLL(...P[i]), nm = rw?.n || '';
      if (Math.abs(Y[i] - sm[i]) > .3 && D[i] > 20 && D.at(-1) - D[i] > 20) { st.wave++; bad.push(['wave', +(Y[i] - sm[i]).toFixed(2), ll, nm, s.ys ? 'deck' : 'ground', s.c]); }
      let b = i; while (b < P.length - 1 && D[b] - D[i] < 9) b++;
      if (D[b] - D[i] < 8) continue;
      const g1 = (Y[b] - Y[i]) / (D[b] - D[i]);
      if (Math.abs(g1) > .07) { st.steep++; bad.push(['steep', +g1.toFixed(3), ll, nm, s.ys ? 'deck' : 'ground', s.c]); }
      let c = b; while (c < P.length - 1 && D[c] - D[b] < 9) c++;
      if (D[c] - D[b] >= 8 && Math.abs((Y[c] - Y[b]) / (D[c] - D[b]) - g1) > .04) { st.kink++; bad.push(['kink', +((Y[c] - Y[b]) / (D[c] - D[b]) - g1).toFixed(3), ll, nm, s.ys ? 'deck' : 'ground', s.c]); }
    }
  }
}
// 끝끼리: 1.5 m 안, 이어지는 방향(한쪽은 들어오고 한쪽은 나감), 높이 차 .4 ~ 5 m. 같은 조각이 이웃 청크에서 다시 만들어진 것은 같은 높이라 걸리지 않는다
const EG = new Map(), ek = (x, z) => Math.floor(x / 3) + ',' + Math.floor(z / 3);
for (const e of ends) { const L = Math.hypot(e.ux, e.uz) || 1; e.ux /= L; e.uz /= L; (EG.get(ek(e.x, e.z)) || EG.set(ek(e.x, e.z), []).get(ek(e.x, e.z))).push(e); }
const seenStep = new Set();
for (const e of ends) {
  const a = Math.floor(e.x / 3), b = Math.floor(e.z / 3);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const f of EG.get((a + i) + ',' + (b + j)) || []) {
    if (f === e || f.s === e.s || Math.hypot(f.x - e.x, f.z - e.z) > 1.5 || e.ux * f.ux + e.uz * f.uz > -.7) continue;
    const dy = Math.abs(e.y - f.y), k = [Math.round(e.x), Math.round(e.z)].join();
    if (dy < .4 || dy > 5 || seenStep.has(k)) continue;
    seenStep.add(k); st.step++; bad.push(['step', +dy.toFixed(2), toLL(e.x, e.z), refAt(e.x, e.z, 20)?.[0].n || '', (e.deck ? 'deck' : 'ground') + '/' + (f.deck ? 'deck' : 'ground'), e.c]);
  }
}
if (fork && !probed) throw Error('Missing fork tile ' + fork);
const per = v => +(v / (st.km || 1)).toFixed(2);
const sum = { chunks: done, km: +st.km.toFixed(1), deckKm: +st.deckKm.toFixed(1), wavePerKm: per(st.wave), steepPerKm: per(st.steep), kinkPerKm: per(st.kink), steps: st.step, sec: Math.round((Date.now() - t0) / 1000) };
process.stderr.write('\r');
console.log(JSON.stringify(sum));
if (arg('check') != null && !done) throw Error('Road audit checked no chunks');
const order = { step: 0, wave: 1, kink: 2, steep: 3 };
bad.sort((a, b) => order[a[0]] - order[b[0]] || Math.abs(b[1]) - Math.abs(a[1]));
const shown = []; for (const w of bad) { if (shown.length >= +(arg('top') ?? 15)) break; if (!shown.some(s => s[0] == w[0] && Math.abs(s[2][0] - w[2][0]) + Math.abs(s[2][1] - w[2][1]) < .001)) shown.push(w); }
for (const w of shown) console.log(JSON.stringify(w));
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ sum, bad }));
if (arg('check')) {
  const [W, S, K, P] = arg('check').split(',').map(Number), fail = [];
  if (sum.wavePerKm > W) fail.push(`wave ${sum.wavePerKm}/km > ${W}`); if (sum.steepPerKm > S) fail.push(`steep ${sum.steepPerKm}/km > ${S}`);
  if (sum.kinkPerKm > K) fail.push(`kink ${sum.kinkPerKm}/km > ${K}`); if (sum.steps > P) fail.push(`steps ${sum.steps} > ${P}`);
  if (fail.length) { console.error('[expressways] ' + fail.join(', ')); process.exit(1); }
}
