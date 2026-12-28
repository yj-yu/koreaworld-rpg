// 지방 강변 공원(울산 태화강, 대구 금호강, 광주 영산강, 대전 갑천): 산책,자전거 길 바닥, 의자, 가로등, 작은 운동 기구 마당
// 자료: public/props/river-parks.json(scripts/bake-river-parks.mjs): 길 선은 OSM(ODbL)이 있으면 그 선(e 0), 없으면 물가 + 20 m 추정(e 1, 둔치 덮개(숲,잔디,모래,습지,농경지,맨땅) 위만, 도시 지면 아님). 소품 자리,간격은 절차적 추정
//   OSM 운동 기구 자리(leisure=fitness_station),의자(amenity=bench) 점은 그 자리에
// 피함: public/traffic-ext/bike-paths.json 둑 자전거길(= public/props/promenades.js 강 난간,의자,가로등 선) 3.5 m 안, 건물, 차도
// 소품(선의 호 길이 s로 정함, 청크와 무관하게 같은 자리; 선 반폭 hw = w/2):
//   길 바닥: 10 m 이하 조각, 양끝 높이 = 가로 세 점 최고 지반 + 0.05, 두께 0.3, 이음 0.3 m 겹침, 앞뒤 기울기(p). 자전거(k 0),같이 쓰는 길(k 2)은 짙은 붉은 아스팔트,
//     보행(k 1)은 포장(포장 아님 표시면 흙색). 조각 가운데,양끝이 건물 안이거나 이미 있는 길(전국 타일 길, 등급 ≤ 9) 위면 없음(그 길이 이미 그려짐)
//   가운데 선(자전거,같이 쓰는 길, 그려진 조각 위만): 2 m 선 4 m마다, 노란색
//   의자: s = 25 + 50k, 물 쪽 d = hw + 1.0, 물을 봄(앉는 판, 등판 땅 쪽, 다리 2)
//   가로등: s = 17 + 35k, 땅 쪽 d = −(hw + 0.7), 기둥 0.12 × 4.2 m, 길 쪽 팔 0.8 m, 등 머리(밝은 색)
//   운동 기구 마당: s = 350 + 700k, 땅 쪽 d = −(hw + 4.5)(가운데), 고무 바닥 8 × 5 m(지반 차 ≤ 0.6 m) + 철봉(기둥 2.3 m 둘 + 봉), 허리 돌리기(기둥 + 원판),
//     등 펴기(기둥 2 + 가로봉 0.9 m), 앉아 밀기(틀 + 앉는 판), 색은 무늬 없는 노랑,파랑,초록
//   생략: 부분 자리 중 하나라도 건물 안, 차도(등급 ≤ 5) 0.3 m 안, 다른 강변 길 바닥(반폭 + 0.3) 위, 둑 자전거길 3.5 m 안, 지형 물 칸(o.coverAt 3) 위. 마당은 2 m 격자 모두
//     길 바닥 조각도 양끝,가운데가 물 칸이면 없음
// 메시 1개(DC +1): 단위 상자(Lambert + instanceColor), 이름 river-parks. 충돌체 없음. 지방 청크(manifest에 없는 청크)만. 밤 빛은 아직 없음(등 머리는 밝은 색만)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o); 자료 둘은 이 모듈 URL 기준으로,
//   플레이어가 처음 지방 청크에 들어설 때 받음(받기 전엔 빈 층, 서울에서는 받지 않음)
// 진주성 성곽,성문,누각(public/props/jinju-fortress.js, gpu-a shots-1214-n 진주 1,2)도 이 층이 같이 만듦(번들 그대로, 강가 성)
import { make as makeFortress } from './jinju-fortress.js';
import { mappedPoints } from '../grounds/points/real.js';
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, mergeParts } = L;
  const { hypot: Mhypot, atan2: Matan2, floor: Mfloor, min: Mmin, max: Mmax, abs: Mabs } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const BIKE = lin([0.46, 0.22, 0.2]), WALK = lin([0.66, 0.62, 0.55]), DIRT = lin([0.55, 0.47, 0.36]), DASH = lin([0.92, 0.78, 0.25]);
  const WOOD = lin([0.56, 0.4, 0.25]), IRON = lin([0.2, 0.21, 0.22]), POLE = lin([0.45, 0.47, 0.5]), HEAD = lin([0.96, 0.93, 0.82]);
  const MAT = lin([0.25, 0.42, 0.5]), EQ = [[0.9, 0.72, 0.15], [0.2, 0.42, 0.75], [0.3, 0.6, 0.3]].map(lin);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const PIECE = 10, BENCH = 50, LAMP = 35, FIT = 700, C0 = 500, PROM = 3.5;
  const pairs = p => { const o = []; for (let i = 0; i + 1 < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
  // 선 목록 [{ id, k, w, p, e, water, P }], 점 [{ id, kind: 'fit'|'bench', x, z, yaw }], 둑 자전거길 선 [[x, z]...]
  const linesOf = data => { const out = []; for (const r of data?.rivers || []) for (const q of r.paths) out.push({ id: r.id, k: q.k, w: q.w, p: q.p, e: q.e, water: q.water, P: pairs(q.pts) }); return out; };
  const pointsOf = data => { const out = []; for (const r of data?.rivers || []) { for (const [x, z, yaw] of r.fitness) out.push({ id: r.id, kind: 'fit', x, z, yaw }); for (const [x, z, yaw] of r.benches) out.push({ id: r.id, kind: 'bench', x, z, yaw }); } return out; };
  const walker = P => {
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Mhypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    let j = 1;
    return { len: cum[cum.length - 1], at: s => { if (s < cum[j - 1]) j = 1; while (j < P.length - 1 && cum[j] < s) j++; const a = P[j - 1], b = P[j], l = cum[j] - cum[j - 1] || 1, t = (s - cum[j - 1]) / l, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, tx, tz]; } };
  };
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0; return Mhypot(x - ax - t * dx, z - az - t * dz); };
  // 선분 격자: near(x, z, pad, skip) = 어느 선분이든 (반폭 + pad) 안(skip 선 제외)
  // Preserve the padded 50 m grid. Each cell points into a compact chain of
  // (line, end vertex, previous entry) indices, sharing the original coordinates.
  // No coordinate quantization. A zero offset denotes the end of the chain.
  const segIndex = lines => {
    const heads = new Map();
    // The Korean map fits well within +/-32768 cells on either axis.
    const key = (gx, gz) => gx * 65536 + gz;
    const build = entries => {
      let at = 3;
      for (let li = 0; li < lines.length; li++) {
        const { P, hw } = lines[li];
        for (let i = 1; i < P.length; i++) {
          const a = P[i - 1], b = P[i];
          const left = Mfloor((Mmin(a[0], b[0]) - hw - 4) / 50);
          const right = Mfloor((Mmax(a[0], b[0]) + hw + 4) / 50);
          const top = Mfloor((Mmin(a[1], b[1]) - hw - 4) / 50);
          const bottom = Mfloor((Mmax(a[1], b[1]) + hw + 4) / 50);
          if (!entries) {
            at += 3 * (right - left + 1) * (bottom - top + 1);
            continue;
          }
          for (let gx = left; gx <= right; gx++) for (let gz = top; gz <= bottom; gz++) {
            const cell = key(gx, gz);
            entries[at] = li;
            entries[at + 1] = i;
            entries[at + 2] = heads.get(cell) || 0;
            heads.set(cell, at);
            at += 3;
          }
        }
      }
      return at;
    };
    const entries = new Uint32Array(build(null));
    build(entries);
    return (x, z, pad, skip = -1) => {
      const cell = key(Mfloor(x / 50), Mfloor(z / 50));
      for (let at = heads.get(cell); at; at = entries[at + 2]) {
        const li = entries[at];
        if (li === skip) continue;
        const ln = lines[li], i = entries[at + 1], a = ln.P[i - 1], b = ln.P[i];
        if (segD(x, z, a[0], a[1], b[0], b[1]) < ln.hw + pad) return true;
      }
      return false;
    };
  };
  // 표본(청크별, 표본 자리의 청크): { k: 'piece'|'dash'|'bench'|'lamp'|'fit', line, s, s0, s1, x, z, tx, tz, nx, nz(물 쪽 법선) }
  const samplesOf = (lines, points) => {
    const bb = lines.map(ln => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of ln.P) { x0 = Mmin(x0, x); x1 = Mmax(x1, x); z0 = Mmin(z0, z); z1 = Mmax(z1, z); } const M = ln.w / 2 + 10; return [x0 - M, z0 - M, x1 + M, z1 + M]; });
    const scan = (ln, li, put) => {
      const w = walker(ln.P), hw = ln.w / 2;
      const at = (s, d, k, extra) => { const [x, z, tx, tz] = w.at(s), nx = -tz * ln.water, nz = tx * ln.water; put({ k, line: li, s, x: x + nx * d, z: z + nz * d, tx, tz, nx, nz, ...extra }); };
      const n = Math.max(1, Math.ceil(w.len / PIECE));
      for (let i = 0; i < n; i++) { const s0 = w.len * i / n, s1 = w.len * (i + 1) / n; at((s0 + s1) / 2, 0, 'piece', { s0, s1 }); }
      if (ln.k !== 1) for (let s = 2; s <= w.len - 1; s += 4) at(s, 0, 'dash');
      for (let s = BENCH / 2; s <= w.len; s += BENCH) at(s, hw + 1.0, 'bench');
      for (let s = 17; s <= w.len; s += LAMP) at(s, -(hw + 0.7), 'lamp');
      for (let s = FIT / 2; s <= w.len; s += FIT) at(s, -(hw + 4.5), 'fit');
    };
    const ck = o => Mfloor(o.x / C0) + ',' + Mfloor(o.z / C0), cache = new Map();
    const chunk = key => {
      let c = cache.get(key);
      if (c) { cache.delete(key); cache.set(key, c); return c; }
      const [tx, tz] = key.split(',').map(Number), x0 = tx * C0, z0 = tz * C0, out = [];
      lines.forEach((ln, li) => { const b = bb[li]; if (b[2] < x0 || b[0] > x0 + C0 || b[3] < z0 || b[1] > z0 + C0) return; scan(ln, li, o => { if (ck(o) === key) out.push(o); }); });
      for (const p of points) if (ck(p) === key) { const tx = Math.cos(p.yaw), tz = -Math.sin(p.yaw); out.push({ k: p.kind, osm: 1, line: -1, s: 0, x: p.x, z: p.z, tx, tz, nx: -tz, nz: tx }); }
      cache.set(key, c = out.length ? out : null);
      if (cache.size > 48) cache.delete(cache.keys().next().value);
      return c;
    };
    return { get: key => chunk(key) || undefined };
  };
  // 반환 [{ x, y(가운데), z, yaw, s, col, p(앞뒤 기울기) }], 기록 placeSteps.last = { pieces, dashes, benches, lamps, fits, osm, lines }
  function* placeSteps({ tx, tz, bAt, rd, H, samples, lines, onPath, onProm, cover, mapped = null }) {
    const out = [], S = samples.get(tx + ',' + tz) || [], stat = { pieces: 0, dashes: 0, benches: 0, lamps: 0, fits: 0, osm: 0, lines: new Set() };
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    // 지형 물 칸(cover 3) 위 아님(shots-1212-z 2)
    const dry = (x, z) => !cover || cover(x, z) !== 3;
    const ok = (x, z, skip = -1, pad = 0.3) => !rd(x, z, 0.3, 5) && !inB(x, z) && !onPath(x, z, pad, skip) && !onProm(x, z) && dry(x, z);
    const box = (x, y, z, yaw, s, col, p) => out.push(p ? { x, y, z, yaw, s, col, p } : { x, y, z, yaw, s, col });
    // 길 조각 그려짐 여부(가운데 선이 같은 판정을 씀)
    const pieceOk = (ln, li, x0, z0, x1, z1) => [[x0, z0], [(x0 + x1) / 2, (z0 + z1) / 2], [x1, z1]].every(([x, z]) => !inB(x, z) && !rd(x, z, 0, 9) && !onProm(x, z) && dry(x, z));
    const tops = (ln, x, z, nx, nz) => { const hw = ln.w / 2; return Mmax(H(x, z), H(x + nx * hw, z + nz * hw), H(x - nx * hw, z - nz * hw)) + 0.05; };
    let n = 0;
    for (const q of S) {
      if (++n % 128 === 0) yield;
      const ln = lines[q.line], yawT = Matan2(-q.tz, q.tx);
      if (q.k === 'piece' || q.k === 'dash') {
        const w = ln.walk, n0 = Math.max(1, Math.ceil(w.len / PIECE));
        const i = q.k === 'piece' ? Math.round(q.s0 / w.len * n0) : Mmin(n0 - 1, Mfloor(q.s / w.len * n0)), s0 = w.len * i / n0, s1 = w.len * (i + 1) / n0;
        const [ax, az] = w.at(s0), [bx, bz] = w.at(s1);
        // 가운데 선은 자기 자리도 물 칸 아님(조각 세 점 사이)
        if (!pieceOk(ln, q.line, ax, az, bx, bz) || (q.k === 'dash' && !dry(q.x, q.z))) continue;
        // 조각 = 양끝을 잇는 곧은 판(굽은 곳은 줄 길이), 가로 법선도 그 줄 기준
        const L = Mhypot(bx - ax, bz - az) || 1e-6, cnx = -(bz - az) / L, cnz = (bx - ax) / L;
        const y0 = tops(ln, ax, az, cnx, cnz), y1 = tops(ln, bx, bz, cnx, cnz), yaw = Matan2(bx - ax, bz - az), pitch = -Matan2(y1 - y0, L);
        stat.lines.add(ln.id);
        if (q.k === 'piece') {
          // 로컬 z = 길 방향, 로컬 x축으로 p 돌리면 +z 끝이 높을 때 p < 0
          box((ax + bx) / 2, (y0 + y1) / 2 - 0.15, (az + bz) / 2, yaw, [ln.w, 0.3, L + 0.3], ln.k === 1 ? (ln.p ? WALK : DIRT) : BIKE, pitch);
          stat.pieces++;
        } else {
          const f = Mmin(1, Mmax(0, (q.s - s0) / (s1 - s0 || 1))), y = y0 + (y1 - y0) * f;
          box(q.x, y + 0.01, q.z, yaw, [0.12, 0.02, 2], DASH, pitch);
          stat.dashes++;
        }
        continue;
      }
      const skip = q.line;
      if (!q.osm && (q.k === 'bench' || q.k === 'lamp') && mapped?.(q.k === 'bench' ? 'seat' : 'lamp', q.x, q.z)) continue; // the map has one there
      if (q.k === 'bench') {
        // 의자: 로컬 x = 접선, 등판은 땅 쪽(−n), 물(+n)을 봄
        const parts = [[0, 0], [-0.22, 0], [0, -0.65], [0, 0.65]];
        if (!parts.every(([d, t]) => ok(q.x + q.nx * d + q.tx * t, q.z + q.nz * d + q.tz * t, q.osm ? -2 : skip))) continue;
        const g = H(q.x, q.z);
        box(q.x, g + 0.45, q.z, yawT, [1.6, 0.06, 0.45], WOOD);
        box(q.x - q.nx * 0.22, g + 0.75, q.z - q.nz * 0.22, yawT, [1.6, 0.4, 0.05], WOOD);
        for (const e of [-0.65, 0.65]) box(q.x + q.tx * e, g + 0.21, q.z + q.tz * e, yawT, [0.06, 0.42, 0.42], IRON);
        stat.benches++; if (q.osm) stat.osm++;
      } else if (q.k === 'lamp') {
        // 팔은 길 쪽(+n)으로 0.8 m
        const parts = [[0, 0], [0.4, 0], [0.75, 0]];
        if (!parts.every(([d, t]) => ok(q.x + q.nx * d + q.tx * t, q.z + q.nz * d + q.tz * t, skip, 0)) || !ok(q.x, q.z, skip)) continue;
        const g = H(q.x, q.z);
        box(q.x, g + 2.1, q.z, yawT, [0.12, 4.2, 0.12], POLE);
        box(q.x + q.nx * 0.4, g + 4.15, q.z + q.nz * 0.4, yawT + Math.PI / 2, [0.07, 0.07, 0.8], POLE);
        box(q.x + q.nx * 0.75, g + 4.05, q.z + q.nz * 0.75, yawT, [0.36, 0.12, 0.24], HEAD);
        stat.lamps++;
      } else if (q.k === 'fit') {
        // 마당: 로컬 a = 접선(± 4), d = 법선(± 2.5)
        const at = (a, d) => [q.x + q.tx * a + q.nx * d, q.z + q.tz * a + q.nz * d];
        let lo = Infinity, hi = -Infinity, good = true;
        for (let a = -4; good && a <= 4; a += 2) for (let d = -2.5; d <= 2.5; d += 2.5) { const [x, z] = at(a, d); if (!ok(x, z, q.osm ? -2 : -1, 0.5)) { good = false; break; } const y = H(x, z); lo = Mmin(lo, y); hi = Mmax(hi, y); }
        if (!good || hi - lo > 0.6) continue;
        const top = hi + 0.04, P = (a, d, y, s, col) => { const [x, z] = at(a, d); box(x, y, z, yawT, s, col); };
        P(0, 0, (top + lo - 0.1) / 2, [8, top - lo + 0.1, 5], MAT);
        // 철봉
        for (const a of [-3.4, -1.8]) P(a, 0, top + 1.15, [0.1, 2.3, 0.1], EQ[1]);
        P(-2.6, 0, top + 2.25, [1.7, 0.06, 0.06], EQ[1]);
        // 허리 돌리기
        P(-0.3, 0, top + 0.45, [0.12, 0.9, 0.12], EQ[0]);
        P(-0.3, 0, top + 0.1, [0.7, 0.06, 0.7], EQ[0]);
        // 등 펴기
        for (const d of [-0.6, 0.6]) P(1.6, d, top + 0.45, [0.1, 0.9, 0.1], EQ[2]);
        P(1.6, 0, top + 0.9, [0.06, 0.06, 1.3], EQ[2]);
        // 앉아 밀기
        P(3.2, 0, top + 0.6, [0.9, 1.2, 0.12], EQ[0]);
        P(3.2, 0.45, top + 0.4, [0.6, 0.06, 0.45], EQ[1]);
        stat.fits++; if (q.osm) stat.osm++;
      }
    }
    placeSteps.last = { ...stat, lines: [...stat.lines] };
    return out;
  }
  const MAX = 14000;
  const prepare = (data, bike) => {
    const lines = linesOf(data).map(ln => ({ ...ln, hw: ln.w / 2, walk: walker(ln.P) })), points = pointsOf(data);
    const prom = (bike?.rivers || []).flatMap(r => r.paths.map(p => ({ P: pairs(p), hw: PROM })));
    const onPath = segIndex(lines), pi = segIndex(prom), onProm = (x, z) => pi(x, z, 0);
    return { lines, points, samples: samplesOf(lines, points), onPath, onProm };
  };
  const create = (o, data) => {
    // 자료는 플레이어가 처음 지방 청크(manifest에 없는 청크)에 들어설 때 받음(서울에서만 놀면 안 받음)
    let inner = null, dead = false, loading = false, asked = !!data;
    const fort = makeFortress(L).create(o);
    const build = (d, bike) => {
      if (dead || inner) return;
      const P = prepare(d, bike);
      const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
      inner = createStreetProps({
        ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX, radius: [450, 280], move: 60, target: 'coll', col: true,
        compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps({ ...ctx, ...P, cover: o.coverAt, mapped: yield* mappedPoints(ctx) }) : []; },
        write: (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p)); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); },
      });
      inner.mesh.name = 'river-parks';
      inner.lines = P.lines;
    };
    if (data) build(data.parks, data.bike);
    const ask = () => {
      asked = loading = true;
      const u = f => new URL(f, import.meta.url).href, get = f => fetch(u(f)).then(r => (r.ok ? r.json() : null));
      Promise.all([get('./river-parks.json'), get('../traffic-ext/bike-paths.json')]).then(([p, b]) => p && build(p, b)).catch(() => {}).finally(() => { loading = false; });
    };
    return {
      get items() { return inner?.items || []; }, get busy() { return loading || !!inner?.busy || fort.busy; }, fortress: fort, get mesh() { return inner?.mesh; }, get lines() { return inner?.lines || []; },
      update(t, p) { if (!asked && p && o.manifest?.chunks && !o.manifest.chunks[Mfloor(p.x / C0) + ',' + Mfloor(p.z / C0)]) ask(); inner?.update(t, p); fort.update(t, p); }, dispose() { dead = true; fort.dispose(); inner?.dispose(); },
    };
  };
  return { linesOf, pointsOf, prepare, placeSteps, place: o => run(placeSteps(o)), create };
}
