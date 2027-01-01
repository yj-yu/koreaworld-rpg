// 지방 판상 아파트 단지 밤 모습: 계단실 창 세로 불빛 줄, 단지 입구 문주 등(기둥 위 등 + 가로보 밑 등), 경비실 유리 불빛, 주차 줄 끝 가로등과 빛 웅덩이
//   절차적 추정(실측 아님: 계단실 불 켜짐, 등 자리,모양 데이터 없음). 지방 청크(manifest에 없는 청크)만, 서울 청크는 빈 배치
// 자리는 public/props/apt-blocks.js(계단실 기록 placeSteps.last.cores)와 public/props/apt-grounds.js(기록 stalls, booths, gates와 배치 상자)를 같은 청크 문맥으로 다시 불러 씀
//   (두 모듈 배치,출력은 그대로)
// 계단실: 반층 창마다 불빛 상자(창 0.9 × 1.0 앞에 0.92 × 1.02, 벽 바깥 0.63m 가운데), 켜짐 = hash(창 자리, 층) < 0.85(센서 등이라 몇 곳은 꺼짐),
//   출입문 차양 밑 등(0.4 × 0.05 × 0.4)
// 문주: 기둥 위 등(받침 0.5 × 0.1, 등 0.36 × 0.45 × 0.36, 갓 0.46 × 0.08), 가로보 밑 등 둘(±span / 4, 0.35 × 0.05 × 0.35), 진입로 가운데 빛 웅덩이
// 경비실: 진입로 쪽 유리 띠(1.9 × 0.8) 앞 불빛 상자
// 문주 없는 단지(apt-grounds 문주는 경비실 있는 단지만): 단지 상자 25 m 안 진입로(등급 4~6, 폭 ≤ 10 m) 4 m 점 중 큰길(등급 ≤ 3) 중심선에서 반폭 + 6 ~ 60 m이고
//   가장 가까운 점에 진입로 양옆(반폭 + 0.9 m) 벽돌 등 기둥 둘(0.6 × 2.4 m, 받침, 등 0.32 × 0.4 m, 갓) + 진입로 빛 웅덩이. 기둥 다섯 점이 건물,길(0.3 m),apt-grounds 상자 밖,
//   다른 등 8 m 밖일 때만, 단지마다 하나. 진입로가 타일에 없으면 큰길 쪽 어귀(큰길 반폭 + 3 m, 폭 6 m, 안쪽 8 m가 비었을 때)
// 주차 가로등: 같은 동,같은 쪽 칸 4개 이상 이어진 줄 끝(마지막 칸 가운데에서 줄 방향 2.25m, 칸 깊이 가운데), 9칸 이상이면 양끝, 기둥 0.12 × 6m + 줄 쪽 팔 1m + 등 머리,
//   발밑 둘레 0.4m가 건물 밖, 길(등급 ≤ 6) 0.5m 밖, apt-grounds 상자 바닥(+0.3m) 밖일 때만. 빛 웅덩이 7 × 7m(땅 높이 차 0.35m 넘으면 0.8, 0.6배, 안 되면 생략)
// 메시: 낮 상자 apt-night(등 기둥,받침,갓: Lambert + instanceColor, DC +1), 밤 불빛 apt-night-glow(밤에만, 따뜻한 흰빛 = 밤 창 불빛 색(1, 0.78, 0.45) × uGlow, DC +1),
//   빛 웅덩이 apt-night-pools(길 가로등 웅덩이 메시 streetlight-pools 재질을 같이 씀, 같은 uGlow 해질녘 0.6,밤 1 곡선, DC +1). 충돌체 없음
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
import { make as makeBlocks } from './apt-blocks.js';
import { make as makeGrounds } from './apt-grounds.js';
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, run } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, sin: Msin, cos: Mcos, abs: Mabs } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const AB = makeBlocks(L), AG = makeGrounds(L);
  const POLE = lin([0.3, 0.31, 0.33]), HEAD = lin([0.9, 0.88, 0.82]), BASE = lin([0.2, 0.2, 0.22]), BRICK = lin([0.55, 0.33, 0.25]);
  // 밤 창 불빛 색(public/data/streamer-shaders.json 창 불빛 vec3(1., .78, .42) 무리)
  const WARM = [1, 0.78, 0.45], GLOW = 1.2, LIT = 0.85;
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const h3 = (x, z, k) => { let h = (Math.imul(Math.round(x * 4) | 0, 73856093) ^ Math.imul(Math.round(z * 4) | 0, 19349663) ^ Math.imul(k | 0, 83492791)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  // 반환 [{ x, y(가운데), z, yaw, s, col, n(밤에만 = 낮 메시에 안 그림), lh(밤 불빛 복사), pool([x, z, k]) }]
  //   기록 placeSteps.last = { cores, wins, lit, gates, booths, lamps, pools }
  function* placeSteps(ctx) {
    const { bAt, rd, H } = ctx, out = [], st = { cores: 0, wins: 0, lit: 0, gates: 0, booths: 0, lamps: 0, pools: 0, lampAt: [], entries: 0, entryAt: [] };
    const box = (x, y, z, yaw, s, col, f) => out.push({ x, y, z, yaw, s, col, ...f });
    // 계단실
    yield* AB.placeSteps(ctx);
    for (const c of AB.placeSteps.last.cores) {
      st.cores++;
      c.wins.forEach(([x, y, z], r) => {
        st.wins++;
        if (h3(x, z, r) >= LIT) return;
        box(x + c.ox * 0.02, y, z + c.oz * 0.02, c.yaw, [0.92, 1.02, 0.07], WARM, { n: 1, lh: 1 });
        st.lit++;
      });
      const [px, py, pz] = c.canopy;
      box(px - c.ox * 0.2, py - 0.03, pz - c.oz * 0.2, c.yaw, [0.4, 0.05, 0.4], WARM, { n: 1, lh: 1 });
    }
    // 단지 마당(경비실, 문주, 주차)
    const ag = yield* AG.placeSteps(ctx), rec = AG.placeSteps.last;
    for (const bo of rec.booths) {
      const yaw = Matan2(bo.nx, bo.nz), g = H(bo.x, bo.z);
      box(bo.x + bo.nx * 1.135, g + 1.55, bo.z + bo.nz * 1.135, yaw, [1.92, 0.82, 0.04], WARM, { n: 1, lh: 1 });
      st.booths++;
    }
    for (const q of rec.gates) {
      const off = q.bo.rw / 2 + 0.9, c = Mcos(q.yaw), sn = Msin(q.yaw);
      for (const sd of [1, -1]) {
        const x = q.x + q.bo.nx * off * sd, z = q.z + q.bo.nz * off * sd;
        box(x, q.g + 6.05, z, q.yaw, [0.5, 0.1, 0.5], BASE);
        box(x, q.g + 6.33, z, q.yaw, [0.36, 0.45, 0.36], HEAD, { lh: 1 });
        box(x, q.g + 6.6, z, q.yaw, [0.46, 0.08, 0.46], BASE);
        // 가로보 밑 등(로컬 x = 가로보 방향)
        const lx = sd * q.span / 4;
        box(q.x + c * lx, q.g + 5.27, q.z - sn * lx, q.yaw, [0.35, 0.05, 0.35], HEAD, { lh: 1 });
      }
      out.push({ pool: [q.x, q.z, 0.8], n: 1, x: q.x, y: q.g, z: q.z, yaw: q.yaw, s: [0, 0, 0], col: HEAD });
      st.gates++;
    }
    // 주차 줄: 같은 동,같은 쪽, 칸 사이 2.5m로 이어진 칸들
    const rows = [];
    for (const s of rec.stalls) { const r = rows.at(-1), p = r?.at(-1); if (p && p.b === s.b && p.side === s.side && Mabs(Mhypot(s.x - p.x, s.z - p.z) - 2.5) < 0.05) r.push(s); else rows.push([s]); }
    const agBox = ag.map(it => ({ x: it.x, z: it.z, c: Mcos(it.yaw), s: Msin(it.yaw), hx: it.s[0] / 2 + 0.3, hz: it.s[2] / 2 + 0.3 }));
    const inAG = (x, z) => agBox.some(b => { const dx = x - b.x, dz = z - b.z; return Mabs(dx * b.c - dz * b.s) <= b.hx && Mabs(dx * b.s + dz * b.c) <= b.hz; });
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const free = (x, z) => [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([a, b]) => !inB(x + a, z + b) && !rd(x + a, z + b, 0.5, 6) && !inAG(x + a, z + b));
    for (const r of rows) {
      if (r.length < 4) continue;
      for (const [e, p] of r.length >= 9 ? [[r.at(-1), r.at(-2)], [r[0], r[1]]] : [[r.at(-1), r.at(-2)]]) {
        const ux = (e.x - p.x) / 2.5, uz = (e.z - p.z) / 2.5, x = e.x + ux * 2.25, z = e.z + uz * 2.25;
        if (!free(x, z) || st.lampAt.some(([a, b]) => Mhypot(a - x, b - z) < 8)) continue;
        const g = H(x, z), yaw = Matan2(ux, uz);
        box(x, g + 3, z, yaw, [0.12, 6, 0.12], POLE);
        box(x - ux * 0.5, g + 5.95, z - uz * 0.5, yaw, [0.06, 0.06, 1.0], POLE);
        box(x - ux * 1.0, g + 5.88, z - uz * 1.0, yaw, [0.3, 0.14, 0.5], HEAD, { lh: 1 });
        out.push({ pool: [x - ux * 1.0, z - uz * 1.0, 1], n: 1, x, y: g, z, yaw, s: [0, 0, 0], col: HEAD });
        st.lamps++; st.lampAt.push([x, z]);
      }
    }
    // 문주 없는 단지 어귀 등 기둥(gpu-a shots-1213-f 3: 김해 시험 단지 18곳 중 문주 4곳뿐이라 입구 등이 안 보임)
    const roads = ctx.roads || [];
    const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
    for (const cx of rec.complexes) {
      if (rec.gates.some(q => q.bo.cx === cx)) continue;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const { b } of cx) { x0 = Mmin(x0, b.x0); z0 = Mmin(z0, b.z0); x1 = Mmax(x1, b.x1); z1 = Mmax(z1, b.z1); }
      const inBox = (x, z, m) => x >= x0 - m && x <= x1 + m && z >= z0 - m && z <= z1 + m;
      const main = roads.filter(r => r.c <= 3 && r.pts?.length > 1 && r.pts.some(([x, z]) => inBox(x, z, 120)));
      if (!main.length) continue;
      const cand = [];
      // q.ex, ez = 어귀를 지나는 방향(진입로 방향), 기둥은 그 가로 ±off
      for (const r of roads) {
        if (r.c < 4 || r.c > 6 || r.w > 10 || !(r.pts?.length > 1)) continue;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Mhypot(bx - ax, bz - az); if (l < 1) continue;
          const ex = (bx - ax) / l, ez = (bz - az) / l;
          for (let t = 0; t <= l; t += 4) {
            const x = ax + ex * t, z = az + ez * t; if (!inBox(x, z, 25)) continue;
            let dm = Infinity, hw = 0;
            for (const m of main) for (let j = 1; j < m.pts.length; j++) { const d = segD(x, z, ...m.pts[j - 1], ...m.pts[j]); if (d < dm) { dm = d; hw = m.w / 2; } }
            if (dm < hw + 6 || dm > 60) continue;
            cand.push({ x, z, ex, ez, off: r.w / 2 + 0.9, dm });
          }
        }
      }
      cand.sort((a, b) => a.dm - b.dm || a.x - b.x || a.z - b.z);
      // 진입로가 타일에 없으면(단지가 큰길에 바로 붙음): 큰길(단지 상자 30 m 안) 4 m 점에서 단지 쪽으로 반폭 + 3 m인 어귀(폭 6 m, 큰길과 나란한 기둥 둘),
      //   어귀에서 안쪽 8 m(2 m마다)가 건물,apt-grounds 상자 밖이고 단지 가운데에 더 가까워질 때, 단지 가운데에 가까운 순
      const ccx = (x0 + x1) / 2, ccz = (z0 + z1) / 2, alt = [];
      for (const m of main) for (let i = 1; i < m.pts.length; i++) {
        const [ax, az] = m.pts[i - 1], [bx, bz] = m.pts[i], l = Mhypot(bx - ax, bz - az); if (l < 1) continue;
        const ex = (bx - ax) / l, ez = (bz - az) / l;
        for (let t = 0; t <= l; t += 4) {
          const px = ax + ex * t, pz = az + ez * t; if (!inBox(px, pz, 30)) continue;
          let nx = -ez, nz = ex; if ((ccx - px) * nx + (ccz - pz) * nz < 0) { nx = -nx; nz = -nz; }
          const d = m.w / 2 + 3, x = px + nx * d, z = pz + nz * d;
          if (Mhypot(x - ccx, z - ccz) >= Mhypot(px - ccx, pz - ccz)) continue;
          let open = true; for (let k = 0; k <= 8 && open; k += 2) { const qx = x + nx * k, qz = z + nz * k; open = !inB(qx, qz) && !inAG(qx, qz) && (k === 0 || !rd(qx, qz, 0.3, 3)); }
          if (open) alt.push({ x, z, ex: nx, ez: nz, off: 3, dm: Mhypot(x - ccx, z - ccz) });
        }
      }
      alt.sort((a, b) => a.dm - b.dm || a.x - b.x || a.z - b.z);
      for (const q of [...cand, ...alt]) {
        const off = q.off, P = [1, -1].map(sd => [q.x - q.ez * off * sd, q.z + q.ex * off * sd]);
        if (!P.every(([x, z]) => [[0, 0], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]].every(([a, b]) => !inB(x + a, z + b) && !rd(x + a, z + b, 0.3, 6) && !inAG(x + a, z + b)))) continue;
        if ([...st.lampAt, ...st.entryAt].some(([a, b]) => Mhypot(a - q.x, b - q.z) < 8)) continue;
        const yaw = Matan2(q.ex, q.ez);
        for (const [x, z] of P) {
          const g = H(x, z);
          box(x, g + 1.2 - 0.05, z, yaw, [0.6, 2.4 + 0.1, 0.6], BRICK);
          box(x, g + 2.45, z, yaw, [0.7, 0.1, 0.7], BASE);
          box(x, g + 2.7, z, yaw, [0.32, 0.4, 0.32], HEAD, { lh: 1 });
          box(x, g + 2.94, z, yaw, [0.42, 0.08, 0.42], BASE);
        }
        out.push({ pool: [q.x, q.z, 0.8], n: 1, x: q.x, y: H(q.x, q.z), z: q.z, yaw, s: [0, 0, 0], col: HEAD });
        st.entries++; st.entryAt.push([q.x, q.z]);
        break;
      }
    }
    placeSteps.last = st;
    return out;
  }
  // 빛 웅덩이: 둘레 8점(반경 3.5 k) 땅 높이가 가운데와 0.35m 안이면 그 k, 아니면 0.8, 0.6배, 안 되면 null
  const poolAt = (H, [x, z, k0]) => {
    const y = H(x, z);
    for (const k of [k0, k0 * 0.8, k0 * 0.6]) {
      let ok = true;
      for (let i = 0; i < 8 && ok; i++) { const a = i * Math.PI / 4; ok = Mabs(H(x + Mcos(a) * 3.5 * k, z + Msin(a) * 3.5 * k) - y) <= 0.35; }
      if (ok) return { x, y: y + 0.08, z, k };
    }
    return null;
  };
  const GMAX = 6000, PMAX = 400;
  const create = o => {
    const { scene } = o, H = o.heightAt;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const gm = new THREE.MeshLambertMaterial({ color: new THREE.Color(0.05, 0.05, 0.05), emissive: new THREE.Color(...WARM), emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    const gg = new THREE.BoxGeometry(1, 1, 1);
    const glow = new THREE.InstancedMesh(gg, gm, GMAX);
    glow.name = 'apt-night-glow'; glow.count = 0; glow.visible = false; glow.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(glow);
    const pg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    pg.deleteAttribute('uv'); pg.deleteAttribute('normal');
    let pools = null, src = null, lit = [], pl = [], dirty = false;
    const fill = () => {
      glow.count = 0;
      for (const it of lit) { if (glow.count >= GMAX) break; glow.setMatrixAt(glow.count++, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(it.s[0] * 1.02, it.s[1] * 1.02, it.s[2] * 1.02))); }
      glow.instanceMatrix.needsUpdate = true; glow.computeBoundingSphere();
      if (pools) {
        pools.count = 0;
        for (const q of pl) { const p = pools.count < PMAX && H && poolAt(H, q); if (p) pools.setMatrixAt(pools.count++, M4.compose(V.set(p.x, p.y, p.z), Q.identity(), S.set(3.5 * p.k, 1, 3.5 * p.k))); }
        pools.instanceMatrix.needsUpdate = true; pools.computeBoundingSphere();
      }
      dirty = false;
    };
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 8000, radius: [420, 260], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps(ctx) : []; },
      // 밤에만 항목(n)은 낮 메시에 크기 0
      write: (it, i, m) => { Q.setFromAxisAngle(UP, it.yaw); m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, it.n ? S.set(0, 0, 0) : S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); },
      onRebuild: placed => { lit = placed.filter(it => it.lh); pl = placed.filter(it => it.pool).map(it => it.pool); dirty = true; },
      onDispose: () => { scene.remove(glow); gg.dispose(); gm.dispose(); if (pools) scene.remove(pools); pg.dispose(); },
    });
    api.mesh.name = 'apt-night';
    const up = api.update;
    api.glow = glow;
    Object.defineProperty(api, 'pools', { get: () => pools });
    api.update = (dt, p) => {
      up(dt, p);
      if (!src) {
        src = scene.getObjectByName?.('streetlight-pools') || null;
        if (src?.material) { pools = new THREE.InstancedMesh(pg, src.material, PMAX); pools.name = 'apt-night-pools'; pools.count = 0; pools.visible = false; pools.renderOrder = src.renderOrder; pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pools); dirty = true; }
      }
      const gl = src?.material?.uniforms?.uGlow?.value || 0;
      if (dirty && gl > 0.01) fill();
      gm.emissiveIntensity = GLOW * gl;
      glow.visible = glow.count > 0 && gl > 0.01;
      if (pools) pools.visible = pools.count > 0 && gl > 0.01;
    };
    return api;
  };
  return { placeSteps, place: o => run(placeSteps(o)), poolAt, create };
}
