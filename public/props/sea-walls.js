// 지방 바닷가 호안(돌 앞치마 + 수직 벽 면 + 난간 + 가로등): 포장 땅과 바다가 지형 한 칸(10 m) 비탈로 만나는 곳. 절차적 추정(실측 아님: 호안 자리,높이 자료 없음, 런타임 지형에서 찾음)
// [gpu-a shots-1214-k 여수 2] 34.7440,127.7518 오동도 뭍 들머리: 2 m 포장 땅이 바다(0 m)로 10 m 비탈 지형이라 바다 판이 회색 비탈을 사선으로 잘라 보이고, 20시 가로등 80 m 안 0
// 찾기(청크마다, 지형 칸 10 m 격자 = 런타임 타일 꼭짓점): 칸 네 꼭짓점 중 바다(o.coverAt 3, 높이 ≤ 0.3 m)와 포장 땅(덮개 0, 6, 14, 16 ~ 31, 높이 ≥ LAND m)이 같이 있으면
//   높이 LEVEL m 등고선(칸 변 직선 보간, 교차 2점일 때만, 선분 가운데에서 법선 ±6 m 안 실제 LEVEL 자리로 옮김)이 벽 면 선. 땅 쪽 법선 n(높은 쪽), 위 높이 top = 땅 꼭짓점 최고, 깊이 D = 면에서 n 따라 0.5 m씩 높이 ≥ top − 0.08인 곳(≤ DMAX)
//   앞치마 상자: 면 ~ 면 + D, 위 = top + 0.06(비탈을 덮음), 밑 = −1.5(물 쪽 면이 수직 벽). 길이 = 선분 + 0.3(이웃 선분과 겹침)
//   땅 꼭짓점 = 포장 덮개이고 높이 ≥ LAND, 또는 모래 덮개(8, 바다 가까운 낮은 땅에서 바뀐 칸)인데 높이 ≥ HSAND(호안 위, 모래 해변은 이보다 낮음)
//   생략: 상자 가운데,뒤 두 모서리가 건물 안이거나 길(등급 ≤ 9) 0.5 m 안, 앞치마 가운데가 갯벌(9), 산책로,바닷가 선(promenades.js 선 표본)과 카페리 경사로(SLIPS) 8 m 안, 항만 안벽(ports.json) 120 m 안
//   위 높이가 HMAX m(추정)보다 높은 땅은 호안이 아니라 비탈이나 절벽: 생략(제주 용두암 옆 외딴 10 m 콘크리트 상자, 여수 만성리 해변의 5 ~ 17 m 벽이 서던 곳). 모래 칸이 낀 자리는 SMAX(3 m, 추정)까지만: 그보다 높은 모래는 표고 자료가 들어 올린 해변
//   난간: 면 + 0.25 m에 기둥(0.07 × 1.05) 2.5 m마다 + 가로대 둘(0.5, 1.0 m). 가로등: 칸 번호 해시 < LAMP_P(0.4), 면 + min(D − 0.6, 3) m, 기둥 5 m + 팔 + 머리(lh)
// 밤: 머리 Lambert 발광(GLOW × 길 가로등 streetlight-pools uGlow) + 빛 웅덩이(같은 재질). 메시는 첫 호안이 생길 때 장면에 넣음(sea-walls, 밤 sea-wall-lamp-heads, sea-wall-light-pools)
// 번들 밖 모듈(public/props, totalJS 밖): public/props/promenades.js create가 같이 만듦(번들 그대로). o.coverAt 없으면 빈 층
import { FERRIES } from '../traffic-ext/ferries-data.js';
import { shoreRound, waitForShore } from '../grounds/shore/real.js';
// 카페리 경사로(traffic-ext/ferries.js 폭 8 m) 자리: 차가 오르내리는 길에는 호안과 난간을 세우지 않음. 배 쪽 끝 ~ 부두 점 ~ 줄 맨 앞, 가운데와 양옆 6 m 표본
export const SLIPS = FERRIES.routes.flatMap(r => [r.a, r.b]).flatMap(({ c, land, q }) => {
  const L = Math.hypot(land[0] - c[0], land[1] - c[1]), out = [];
  for (const [a, b] of [[[c[0] + (land[0] - c[0]) * 20 / L, c[1] + (land[1] - c[1]) * 20 / L], land], [land, q[0]]]) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, n = Math.ceil(l / 3);
    for (let k = 0; k <= n; k++) for (const w of [-6, 0, 6]) out.push([a[0] + dx * k / n - dz / l * w, a[1] + dz * k / n + dx / l * w]);
  }
  return out;
});
export const LEVEL = 0.15, LAND = 1.2, HSAND = 1.5, DMAX = 14, HMAX = 5.6, SMAX = 3, SEA = 0.3, GRID = 10, LAMP_P = 0.4, PIER = 3;
// Keep references in the 500 m tiles touched by each clearance, including
// across seams. Never expand an entire promenade into 4 m point arrays.
const TILE = 500;
const key = (x, z) => x * 4096 + z; // Korean world span < 4096 tiles
export function indexShore(points, lines = []) {
  const tiles = new Map();
  function put(x0, z0, x1, z1, item) {
    const right = Math.floor(x1 / TILE), bottom = Math.floor(z1 / TILE);
    for (let x = Math.floor(x0 / TILE); x <= right; x++) {
      for (let z = Math.floor(z0 / TILE); z <= bottom; z++) {
        const id = key(x, z);
        let bucket = tiles.get(id);
        if (!bucket) tiles.set(id, bucket = []);
        bucket.push(item);
      }
    }
  }
  for (const p of points) {
    const [x, z, r = 8] = p;
    put(x - r, z - r, x + r, z + r, p);
  }
  for (const { P } of lines) {
    for (let i = 1; i < P.length; i++) {
      const [x, z] = P[i - 1], [u, v] = P[i];
      const dx = u - x, dz = v - z, len2 = dx * dx + dz * dz;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 4));
      put(Math.min(x, u) - 8, Math.min(z, v) - 8, Math.max(x, u) + 8, Math.max(z, v) + 8,
        [x, z, 8, dx, dz, n, len2]);
    }
  }
  return (tx, tz) => tiles.get(key(tx, tz));
}

// Project onto the segment and round to the nearest of its n+1 samples.
// This preserves the original 4 m spacing even near the 8 m cutoff.
export function blocksWall(sites, x, z) {
  if (!sites) return false;
  for (let i = 0; i < sites.length; i++) {
    const p = sites[i], r = p[2] ?? 8;
    let dx = x - p[0], dz = z - p[1];
    if (p[6]) {
      const n = p[5];
      const j = Math.min(n, Math.max(0, Math.round((dx * p[3] + dz * p[4]) * n / p[6])));
      dx = x - (p[0] + p[3] * j / n);
      dz = z - (p[1] + p[4] * j / n);
    }
    if (dx * dx + dz * dz < r * r) return true;
  }
  return false;
}

export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, mergeParts } = L;
  const { hypot: Mhypot, atan2: Matan2, floor: Mfloor, min: Mmin, max: Mmax, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const STONE = lin([0.55, 0.53, 0.48]), RAILC = lin([0.3, 0.33, 0.32]), POLE = lin([0.45, 0.47, 0.5]), HEAD = lin([0.96, 0.93, 0.82]);
  const LED = [1, 0.82, 0.64], GLOW = 9, LMAX = 600, PX = 4, PZ = 3, LIFT = 0.29;
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const paved = c => c === 0 || c === 6 || c === 14 || (c >= 16 && c <= 31);
  const hash = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  // 반환 [{ x, y, z, yaw, s, col, lh? }], 기록 placeSteps.last = { walls, posts, lamps, skip: { bldg, road, sand, prom, port, deep, tall } }
  //   avoid = [[x, z, 거리 = 8]...](산책로 선 표본, 모래 해변 물가 beach-keep.js), quays = [[ax, az, bx, bz, 거리 = 120]...](항만 안벽, 여객 항구 부두 34 m)
  //   piers = 지도에 있는 방파제, 부두, 잔교(public/grounds/shore/real.js, OSM ODbL): 실제 구조물이 서는 자리에는 추정 호안을 세우지 않음
  function* placeSteps({ tx, tz, bAt, rd, H, cover, avoid = [], shore, quays = [], piers }) {
    const out = [], rec = { walls: 0, posts: 0, lamps: 0, segs: [], skip: { bldg: 0, road: 0, sand: 0, prom: 0, port: 0, deep: 0, tall: 0, pier: 0 } };
    placeSteps.last = rec;
    if (!cover) return out;
    const C0 = TILE, x0 = tx * C0, z0 = tz * C0, N = C0 / GRID;
    const near = shore ? shore(tx, tz) : avoid;
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && o.pts && pip(x, z, o.pts));
    for (let j = 0; j < N; j++) {
      yield;
      for (let i = 0; i < N; i++) {
        const cx = [x0 + i * GRID, x0 + (i + 1) * GRID, x0 + (i + 1) * GRID, x0 + i * GRID], cz = [z0 + j * GRID, z0 + j * GRID, z0 + (j + 1) * GRID, z0 + (j + 1) * GRID];
        const h = cx.map((x, k) => H(x, cz[k])), c = cx.map((x, k) => cover(x, cz[k]));
        const sea = h.map((v, k) => c[k] === 3 && v <= SEA), land = h.map((v, k) => (paved(c[k]) && v >= LAND) || (c[k] === 8 && v >= HSAND));
        if (!sea.some(Boolean) || !land.some(Boolean)) continue;
        const pts = [];
        for (let k = 0; k < 4; k++) { const k2 = (k + 1) & 3, a = h[k] - LEVEL, b = h[k2] - LEVEL; if ((a < 0) !== (b < 0)) { const t = a / (a - b); pts.push([cx[k] + (cx[k2] - cx[k]) * t, cz[k] + (cz[k2] - cz[k]) * t]); } }
        if (pts.length !== 2) continue;
        let [[ax, az], [bx, bz]] = pts;
        const l = Mhypot(bx - ax, bz - az);
        if (l < 1) continue;
        const ux = (bx - ax) / l, uz = (bz - az) / l;
        let mx = (ax + bx) / 2, mz = (az + bz) / 2, nx = -uz, nz = ux;
        if (H(mx + nx, mz + nz) < H(mx - nx, mz - nz)) { nx = -nx; nz = -nz; }
        // 칸 변 보간 선분 가운데는 가파른 칸에서 등고선을 벗어남: 법선 따라 −6 ~ +6 m(0.25 m)에서 높이가 LEVEL을 처음 넘는 자리로 선분을 옮김
        let face = NaN;
        for (let d = -5.75, f0 = H(mx - nx * 6, mz - nz * 6); d <= 6 + 1e-9; d += 0.25) { const f1 = H(mx + nx * d, mz + nz * d); if (f0 < LEVEL && f1 >= LEVEL) { face = d - 0.25 + 0.25 * (LEVEL - f0) / (f1 - f0); break; } f0 = f1; }
        if (!(face === face)) { rec.skip.deep++; continue; }
        mx += nx * face; mz += nz * face; ax += nx * face; az += nz * face; bx += nx * face; bz += nz * face;
        // 면 앞 2 m가 바다(물 칸, 높이 ≤ SEA)여야 함(땅 안 낮은 곳 등고선 아님)
        if (!(H(mx - nx * 2, mz - nz * 2) <= SEA && cover(mx - nx * 2, mz - nz * 2) === 3)) { rec.skip.deep++; continue; }
        const top = Mmax(...h.filter((_, k) => land[k]));
        if (top > (h.some((_, k) => land[k] && c[k] === 8) ? SMAX : HMAX)) { rec.skip.tall++; continue; }
        let D = 0;
        for (let d = 0.5; d <= DMAX + 1e-9; d += 0.5) if (H(mx + nx * d, mz + nz * d) >= top - 0.08) { D = d; break; }
        if (!D) { rec.skip.deep++; continue; }
        const px = mx + nx * D / 2, pz = mz + nz * D / 2, bk = [[mx + nx * D + ux * l / 2, mz + nz * D + uz * l / 2], [mx + nx * D - ux * l / 2, mz + nz * D - uz * l / 2]];
        if ([[px, pz], ...bk].some(([x, z]) => inB(x, z))) { rec.skip.bldg++; continue; }
        if ([[px, pz], ...bk].some(([x, z]) => rd(x, z, 0.5, 9))) { rec.skip.road++; continue; }
        const cc = cover(px, pz);
        if (cc === 9) { rec.skip.sand++; continue; }
        // Sand with no pavement in the 40 m behind it is a natural shore (Hyeopjae, Geumneung): no concrete there
        if (!h.some((_, k) => land[k] && paved(c[k])) && ![10, 20, 30, 40].some(d => paved(cover(mx + nx * d, mz + nz * d)))) { rec.skip.sand++; continue; }
        if (blocksWall(near, mx, mz)) { rec.skip.prom++; continue; }
        if (piers?.covers(mx, mz, PIER)) { rec.skip.pier++; continue; }
        if (quays.some(([qa, qb, qc, qd, r = 120]) => segD(mx, mz, qa, qb, qc, qd) < r)) { rec.skip.port++; continue; }
        // 로컬 x = 선분(u), 로컬 z = 법선(n): yaw = atan2(nx, nz)일 때 로컬 z → (sin yaw, cos yaw) = n, 로컬 x → (cos yaw, −sin yaw) = (nz, −nx) = ±u
        const yaw = Matan2(nx, nz), y0 = -1.5, y1 = top + 0.06;
        out.push({ x: px, y: (y0 + y1) / 2, z: pz, yaw, s: [l + 0.3, y1 - y0, D + 0.1], col: STONE });
        rec.walls++; rec.segs.push({ ax, az, bx, bz, nx, nz, D, top });
        // 난간
        const fx = nx * 0.25, fz = nz * 0.25;
        for (let t = 0; t <= l + 1e-6; t += 2.5) { out.push({ x: ax + ux * t + fx, y: y1 + 0.525, z: az + uz * t + fz, yaw, s: [0.07, 1.05, 0.07], col: RAILC }); rec.posts++; }
        for (const ry of [0.5, 1.0]) out.push({ x: mx + fx, y: y1 + ry, z: mz + fz, yaw, s: [l, 0.05, 0.05], col: RAILC });
        // 가로등
        if (hash(Mfloor(mx / GRID), Mfloor(mz / GRID)) < LAMP_P) {
          const dl = Mmin(D - 0.6, 3);
          if (dl >= 0.8) {
            const lx = mx + nx * dl, lz = mz + nz * dl;
            if (!inB(lx, lz) && !rd(lx, lz, 0.3, 9)) {
              out.push({ x: lx, y: y1 + 2.5, z: lz, yaw, s: [0.14, 5, 0.14], col: POLE });
              out.push({ x: lx - nx * 0.5, y: y1 + 4.95, z: lz - nz * 0.5, yaw, s: [0.08, 0.08, 1], col: POLE });
              out.push({ x: lx - nx * 1, y: y1 + 4.85, z: lz - nz * 1, yaw, s: [0.28, 0.16, 0.42], col: HEAD, lh: 1 });
              rec.lamps++;
            }
          }
        }
      }
    }
    return out;
  }
  const MAX = 12000;
  const create = (o, { avoid = [], lines, quays = null } = {}) => {
    const shore = indexShore([...avoid, ...SLIPS], lines);
    const { scene } = o, Hh = o.heightAt;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    let Qs = quays, inner = null, dead = false;
    if (!Qs) Promise.all([
      fetch(new URL('./ports.json', import.meta.url).href).then(r => (r.ok ? r.json() : null)).then(j => (j?.quays || []).map(q => q.p.slice(0, 4))).catch(() => []),
      import('../harbours/ports.js').then(m => Object.values(m.PORTS).map(({ at: [x, z], ship }) => [x, z, x, z, ship ? 125 : 34])).catch(() => []),
    ]).then(l => { Qs = l.flat(); });
    let heads = null, hm = null, hg = null, pools = null, pg = null, src = null, lit = [], dirty = false;
    const build = () => {
      inner = createStreetProps({
        ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), compact: true, maxCount: MAX, radius: [450, 280], move: 60, target: 'coll', col: true,
        compute: function* (ctx) { if (!isKr(o, ctx) || !o.coverAt) return []; while (!Qs) yield 'wait'; yield* waitForShore(ctx); return yield* placeSteps({ ...ctx, cover: o.coverAt, shore, quays: Qs, piers: shoreRound((ctx.tx + .5) * TILE, (ctx.tz + .5) * TILE, TILE * .75) }); },
        // 가로등 머리(lh)는 상자 메시에선 0 크기(밤 층이 그림)
        write: (it, i, m) => { m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), it.lh ? S.set(1e-4, 1e-4, 1e-4) : S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); },
        onRebuild: placed => { lit = placed.filter(it => it.lh); dirty = true; },
      });
      inner.mesh.name = 'sea-walls';
    };
    if (o.coverAt) build();
    const poolAt = it => { const g = Hh(it.x, it.z); for (const k of [1, 0.75, 0.5]) if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([u, v]) => Math.abs(Hh(it.x + u * PX * k, it.z + v * PZ * k) - g) <= 0.35)) return { y: g + LIFT, k }; return null; };
    const night = () => {
      if (!src) src = scene.getObjectByName?.('streetlight-pools') || null;
      const gl = src?.material?.uniforms?.uGlow?.value || 0;
      if (!heads && lit.length && gl > 0.01) {
        hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...HEAD), emissive: new THREE.Color(...LED), emissiveIntensity: 0 }); hg = new THREE.BoxGeometry(1, 1, 1);
        heads = new THREE.InstancedMesh(hg, hm, LMAX); heads.name = 'sea-wall-lamp-heads'; heads.count = 0; heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(heads);
        if (src?.material) { pg = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2); pg.deleteAttribute('uv'); pg.deleteAttribute('normal'); pools = new THREE.InstancedMesh(pg, src.material, LMAX); pools.name = 'sea-wall-light-pools'; pools.count = 0; pools.renderOrder = src.renderOrder; pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pools); }
        dirty = true;
      }
      if (!heads) return;
      if (dirty) {
        heads.count = 0; if (pools) pools.count = 0;
        for (const it of lit) {
          if (heads.count >= LMAX) break;
          heads.setMatrixAt(heads.count++, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          const p = pools && Hh && poolAt(it);
          if (p) pools.setMatrixAt(pools.count++, M4.compose(V.set(it.x, p.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(PX * p.k, 1, PZ * p.k)));
        }
        heads.instanceMatrix.needsUpdate = true; if (heads.count) heads.computeBoundingSphere();
        if (pools) { pools.instanceMatrix.needsUpdate = true; if (pools.count) pools.computeBoundingSphere(); }
        dirty = false;
      }
      hm.emissiveIntensity = GLOW * gl;
      heads.visible = heads.count > 0 && gl > 0.01;
      if (pools) pools.visible = pools.count > 0 && gl > 0.01;
    };
    return {
      get items() { return inner?.items || []; }, get busy() { return !!inner?.busy; }, get mesh() { return inner?.mesh; }, get heads() { return heads; }, get pools() { return pools; },
      update(t, p) { if (dead) return; inner?.update(t, p); night(); },
      dispose() { dead = true; inner?.dispose(); if (heads) { scene.remove(heads); heads.dispose(); hg.dispose(); hm.dispose(); } if (pools) { scene.remove(pools); pools.dispose(); pg.dispose(); } heads = pools = null; },
    };
  };
  return { placeSteps, place: o => run(placeSteps(o)), create };
}
