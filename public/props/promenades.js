// 지방 강변,해변 산책로 소품: 물 쪽 난간, 물을 보는 의자, 땅 쪽 가로등. 절차적 추정(실측 아님: 산책로 선은 추정, 소품 위치,간격 데이터 없음)
// 선: public/props/promenades.json(scripts/bake-regional-promenades.mjs)
//   해변(해운대,광안리): WorldCover 모래 칸 육지 끝 + 3m, 물 쪽 water(+1 = 진행 방향 왼쪽)
//   바닷가 산책로(해운대 동백섬,마린시티,미포, 광안리 민락,남천, 여수 종포,돌산): public/props/seafronts.json(scripts/bake-seafronts.mjs, 해안선 30 m 안 OSM 보행 길, 마린시티는 해안선 + 3.4 m), 해변 선 뒤에
//   강변(태화강,금호강,갑천): bldg-b public/traffic-ext/bike-paths.json 둑 자전거길 그대로(복사 안 함), 물 쪽은 promenades.json rivers[].water
// 소품(선의 호 길이 s로 정함, 청크와 무관하게 같은 자리):
//   난간: 물 쪽 d = +2.6m에 기둥(0.06 × 1.1m) 2.5m마다, 이웃 기둥 사이 가로대 2(높이 0.5, 1.0m). 60m마다 4m 틈(물가 내려가는 곳)
//   의자: s = 22.5 + 45k, 물 쪽 d = +1.6m, 물을 봄(앉는 판 1.6 × 0.45m 높이 0.45, 등판은 땅 쪽, 다리 2)
//   가로등: s = 30k, 땅 쪽 d = −2.2m, 기둥 0.14 × 4.6m, 산책로 쪽 팔 1m, 등 머리(밝은 색)
//   생략: 소품의 어느 부분 자리라도 건물 안, 차도(등급 ≤ 5) 0.3m 안. 가로대는 양끝 기둥과 가운데가 다 될 때만
//     강 선은 선 위 점이나 소품 자리가 지형 물 칸(o.coverAt 3)이면 생략(추정 둑길 선이 물속을 지나는 곳)
// 메시 1개(DC +1): 단위 상자(Lambert + instanceColor), 이름 promenades. 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 밤(gpu-a shots-1212-c 3: 해운대 밤 가로등 빛이 거의 안 보임): 가로등 머리 발광 메시 promenade-lamp-heads와 빛 웅덩이 promenade-light-pools(밤에만, DC +2)
//   길 가로등과 같은 밤 모습: 웅덩이는 길 가로등 웅덩이 메시(streetlight-pools)의 재질을 그대로 같이 씀(같은 셰이더, 같은 uGlow 해질녘 0.6,밤 1 곡선),
//   머리 발광 = 길 가로등 등 부분 발광과 같은 세기(TM led × 9 × uGlow). 웅덩이 크기는 보행 가로등이라 길 등(7.5 × 10m)보다 작게 산책로 방향 8m × 가로 6m,
//   등 머리 아래 중심, 둘레 8점 땅 높이가 가운데와 0.35m 넘게 다르면 줄여 보고(0.8, 0.6, 0.45배) 안 되면 생략
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o); 자료 둘은 이 모듈 URL 기준으로 받음(받기 전엔 빈 층)
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, mergeParts } = L;
  const { hypot: Mhypot, atan2: Matan2, floor: Mfloor, min: Mmin, max: Mmax } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const RAIL = lin([0.32, 0.36, 0.34]), WOOD = lin([0.56, 0.4, 0.25]), IRON = lin([0.2, 0.21, 0.22]), POLE = lin([0.45, 0.47, 0.5]), HEAD = lin([0.96, 0.93, 0.82]);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const POST = 2.5, GAPE = 60, GAPW = 4, BENCH = 45, LAMP = 30, DR = 2.6, DB = 1.6, DL = -2.2, C0 = 500;
  // 선 목록 [{ id, kind, P: [[x, z]...], water }]
  const linesOf = (prom, bike, sea) => {
    const out = [], pairs = p => { const o = []; for (let i = 0; i + 1 < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
    for (const b of prom?.beaches || []) b.paths.forEach((p, i) => out.push({ id: b.id, kind: 'beach', P: pairs(p), water: b.water[i] }));
    for (const f of sea?.fronts || []) f.paths.forEach((p, i) => out.push({ id: f.id, kind: 'sea', P: pairs(p), water: f.water[i] }));
    for (const r of bike?.rivers || []) { const w = prom?.rivers?.find(q => q.id === r.id)?.water; r.paths.forEach((p, i) => w && w[i] && out.push({ id: r.id, kind: 'river', P: pairs(p), water: w[i] })); }
    return out;
  };
  // 선을 따라 호 길이 s의 점,접선 (s는 0부터)
  const walker = P => {
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Mhypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    let j = 1;
    return { len: cum[cum.length - 1], at: s => { if (s < cum[j - 1]) j = 1; while (j < P.length - 1 && cum[j] < s) j++; const a = P[j - 1], b = P[j], l = cum[j] - cum[j - 1] || 1, t = (s - cum[j - 1]) / l, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, tx, tz]; } };
  };
  // 표본(청크별): { k: 'post'|'bench'|'lamp', line, s, x, z, tx, tz, nx, nz(물 쪽 법선) }
  // 전국 산책로 표본을 처음에 한꺼번에 만들면 서울에서도 힙 2.5 MB를 잡아, 청크를 처음 물을 때 그 청크 것만 만든다.
  // 선마다 예전과 같은 걸음(새 walker, 기둥, 의자, 가로등 순)으로 훑고 그 청크 열쇠만 남기므로 결과가 같다. 최근 청크 48개만 든다
  const samplesOf = lines => {
    const M = Math.abs(DR) + Math.abs(DB) + Math.abs(DL) + 1;
    const bb = lines.map(ln => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const [x, z] of ln.P) { x0 = Mmin(x0, x); x1 = Mmax(x1, x); z0 = Mmin(z0, z); z1 = Mmax(z1, z); } return [x0 - M, z0 - M, x1 + M, z1 + M]; });
    // 선 하나를 예전 순서대로 훑으며 표본마다 put(o)
    const scan = (ln, li, put) => {
      const w = walker(ln.P);
      // lx, lz = 선 위 점(물 검사), river = 강 선
      const at = (s, d, k) => { const [x, z, tx, tz] = w.at(s), nx = -tz * ln.water, nz = tx * ln.water; put({ k, line: li, s, x: x + nx * d, z: z + nz * d, tx, tz, nx, nz, lx: x, lz: z, river: ln.kind === 'river' }); };
      for (let s = 0; s <= w.len + 1e-6; s += POST) if (s % GAPE >= GAPW) at(s, DR, 'post');
      for (let s = BENCH / 2; s <= w.len; s += BENCH) at(s, DB, 'bench');
      for (let s = 0; s <= w.len; s += LAMP) at(s, DL, 'lamp');
    };
    const ck = o => Mfloor(o.x / C0) + ',' + Mfloor(o.z / C0), pk = o => o.line + ':' + o.s.toFixed(2);
    const cache = new Map();
    // 청크 하나: [표본 목록 또는 null, 기둥 열쇠 → 표본]
    const chunk = key => {
      let c = cache.get(key);
      if (c) { cache.delete(key); cache.set(key, c); return c; }
      const [tx, tz] = key.split(',').map(Number), x0 = tx * C0, z0 = tz * C0, L = [], PI = new Map();
      lines.forEach((ln, li) => { const b = bb[li]; if (b[2] < x0 || b[0] > x0 + C0 || b[3] < z0 || b[1] > z0 + C0) return; scan(ln, li, o => { if (ck(o) !== key) return; L.push(o); if (o.k === 'post') PI.set(pk(o), o); }); });
      cache.set(key, c = [L.length ? L : null, PI]);
      if (cache.size > 48) cache.delete(cache.keys().next().value);
      return c;
    };
    // 전부(시험용): 예전처럼 청크별 Map과 B.posts
    const all = () => { const B = new Map(), PI = new Map(); lines.forEach((ln, li) => scan(ln, li, o => { const k = ck(o); (B.get(k) || B.set(k, []).get(k)).push(o); if (o.k === 'post') PI.set(pk(o), o); })); B.posts = PI; return B; };
    // 기둥 찾기 (이웃 청크 기둥과 가로대를 잇는 데): 대략 자리로 청크를 정하고, 경계에 걸리면 둘레 청크도 본다
    const posts = {
      get(k) {
        const i = k.indexOf(':'), li = +k.slice(0, i), s = +k.slice(i + 1), ln = lines[li]; if (!ln) return undefined;
        const w = walker(ln.P); if (s > w.len + 1e-6) return undefined;
        const [x, z, tx, tz] = w.at(s), px = x - tz * ln.water * DR, pz = z + tx * ln.water * DR, cx = Mfloor(px / C0), cz = Mfloor(pz / C0);
        const o = chunk(cx + ',' + cz)[1].get(k); if (o) return o;
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (dx || dz) { const q = chunk((cx + dx) + ',' + (cz + dz))[1].get(k); if (q) return q; }
        return undefined;
      },
      values: () => all().posts.values(),
    };
    return { all, posts, get: key => chunk(key)[0] || undefined, values: () => all().values() };
  };
  // 반환 [{ x, y(가운데), z, yaw, s, col }], 기록 placeSteps.last = { posts, rails, benches, lamps, lines(이 청크에 소품 있는 선 id) }
  function* placeSteps({ tx, tz, bAt, rd, H, samples, cover }) {
    const out = [], S = samples.get(tx + ',' + tz) || [], stat = { posts: 0, rails: 0, benches: 0, lamps: 0, lines: new Set() };
    const ok = (x, z) => !rd(x, z, 0.3, 5) && !bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const box = (x, y, z, yaw, s, col, lh) => out.push(lh ? { x, y, z, yaw, s, col, lh } : { x, y, z, yaw, s, col });
    // 강 선 표본: 선 위 점이나 소품 자리가 지형 물 칸(cover 3)이면 생략(shots-1212-z 2: 태화강 중류 둑길 추정선이 215 m 물속, 난간,가로등,의자가 강 가운데 섰음). 해변 선은 그대로(방파제 난간)
    const wet = p => !!cover && p.river && (cover(p.lx, p.lz) === 3 || cover(p.x, p.z) === 3);
    let n = 0;
    for (const p of S) {
      if (++n % 256 === 0) yield;
      // 소품 부분 자리(의자 등판,다리, 가로등 팔,머리)도 모두 건물,차도 밖일 때만
      const parts = p.k === 'bench' ? [[0, 0], [-0.22, 0], [0, -0.65], [0, 0.65]] : p.k === 'lamp' ? [[0, 0], [0.5, 0], [0.95, 0]] : [[0, 0]];
      if (wet(p) || !parts.every(([d, t]) => { const x = p.x + p.nx * d + p.tx * t, z = p.z + p.nz * d + p.tz * t; return ok(x, z) && !(p.river && cover?.(x, z) === 3); })) continue;
      const g = H(p.x, p.z), yawT = Matan2(-p.tz, p.tx);
      stat.lines.add(p.line);
      if (p.k === 'post') { box(p.x, g + 0.55, p.z, yawT, [0.06, 1.1, 0.06], RAIL); stat.posts++; }
      else if (p.k === 'bench') {
        // 의자: 로컬 x = 접선, 등판은 땅 쪽(−n)
        box(p.x, g + 0.45, p.z, yawT, [1.6, 0.06, 0.45], WOOD);
        box(p.x - p.nx * 0.22, g + 0.75, p.z - p.nz * 0.22, yawT, [1.6, 0.4, 0.05], WOOD);
        for (const e of [-0.65, 0.65]) box(p.x + p.tx * e, g + 0.21, p.z + p.tz * e, yawT, [0.06, 0.42, 0.42], IRON);
        stat.benches++;
      } else {
        box(p.x, g + 2.3, p.z, yawT, [0.14, 4.6, 0.14], POLE);
        // 팔은 산책로 쪽(+n)으로 1m
        box(p.x + p.nx * 0.5, g + 4.55, p.z + p.nz * 0.5, yawT + Math.PI / 2, [0.08, 0.08, 1.0], POLE);
        box(p.x + p.nx * 0.95, g + 4.45, p.z + p.nz * 0.95, yawT, [0.4, 0.14, 0.26], HEAD, 1);
        stat.lamps++;
      }
    }
    // 가로대: 이 청크 기둥에서 같은 선 다음 기둥(s + 2.5m, 이웃 청크여도)까지, 두 기둥이 다 서 있을 때(가로대는 앞 기둥 청크 몫)
    for (const a of S) {
      if (a.k !== 'post') continue;
      const b = samples.posts.get(a.line + ':' + (a.s + POST).toFixed(2));
      if (!b || wet(a) || wet(b) || (a.river && cover?.((a.x + b.x) / 2, (a.z + b.z) / 2) === 3) || !ok(a.x, a.z) || !ok(b.x, b.z) || !ok((a.x + b.x) / 2, (a.z + b.z) / 2)) continue;
      const l = Mhypot(b.x - a.x, b.z - a.z), yaw = Matan2(-(b.z - a.z), b.x - a.x), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, gm = (H(a.x, a.z) + H(b.x, b.z)) / 2;
      for (const y of [0.5, 1.0]) box(mx, gm + y, mz, yaw, [l, 0.05, 0.04], RAIL);
      stat.rails++;
    }
    placeSteps.last = { ...stat, lines: [...stat.lines] };
    return out;
  }
  const MAX = 9000, LMAX = 600, LED = [1, 0.82, 0.64], GLOW = 9, PX = 8, PZ = 6, LIFT = 0.29;
  const RING = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
  // 웅덩이 행렬 자리 { x, y, z, yaw, k } 또는 null: 둘레 땅이 평평할 때까지 줄여 봄
  const poolAt = (H, it) => {
    const g = H(it.x, it.z), c = Math.cos(it.yaw), s = Math.sin(it.yaw);
    for (const k of [1, 0.8, 0.6, 0.45]) {
      if (RING.every(([u, v]) => { const lx = u * PX * k, lz = v * PZ * k; return Math.abs(H(it.x + lx * c + lz * s, it.z - lx * s + lz * c) - g) <= 0.35; })) return { x: it.x, y: g + LIFT, z: it.z, yaw: it.yaw, k };
    }
    return null;
  };
  // 밤 층: 머리 발광 + 빛 웅덩이(웅덩이 재질은 길 가로등 것을 찾으면 같이 씀)
  const nightLayer = o => {
    const { scene } = o, H = o.heightAt;
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
    const hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...HEAD), emissive: new THREE.Color(...LED), emissiveIntensity: 0 });
    const hg = new THREE.BoxGeometry(0.42, 0.16, 0.28);
    const heads = new THREE.InstancedMesh(hg, hm, LMAX);
    heads.name = 'promenade-lamp-heads'; heads.count = 0; heads.visible = false; heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(heads);
    const pg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    pg.deleteAttribute('uv'); pg.deleteAttribute('normal');
    let pools = null, src = null, lit = [], dirty = false;
    const glow = () => src?.material?.uniforms?.uGlow?.value || 0;
    const fill = () => {
      heads.count = 0;
      for (const it of lit) { if (heads.count >= LMAX) break; heads.setMatrixAt(heads.count++, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(1, 1, 1))); }
      heads.instanceMatrix.needsUpdate = true; heads.computeBoundingSphere();
      if (pools) {
        pools.count = 0;
        for (const it of lit) { const p = pools.count < LMAX && H && poolAt(H, it); if (p) pools.setMatrixAt(pools.count++, M4.compose(V.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.yaw), S.set(PX * p.k, 1, PZ * p.k))); }
        pools.instanceMatrix.needsUpdate = true; pools.computeBoundingSphere();
      }
      dirty = false;
    };
    return {
      heads, get pools() { return pools; },
      set(placed) { lit = placed.filter(it => it.lh); dirty = true; },
      update() {
        if (!src) {
          src = scene.getObjectByName?.('streetlight-pools') || null;
          if (src?.material) { pools = new THREE.InstancedMesh(pg, src.material, LMAX); pools.name = 'promenade-light-pools'; pools.count = 0; pools.visible = false; pools.renderOrder = src.renderOrder; pools.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pools); dirty = true; }
        }
        const gl = glow();
        if (dirty && gl > 0.01) fill();
        hm.emissiveIntensity = GLOW * gl;
        heads.visible = heads.count > 0 && gl > 0.01;
        if (pools) pools.visible = pools.count > 0 && gl > 0.01;
      },
      dispose() { scene.remove(heads); hg.dispose(); hm.dispose(); if (pools) { scene.remove(pools); pools.dispose?.(); } pg.dispose(); },
    };
  };
  const create = (o, data) => {
    let inner = null, dead = false, loading = !data;
    const night = nightLayer(o);
    const build = (prom, bike, sea) => {
      if (dead || inner) return;
      const lines = linesOf(prom, bike, sea), samples = samplesOf(lines);
      inner = createStreetProps({
        ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX, radius: [450, 280], move: 60, target: 'coll', col: true,
        compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps({ ...ctx, samples, cover: o.coverAt }) : []; },
        onRebuild: placed => night.set(placed),
      });
      inner.mesh.name = 'promenades';
      inner.lines = lines;
    };
    if (data) build(data.prom, data.bike, data.sea);
    else {
      const u = f => new URL(f, import.meta.url).href, get = f => fetch(u(f)).then(r => (r.ok ? r.json() : null));
      Promise.all([get('./promenades.json'), get('../traffic-ext/bike-paths.json'), get('./seafronts.json').catch(() => null)]).then(([p, b, f]) => p && b && build(p, b, f)).catch(() => {}).finally(() => { loading = false; });
    }
    return {
      get items() { return inner?.items || []; }, get busy() { return loading || !!inner?.busy; }, get mesh() { return inner?.mesh; }, get lines() { return inner?.lines || []; },
      get night() { return night; },
      update(t, p) { inner?.update(t, p); night.update(); }, dispose() { dead = true; inner?.dispose(); night.dispose(); },
    };
  };
  return { linesOf, samplesOf, placeSteps, place: o => run(placeSteps(o)), create };
}
