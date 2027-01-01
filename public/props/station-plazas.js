// [BLDG-D] 지방 역 둘레 빈 땅 광장(gpu-a shots-1214-s 천안아산 ca0 ~ ca4: 고가 철로 둘레 넓은 맨 포장 판, 빈 판 위 붉은 벽돌 건물 한 채(ca3),
//   길 없는 잔디 벌판(ca4); 평택 pt0 180: 역 앞 광장이 잔디 마당, 포장,의자,가로등 없음). 절차적 추정(실측 아님: 광장 모양,포장,소품 자리 데이터 없음)
//   평택 기준점 = 역 건물(충돌 다각형, pt0 촬영점은 그 안) 남서쪽 면과 대각 큰길 사이 빈 삼각 마당 가운데(pt0에서 서 45 m, 남 60 m)
//   역 건물(대합실)은 bldg-a 몫(이 모듈은 땅 소품만). 이 두 역은 public/props-ext/ktx-stations.json(ktx-forecourts)에 없음
// 자리 = STATIONS 기준점(위도,경도), 세계 CELL m 칸(칸 가운데가 든 청크가 그 칸을 그림):
//   쓸 칸 = 기준점 R m 안, 덮개 USE(포장 반경 밖 잔디 길은 WALK_USE: 숲 1 더함), 역 건물 다각형,앞마당 띠(public/props-ext/station-halls.json, bldg-a: 다각형 안이나 앞 변 바깥 깊이[k] + 1 m 안) 밖(칸 가운데,네 귀), USE = 덮개 0(기본 도시 지면),2(잔디),6(석재 광장),11(농경지),12(맨땅),15(나무 그늘 잔디), 칸 가운데,네 귀,네 변 가운데(± 2 m)가 건물 밖, 길(다리 아님) ROAD_PAD m 밖
//   1. 포장(기준점 PAVE m 안 쓸 칸): 같은 줄(z) 이웃 칸을 STRIP칸까지 이은 판(두께 0.3, 윗면 = 네 귀 지반 최댓값 + 0.04), 줄 3개마다 짙은 띠
//   점 소품(2, 3, 4의 등): 자리와 FRONT m,FRONT / 2 m 고리(8방향)가 모두 건물 밖(건물 앞마당은 block-yards forecourts 몫)
//   2. 화분 나무(포장 칸 중 i, j가 PLANT로 나눠지는 칸, 둘레 8칸 모두 포장): 돌 테(2.4 × 0.5 m) + 흙 + 느티나무(streamer addTrees), 화분 남쪽 1.9 m 의자(1.6 m, 화분을 봄)
//   3. 가로등(포장 칸 중 i, j가 LAMP로 나눠지는 칸에서 (LAMP / 2) 칸 비낌): 기둥 5 m + 팔 + 등 머리(lh, 밤 발광 층)
//   4. 잔디 길(PAVE ~ R m 쓸 칸 중 i 또는 j가 WALK로 나눠지는 칸): 포장 판(밝은 색) + 그 칸 i, j가 모두 6으로 나눠지면 가로등
// 겹침: 점 소품 묶음(등, 화분 + 나무 + 의자)에 block-yards 메시 인스턴스(앞마당,마당 소품)가 1.5 m 안이면 그 묶음을 숨김(런타임, 그 메시가 바뀌면 다시 셈)
// 메시 2개(DC +2, 빈 동안 숨김): 0 단위 상자(Lambert + instanceColor), 1 등 머리(Lambert 발광 = GLOW × 길 가로등 streetlight-pools uGlow). 나무는 addTrees(가로수 풀).
//   충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 번들 밖 모듈(public/props, totalJS 밖): public/props/small-parks.js create가 역 기준점 NEAR_ON m 안에서 만들고 NEAR_OFF m 밖이면 해제
export const STATIONS = [
  { id: 'cheonan-asan', lat: 36.7940, lon: 127.1040, R: 220, PAVE: 140 },
  { id: 'pyeongtaek', lat: 36.99046, lon: 127.08449, R: 85, PAVE: 85 },
  // gpu-a shots-1214-t: 신경주(gj3 넓은 포장 마당에 전봇대뿐), 울산(us1,us3 빈 포장판에 전봇대, 가로등 1 ~ 2개; us4 나무 벌판 밤 0개). 기준점 = bldg-a 역 건물 가운데
  { id: 'singyeongju', lat: 35.79840, lon: 129.13895, R: 230, PAVE: 160 },
  { id: 'ulsan', lat: 35.55146, lon: 129.13835, R: 180, PAVE: 110 },
  // [BLDG-D 86] gpu-a shots-1214-u 익산 ik3,ik4: 역 동쪽 앞(역 건물 동쪽 면과 큰길 사이, ik3 쪽 시내) 빈 땅이 block-yards 노면 주차 칸.
  //   ex: 이 반경(m) 안은 block-yards 마당,칸을 놓지 않음(public/props/block-yards.js가 exOf에 더함, 이 줄에만 있음). 땅 위 선로 칸은 rails로 뺌
  //   서쪽(ik4)은 선로 여러 줄 역 구내와 OSM 주차장 덮개(실제 주차장) 사이 좁은 띠라 광장 없음(선로 사이 섬 포장이 됨)
  //   los: 기준점에서 칸 가운데까지 곧은 선이 역 건물,앞마당 띠(hallsMask)를 지나면 그 칸 없음(역 건물 너머 서쪽 선로 구내 섬 포장을 막음; 기준점이 역 건물 안인 줄엔 쓰지 않음)
  { id: 'iksan', lat: 35.94009, lon: 126.94683, R: 80, PAVE: 80, ex: 75, los: true },
];
// RAIL_C: 칸 가운데에서 땅 위 선로 마디까지 이보다 가까우면 칸 없음(3.4 m + 칸 반대각선 1.6 m)
export const RAIL_C = 5, RAIL_WAIT = 4000;
export const CELL = 4, STRIP = 6, PLANT = 4, LAMP = 6, WALK = 10, ROAD_PAD = 1.2, FRONT = 6, GLOW = 2.4, NEAR_ON = 2000, NEAR_OFF = 3000;
export const USE = [0, 2, 6, 11, 12, 15];
// 잔디 길(4)은 숲(1)도 지남(나무 벌판에 불 켜진 길)
export const WALK_USE = [...USE, 1];
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const PAVE1 = lin([0.6, 0.58, 0.55]), PAVE2 = lin([0.46, 0.44, 0.42]), WALKC = lin([0.66, 0.62, 0.56]), RIM = lin([0.52, 0.5, 0.47]), SOIL = lin([0.24, 0.18, 0.12]);
  const WOOD = lin([0.56, 0.4, 0.25]), IRON = lin([0.2, 0.21, 0.23]), POLE = lin([0.32, 0.34, 0.36]), LAMPC = lin([1, 0.95, 0.85]), LED = [1, 0.9, 0.7];
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const stationsOf = O => STATIONS.map(s => ({ ...s, x: (s.lon - O.lon) * O.kx, z: -(s.lat - O.lat) * O.kz }));
  // 역 건물,앞마당(bldg-a station-halls.json 줄 [이름, cx, cz, 다각형 [x, z, ...], 앞 변 fi, h, est, over, cov, 깊이[](3 m 띠마다), ...]): (x, z)가 다각형 안이거나
  //   앞 변(fi → fi + 1) 바깥 법선 쪽 깊이[k] + 1 m 안(k = 변 따라 3 m 띠)이면 참. 파일이 없거나 줄이 비면 늘 거짓
  const hallsMask = (rows = []) => {
    const H = [];
    for (const r of rows || []) {
      const P = r?.[3], fi = r?.[4], D = r?.[9];
      if (!Array.isArray(P) || P.length < 6) continue;
      const n = P.length >> 1, a = ((fi % n) + n) % n, b = (a + 1) % n, ax = P[a * 2], az = P[a * 2 + 1], bx = P[b * 2], bz = P[b * 2 + 1], len = Mhypot(bx - ax, bz - az) || 1;
      let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += P[i * 2]; cz += P[i * 2 + 1]; } cx /= n; cz /= n;
      const ux = (bx - ax) / len, uz = (bz - az) / len; let nx = -uz, nz = ux;
      if ((ax - cx) * nx + (az - cz) * nz < 0) { nx = -nx; nz = -nz; }
      const x0 = Math.min(...P.filter((_, i) => !(i & 1))) - 40, x1 = Math.max(...P.filter((_, i) => !(i & 1))) + 40, z0 = Math.min(...P.filter((_, i) => i & 1)) - 40, z1 = Math.max(...P.filter((_, i) => i & 1)) + 40;
      H.push({ P, ax, az, ux, uz, nx, nz, len, D: Array.isArray(D) ? D : [], x0, x1, z0, z1 });
    }
    return (x, z) => H.some(h => {
      if (x < h.x0 || x > h.x1 || z < h.z0 || z > h.z1) return false;
      if (pip(x, z, h.P)) return true;
      const t = (x - h.ax) * h.ux + (z - h.az) * h.uz, d = (x - h.ax) * h.nx + (z - h.az) * h.nz;
      if (t < 0 || t > h.len || d < -0.5) return false;
      const dep = h.D[Math.min(h.D.length - 1, Mfloor(t / 3))] ?? 0;
      return d <= dep + 1;
    });
  };
  // 반환 [{ x, y, z, yaw, s, col } 상자 | { ..., lh: 1 } 등 머리 | { x, y, z, tree: [0, 크기, yaw] } 나무], 기록 placeSteps.last = { cells, paved, strips, walks, planters, benches, lamps }
  // rails(x0, z0, x1, z1) = [[ax, az, bx, bz], ...] 땅 위 선로 마디(block-yards와 같은 꼴, 런타임 scene.userData.railNear.segs), 없으면 선로 검사 없음
  function placeSteps({ tx, tz, bAt, rd, H, cover, st, halls = [], rails = null }) {
    const out = [], rec = { cells: 0, paved: 0, strips: 0, walks: 0, planters: 0, benches: 0, lamps: 0 };
    const X0 = tx * 500, Z0 = tz * 500, I0 = Mfloor(X0 / CELL), J0 = Mfloor(Z0 / CELL), N = 500 / CELL;
    const S = st.filter(s => s.x + s.R > X0 && s.x - s.R < X0 + 500 && s.z + s.R > Z0 && s.z - s.R < Z0 + 500);
    if (!S.length) { placeSteps.last = rec; return out; }
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    const inHall = hallsMask(halls);
    const RS = rails ? (rails(X0 - CELL, Z0 - CELL, X0 + 500 + CELL, Z0 + 500 + CELL) || []) : [];
    const onRail = (x, z) => RS.some(([ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz) < RAIL_C; });
    // 점 소품(등,화분,의자) 자리: FRONT m 고리(8방향)와 그 반 고리가 모두 건물 밖(건물 앞 block-yards 앞마당 소품 몫을 비움)
    const RING = Array.from({ length: 8 }, (_, k) => [Math.cos(k * PI / 4), Math.sin(k * PI / 4)]);
    const open = (x, z) => !inB(x, z) && RING.every(([a, b]) => !inB(x + a * FRONT, z + b * FRONT) && !inB(x + a * FRONT / 2, z + b * FRONT / 2));
    // 칸 종류: 0 없음, 1 포장, 2 잔디 쪽(길 후보). 이웃 판정 때문에 청크 둘레 1칸 더 봄
    const kind = new Map();
    const kindAt = (i, j) => {
      const k = i + ',' + j;
      let v = kind.get(k);
      if (v !== undefined) return v;
      v = 0;
      const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL;
      for (const s of S) {
        const d = Mhypot(x - s.x, z - s.z);
        if (d > s.R) continue;
        const cv = cover ? cover(x, z) : 0;
        if (!(d <= s.PAVE ? USE : WALK_USE).includes(cv)) break;
        if (rd(x, z, ROAD_PAD, 9, 0, true)) break;
        if (RS.length && onRail(x, z)) break;
        if (s.los) { const n = Mfloor(d / 2); let hit = false; for (let q = 1; q < n && !hit; q++) hit = inHall(s.x + (x - s.x) * q / n, s.z + (z - s.z) * q / n); if (hit) break; }
        if ([[0, 0], [-2, -2], [2, -2], [-2, 2], [2, 2]].some(([a, b]) => inHall(x + a, z + b))) break;
        if ([[0, 0], [-2, -2], [2, -2], [-2, 2], [2, 2], [0, -2], [0, 2], [-2, 0], [2, 0]].some(([a, b]) => inB(x + a, z + b))) break;
        v = d <= s.PAVE ? 1 : 2;
        break;
      }
      kind.set(k, v);
      return v;
    };
    const top = (x, z, h = CELL / 2) => Mmax(H(x - h, z - h), H(x + h, z - h), H(x - h, z + h), H(x + h, z + h)) + 0.04;
    // g: 점 소품 묶음(등 하나, 화분 + 나무 + 의자 하나), 판은 없음
    let g = null;
    const box = (x, y, z, s, col, yaw = 0) => out.push(g ? { x, y, z, yaw, s, col, g } : { x, y, z, yaw, s, col });
    for (let j = J0; j < J0 + N; j++) {
      // 1. 포장 판: 같은 줄 이웃 칸을 STRIP칸까지
      let run = [];
      const flush = () => {
        if (!run.length) return;
        const i0 = run[0], n = run.length, x = (i0 + n / 2) * CELL, z = (j + 0.5) * CELL;
        let y = -Infinity;
        for (const i of run) y = Mmax(y, top((i + 0.5) * CELL, z));
        box(x, y - 0.15, z, [n * CELL + 0.02, 0.3, CELL + 0.02], j % 3 === 0 ? PAVE2 : PAVE1);
        rec.strips++; run = [];
      };
      for (let i = I0; i < I0 + N; i++) {
        const v = kindAt(i, j);
        if (v) rec.cells++;
        if (v === 1) { rec.paved++; run.push(i); if (run.length >= STRIP) flush(); } else flush();
        // 4. 잔디 길
        if (v === 2 && (i % WALK === 0 || j % WALK === 0)) {
          const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL, y = top(x, z);
          box(x, y - 0.15, z, [CELL + 0.02, 0.3, CELL + 0.02], WALKC);
          rec.walks++;
          if (i % 6 === 0 && j % 6 === 0) lamp(x + 2.4, z + 2.4);
        }
      }
      flush();
    }
    function lamp(x, z) {
      if (!open(x, z) || rd(x, z, 0.6, 9, 0, true)) return;
      const y = H(x, z);
      g = 'l' + x + ',' + z;
      box(x, y + 2.5, z, [0.16, 5, 0.16], POLE);
      box(x + 0.4, y + 4.95, z, [0.8, 0.08, 0.08], POLE);
      out.push({ x: x + 0.75, y: y + 4.82, z, yaw: 0, s: [0.5, 0.16, 0.3], col: LAMPC, lh: 1, g });
      g = null;
      rec.lamps++;
    }
    for (let j = J0; j < J0 + N; j++) for (let i = I0; i < I0 + N; i++) {
      if (kindAt(i, j) !== 1) continue;
      const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL;
      // 2. 화분 나무 + 의자
      if (i % PLANT === 0 && j % PLANT === 0) {
        let ok = true;
        for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1; b++) if (kindAt(i + a, j + b) !== 1) { ok = false; break; }
        if (ok && open(x, z) && open(x, z + 1.9)) {
          const y = top(x, z);
          g = 'p' + i + ',' + j;
          box(x, y + 0.25, z, [2.4, 0.5, 2.4], RIM);
          box(x, y + 0.48, z, [2.0, 0.06, 2.0], SOIL);
          out.push({ x, y: y + 0.5, z, yaw: 0, tree: [0, 0.85 + 0.3 * (((i * 7 + j * 13) % 10 + 10) % 10) / 10, ((i * 31 + j * 17) % 628) / 100], g });
          rec.planters++;
          const bz = z + 1.9, by = top(x, bz, 0.8);
          box(x, by + 0.42, bz, [1.6, 0.06, 0.42], WOOD);
          box(x, by + 0.68, bz + 0.19, [1.6, 0.4, 0.05], WOOD);
          for (const e of [-0.65, 0.65]) box(x + e, by + 0.2, bz, [0.06, 0.4, 0.4], IRON);
          rec.benches++;
          g = null;
        }
      }
      // 3. 가로등
      if ((i - LAMP / 2) % LAMP === 0 && (j - LAMP / 2) % LAMP === 0) lamp(x, z);
    }
    placeSteps.last = rec;
    return out;
  }
  // 다른 층(block-yards) 점 P = [x, z, ...] 둘레 r m 안에 든 항목이 있는 묶음 g 모음(그 묶음은 통째로 숨김)
  const hideNear = (items, P, r = 1.5) => {
    const cell = new Map(), key = (a, b) => a + ',' + b, out = new Set();
    for (let k = 0; k < P.length; k += 2) { const q = key(Mfloor(P[k] / 4), Mfloor(P[k + 1] / 4)); let a = cell.get(q); if (!a) cell.set(q, a = []); a.push(P[k], P[k + 1]); }
    for (const it of items) {
      if (!it.g || out.has(it.g)) continue;
      const ci = Mfloor(it.x / 4), cj = Mfloor(it.z / 4);
      search: for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) { const A = cell.get(key(a, b)); if (A) for (let k = 0; k < A.length; k += 2) if (Mhypot(A[k] - it.x, A[k + 1] - it.z) < r) { out.add(it.g); break search; } }
    }
    return out;
  };
  const LMAX = 400;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), Sv = new THREE.Vector3(), C = new THREE.Color();
    const sts = o.streamer, scene = o.scene, st = o.manifest?.origin ? stationsOf(o.manifest.origin) : [];
    const hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...LAMPC), emissive: new THREE.Color(...LED), emissiveIntensity: 0 }), hg = new THREE.BoxGeometry(1, 1, 1);
    const heads = new THREE.InstancedMesh(hg, hm, LMAX);
    heads.name = 'station-plaza-lamps'; heads.count = 0; heads.visible = false; heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(heads);
    let freeT = [], lit = [], dirty = false, src = null, sig = '', hid = new Set(), halls = null;
    // 땅 위 선로(railways.js scene.userData.railNear, version 0 = 안 채움): 처음 RAIL_WAIT ms까지만 기다림(block-yards와 같음)
    const t0r = performance.now(), railQ = () => { const r = scene?.userData?.railNear; return r?.version > 0 ? (a, b, c, d) => r.segs(a, b, c, d) : null; };
    // 역 건물,앞마당(bldg-a): 받기 전엔 compute가 기다림, 없거나 못 받으면 빈 목록
    (async () => { try { const r = await fetch(new URL('../props-ext/station-halls.json', import.meta.url)); const j = r?.ok ? await r.json() : null; halls = Array.isArray(j?.s) ? j.s : []; } catch { halls = []; } })();
    // 나무: 바뀔 때마다 이전 묶음 해제 후 한 번 addTrees(small-parks.js와 같음)
    const plant = placed => {
      for (const f of freeT) f(); freeT = [];
      const T = placed.filter(it => it.tree);
      if (!sts?.addTrees || !T.length) return;
      const m = new Float32Array(T.length * 16);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      T.forEach((it, i) => {
        M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.tree[2]), Sv.set(it.tree[1], it.tree[1], it.tree[1])).toArray(m, i * 16);
        x0 = Mmin(x0, it.x); x1 = Mmax(x1, it.x); z0 = Mmin(z0, it.z); z1 = Mmax(z1, it.z); y0 = Mmin(y0, it.y); y1 = Mmax(y1, it.y + 10);
      });
      freeT.push(sts.addTrees('zelk', m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Mhypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 5]));
    };
    // 등 머리,나무,숨긴 묶음은 상자 메시에선 0 크기(자리만)
    const wr = (it, i, m) => { m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw || 0), it.lh || it.tree || hid.has(it.g) ? Sv.set(1e-4, 1e-4, 1e-4) : Sv.set(...it.s))); m.setColorAt(i, C.setRGB(...(it.col || LAMPC))); };
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 6000, radius: [600, 380], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { while (!halls) yield 'wait'; if (!isKr(o, ctx.tx, ctx.tz)) return []; while (!railQ() && performance.now() - t0r < RAIL_WAIT) yield 'wait'; return placeSteps({ ...ctx, cover: o.coverAt, st, halls, rails: railQ() }); },
      write: (it, i, m) => wr(it, i, m),
      onRebuild: () => { sig = ''; },
      onDispose: () => { for (const f of freeT) f(); freeT = []; scene.remove(heads); heads.dispose(); hg.dispose(); hm.dispose(); },
    });
    api.mesh.name = 'station-plazas';
    api.heads = heads;
    Object.defineProperty(api, 'trees', { get: () => freeT.length });
    // block-yards(앞마당,마당 소품)와 겹치는 점 소품 묶음은 숨김: 그 메시(이름 block-yards) 인스턴스 수,행렬 판이 바뀌거나 이 층이 다시 놓이면 다시 셈
    const avoid = () => {
      const by = scene.getObjectByName?.('block-yards'), s2 = by ? by.count + ':' + by.instanceMatrix.version : '-';
      if (s2 === sig) return;
      sig = s2;
      const P = [];
      if (by) { const A = by.instanceMatrix.array; for (let i = 0; i < by.count; i++) P.push(A[i * 16 + 12], A[i * 16 + 14]); }
      const items = api.items, was = hid;
      hid = hideNear(items, P);
      if (was.size || hid.size) { items.forEach((it, i) => { if (it.g && (was.has(it.g) || hid.has(it.g))) wr(it, i, api.mesh); }); api.mesh.instanceMatrix.needsUpdate = true; }
      const keep = items.filter(it => !hid.has(it.g));
      plant(keep); lit = keep.filter(it => it.lh); dirty = true;
    };
    api.hidden = () => hid;
    const up = api.update;
    api.update = (t, p) => {
      up(t, p);
      avoid();
      src ||= scene.getObjectByName?.('streetlight-pools') || null;
      const gl = src?.material?.uniforms?.uGlow?.value || 0;
      if (dirty && gl > 0.01) { heads.count = 0; for (const it of lit) { if (heads.count >= LMAX) break; heads.setMatrixAt(heads.count++, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), Sv.set(...it.s))); } heads.instanceMatrix.needsUpdate = true; heads.computeBoundingSphere(); dirty = false; }
      hm.emissiveIntensity = GLOW * gl;
      heads.visible = heads.count > 0 && gl > 0.01;
    };
    return api;
  };
  return { stationsOf, placeSteps, place: o => placeSteps(o), hideNear, hallsMask, create };
}
